import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SCRIPTS = [
  {
    name: 'BOSS直聘',
    file: 'userscript/job-hunter.user.js',
    hook: '__JH__',
    cfgKey: 'jh2_cfg',
    uiKey: 'jh2_ui_state',
    runKey: 'jh2_run_state',
    url: 'https://www.zhipin.com/web/geek/jobs?query=test&city=101020100',
  },
  {
    name: '前程无忧(51job)',
    file: 'userscript/job-hunter-51job.user.js',
    hook: '__JH51__',
    cfgKey: 'jh51_cfg',
    uiKey: 'jh51_ui_state',
    runKey: 'jh51_run_state',
    url: 'https://we.51job.com/pc/search?keyword=test&jobArea=020000',
  },
  {
    name: '智联招聘',
    file: 'userscript/job-hunter-zhilian.user.js',
    hook: '__JHZL__',
    cfgKey: 'jhzl_cfg',
    uiKey: 'jhzl_ui_state',
    runKey: 'jhzl_run_state',
    url: 'https://www.zhaopin.com/jobs/?jl=538&kw=test',
  },
];

class FakeEl {
  constructor(tag = 'div', opts = {}) {
    this.nodeType = 1;
    this.tagName = tag.toUpperCase();
    this.id = opts.id || '';
    this.className = opts.className || '';
    this._ownText = opts.text || '';
    this.value = '';
    this.checked = false;
    this.disabled = Boolean(opts.disabled);
    this.style = {};
    this.dataset = {};
    this.attrs = Object.assign({}, opts.attrs || {});
    this.listeners = {};
    this.children = [];
    this.childNodes = this.children;
    this.parentNode = null;
    this.isConnected = opts.isConnected !== false;
    this.offsetWidth = opts.hidden ? 0 : 120;
    this.offsetHeight = opts.hidden ? 0 : 36;
    this.classList = {
      contains: (c) => this.className.split(/\s+/).includes(c),
      toggle: () => {},
      add: () => {},
      remove: () => {},
    };
  }
  get firstChild() { return this.children[0] || null; }
  get innerText() {
    if (!this.children.length) return this._ownText;
    const parts = [];
    if (this._ownText) parts.push(this._ownText);
    for (const c of this.children) {
      const t = c.innerText;
      if (t) parts.push(t);
    }
    return parts.join('\n');
  }
  set innerText(v) { this._ownText = String(v || ''); }
  get textContent() { return this.innerText; }
  set textContent(v) { this._ownText = String(v || ''); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  dispatchEvent(ev) { (this.listeners[ev.type] || []).forEach((fn) => fn(ev)); return true; }
  dispatch(ev, payload = {}) {
    (this.listeners[ev] || []).forEach((fn) => fn(Object.assign({ target: this, preventDefault() {} }, payload)));
  }
  click() { (this.listeners.click || []).forEach((fn) => fn({ target: this })); }
  scrollIntoView() {}
  closest(sel) {
    let cur = this;
    while (cur) {
      if (sel.startsWith('#') && cur.id === sel.slice(1)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  appendChild(c) { c.parentNode = this; c.isConnected = true; this.children.push(c); return c; }
  removeChild(c) {
    const i = this.children.indexOf(c);
    if (i >= 0) {
      this.children.splice(i, 1);
      c.isConnected = false;
      c.parentNode = null;
    }
  }
  getBoundingClientRect() {
    return this._rect || {
      left: 0, top: 0, right: this.offsetWidth, bottom: this.offsetHeight,
      width: this.offsetWidth, height: this.offsetHeight,
    };
  }
  matchesSimple(sel) {
    let s = sel.trim();
    if (!s) return false;
    if (s.includes(':not(')) s = s.replace(/:not\([^)]+\)/g, '');
    const parts = s.split(/\s+/);
    let rest = parts[parts.length - 1];
    const attrM = rest.match(/\[([^\]=*~^$]+)(?:([*^$~]?)=["']?([^"'\]]+)["']?)?\]/);
    if (attrM) {
      const [, attrName, op, attrVal] = attrM;
      const actual = attrName === 'class' ? this.className : this.getAttribute(attrName);
      if (actual == null) return false;
      if (op === '*' && !String(actual).includes(attrVal)) return false;
      if (!op && attrVal && String(actual) !== attrVal) return false;
      rest = rest.replace(attrM[0], '');
    }
    const clsMatches = rest.match(/\.[A-Za-z0-9_-]+/g) || [];
    for (const cm of clsMatches) {
      if (!this.classList.contains(cm.slice(1))) return false;
      rest = rest.replace(cm, '');
    }
    const idM = rest.match(/#[A-Za-z0-9_-]+/);
    if (idM) {
      if (this.id !== idM[0].slice(1)) return false;
      rest = rest.replace(idM[0], '');
    }
    if (rest && this.tagName !== rest.toUpperCase()) return false;
    return true;
  }
  walk(fn) {
    for (const c of this.children) {
      fn(c);
      c.walk(fn);
    }
  }
  querySelectorAll(selectorList) {
    const sels = String(selectorList).split(',').map((s) => s.trim()).filter(Boolean);
    const res = [];
    this.walk((el) => {
      if (sels.some((s) => {
        const segs = s.split(/\s+/);
        if (!el.matchesSimple(segs[segs.length - 1])) return false;
        if (segs.length === 1) return true;
        let p = el.parentNode;
        while (p) {
          if (p.matchesSimple(segs[0])) return true;
          p = p.parentNode;
        }
        return false;
      })) res.push(el);
    });
    return res;
  }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}

async function loadUserscript(spec, seedStore = {}, useRealTimers = false) {
  const code = fs.readFileSync(spec.file, 'utf8');
  const body = new FakeEl('body');
  const shadowEls = {};
  const shadowRoot = {
    _html: '',
    set innerHTML(v) {
      this._html = v;
      const re = /id="([^"]+)"/g;
      let m;
      while ((m = re.exec(v)) !== null) {
        shadowEls[m[1]] ||= new FakeEl(m[1] === 'd-select' ? 'select' : 'input', { id: m[1] });
      }
    },
    get innerHTML() { return this._html; },
    getElementById: (id) => shadowEls[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  FakeEl.prototype.attachShadow = () => shadowRoot;

  let mutationCallbacks = [];
  class FakeMutationObserver {
    constructor(cb) { this.cb = cb; }
    observe() { mutationCallbacks.push(this.cb); }
    disconnect() { mutationCallbacks = mutationCallbacks.filter((c) => c !== this.cb); }
  }
  const emitAdded = (node) => mutationCallbacks.forEach((cb) => cb([{ addedNodes: [node] }]));

  const gmStore = Object.assign({}, seedStore);
  const sessionMap = new Map();
  const parsedUrl = new URL(spec.url);
  const sandbox = {
    console,
    setTimeout: useRealTimers ? setTimeout : () => 0,
    clearTimeout: useRealTimers ? clearTimeout : () => {},
    URL, URLSearchParams, Date, Math, JSON, Set, Map, Array, Object, String, Number, Boolean, RegExp, Promise, Error,
    encodeURIComponent, decodeURIComponent,
    MouseEvent: function MouseEvent(type) { this.type = type; },
    KeyboardEvent: function KeyboardEvent(type) { this.type = type; },
    MutationObserver: FakeMutationObserver,
    GM_getValue: (k, d) => (k in gmStore ? gmStore[k] : d),
    GM_setValue: (k, v) => { gmStore[k] = v; },
    GM_registerMenuCommand: () => {},
    navigator: { clipboard: { writeText: async () => {} } },
    sessionStorage: {
      getItem: (k) => (sessionMap.has(k) ? sessionMap.get(k) : null),
      setItem: (k, v) => sessionMap.set(k, String(v)),
      removeItem: (k) => sessionMap.delete(k),
    },
    localStorage: { getItem: () => null, setItem: () => {} },
    location: {
      href: parsedUrl.href, origin: parsedUrl.origin, hostname: parsedUrl.hostname,
      pathname: parsedUrl.pathname, search: parsedUrl.search,
    },
    document: {
      readyState: 'complete', title: spec.name, body, documentElement: new FakeEl('html'),
      getElementById: (id) => body.querySelector(`#${id}`),
      createElement: (t) => new FakeEl(t),
      createDocumentFragment: () => new FakeEl('fragment'),
      querySelector: (s) => body.querySelector(s),
      querySelectorAll: (s) => body.querySelectorAll(s),
      addEventListener: () => {},
      dispatchEvent: () => true,
    },
    window: null,
  };
  sandbox.window = sandbox;
  sandbox.window.innerWidth = 1440;
  sandbox.window.innerHeight = 900;
  sandbox.window.addEventListener = () => {};
  sandbox.window.scrollTo = () => {};
  sandbox.window.getComputedStyle = () => ({ display: 'block', visibility: 'visible', opacity: '1' });

  vm.runInNewContext(code, sandbox, { filename: spec.file });
  await new Promise((r) => setImmediate(r));
  return { api: sandbox[spec.hook], body, shadowRoot, emitAdded };
}

test('Userscript metadata headers are complete and aligned across all 3 platforms', () => {
  for (const spec of SCRIPTS) {
    const src = fs.readFileSync(spec.file, 'utf8');
    assert.match(src, /\/\/ @version\s+2\.3\.0/, `${spec.file}: @version should be 2.3.0`);
    assert.match(src, /\/\/ @license\s+MIT/, `${spec.file}: missing @license MIT`);
    assert.match(src, /\/\/ @homepageURL\s+https:\/\/github\.com\/GuiDI-666\/job-hunter/, `${spec.file}: missing @homepageURL`);
    assert.match(src, /\/\/ @updateURL\s+https:\/\/raw\.githubusercontent\.com\/GuiDI-666\/job-hunter\/main\/userscript\//, `${spec.file}: missing @updateURL`);
    assert.match(src, /\/\/ @downloadURL\s+https:\/\/raw\.githubusercontent\.com\/GuiDI-666\/job-hunter\/main\/userscript\//, `${spec.file}: missing @downloadURL`);
  }
});

test('Direction switching immediately updates task queue and clears stale runState across all 3 platforms', async () => {
  for (const spec of SCRIPTS) {
    const seed = {
      [spec.cfgKey]: JSON.stringify({
        schemaVersion: 2,
        directions: [
          { name: '前端开发', enabled: true, searchKeywords: '前端工程师、Vue开发', splitSearch: true, cities: '上海' },
          { name: '后端开发', enabled: true, searchKeywords: '后端工程师', splitSearch: true, cities: '北京' },
          { name: '停用方向', enabled: false, searchKeywords: '测试工程师', splitSearch: true, cities: '深圳' },
        ],
        delivery: { dryRun: true, runAllDirections: false },
      }),
      [spec.uiKey]: JSON.stringify({ currentDir: 0, activeTab: 'dir', collapsed: false }),
      [spec.runKey]: JSON.stringify({ tasks: [{ dirIndex: 0, dirName: '前端开发', keyword: '旧任务' }], taskIndex: 0, page: 1, updatedAt: Date.now() }),
    };

    const { api, shadowRoot } = await loadUserscript(spec, seed);
    assert.equal(api.version, '2.3.0');

    // 默认单方向模式：切哪个跑哪个
    let tasks = api.buildTasks();
    assert.equal(tasks.length, 2, `${spec.name}: Chinese delimiter 「、」 should split into 2 queries`);
    assert.ok(tasks.every((t) => t.dirIndex === 0));

    const sel = shadowRoot.getElementById('d-select');
    sel.value = '1';
    sel.dispatch('change');
    tasks = api.buildTasks();
    assert.equal(tasks.length, 1);
    assert.equal(tasks[0].dirIndex, 1);
    assert.equal(tasks[0].dirName, '后端开发');
    assert.equal(api.loadRunState(), null, `${spec.name}: stale runState must be cleared on direction switch`);

    // 切换到未启用轮询的方向，单方向模式仍可直接运行
    sel.value = '2';
    sel.dispatch('change');
    tasks = api.buildTasks();
    assert.equal(tasks.length, 1);
    assert.equal(tasks[0].dirIndex, 2);

    // 勾选轮询全部已启用方向时，当前已启用方向排在首位且跳过未启用方向
    const runAllEl = shadowRoot.getElementById('d-run-all');
    runAllEl.checked = true;
    runAllEl.dispatch('change');
    sel.value = '1';
    sel.dispatch('change');
    tasks = api.buildTasks();
    assert.equal(tasks[0].dirIndex, 1);
    assert.ok(tasks.some((t) => t.dirIndex === 0));
    assert.ok(!tasks.some((t) => t.dirIndex === 2));
  }
});

test('Four-tier attachment resume matching handles spaces, extensions, typos, and rejects ambiguity across all 3 platforms', async () => {
  for (const spec of SCRIPTS) {
    const { api } = await loadUserscript(spec);
    const items = [
      new FakeEl('div', { text: '在线简历\n2026.11.24更新' }),
      new FakeEl('div', { text: '张明 前端架构师 简历.pdf\n2026.06.14上传' }),
      new FakeEl('div', { text: '张明 后端开发主管 简历.pdf\n2026.06.14上传' }),
      new FakeEl('div', { text: '张明 简历.pdf\n2026.06.14上传' }),
    ];

    assert.equal(api.pickResumeItem(items, '张明简历', '.attachment-name').title, '张明 简历.pdf');
    assert.equal(api.pickResumeItem(items, '张明-简历.pdf', '.attachment-name').title, '张明 简历.pdf');
    assert.equal(api.pickResumeItem(items, '前端架构师', '.attachment-name').title, '张明 前端架构师 简历.pdf');
    assert.equal(api.pickResumeItem(items, '张明 后端', '.attachment-name').title, '张明 后端开发主管 简历.pdf');
    // 唯一单字笔误安全容错
    const typo = api.pickResumeItem(items, '张明 前端架构市', '.attachment-name');
    assert.equal(typo.title, '张明 前端架构师 简历.pdf');
    assert.equal(typo.fuzzy, true);
    // 无关简历名严格拦截
    const miss = api.pickResumeItem(items, '财务总监简历', '.attachment-name');
    assert.equal(miss.picked, null);
    assert.equal(miss.available.length, 4);
    // 存在歧义时严格拦截（只有两份专岗简历，查询通用「张明简历」不应乱猜）
    const ambiguous = api.pickResumeItem([items[1], items[2]], '张明简历', '.attachment-name');
    assert.equal(ambiguous.picked, null);
  }
});

test('51job SPA pagination and nested attachment modal -> success popup auto-close end-to-end', async () => {
  const spec51 = SCRIPTS[1];
  const { api, body, emitAdded } = await loadUserscript(spec51, {}, true);

  // 1) SPA 原地翻页（btn-next + 数字页码兜底）
  const pager = body.appendChild(new FakeEl('div', { className: 'el-pagination' }));
  const ul = pager.appendChild(new FakeEl('ul', { className: 'el-pager' }));
  const li2 = ul.appendChild(new FakeEl('li', { className: 'number active', text: '2' }));
  const li3 = ul.appendChild(new FakeEl('li', { className: 'number', text: '3' }));
  const li4 = ul.appendChild(new FakeEl('li', { className: 'number', text: '4' }));
  const btnNext = pager.appendChild(new FakeEl('button', { className: 'btn-next', text: '>' }));
  btnNext.addEventListener('click', () => {
    setTimeout(() => { li2.className = 'number'; li3.className = 'number active'; }, 60);
  });
  let pgRes = await api.goNextPageInPlace(3);
  assert.equal(pgRes.ok, true);
  assert.equal(pgRes.newPage, 3);

  btnNext.disabled = true;
  li4.addEventListener('click', () => {
    setTimeout(() => { li3.className = 'number'; li4.className = 'number active'; }, 60);
  });
  pgRes = await api.goNextPageInPlace(4);
  assert.equal(pgRes.ok, true);
  assert.equal(pgRes.newPage, 4);

  // 2) 附件简历弹窗（含第 3 份简历内嵌「设为默认投递」子行 + 发送 -> 投递成功二维码弹窗自动关闭）
  const card = body.appendChild(new FakeEl('div', { className: 'joblist-item' }));
  const applyBtn = card.appendChild(new FakeEl('button', { className: 'btn apply', text: '投递' }));
  let chosen = '';
  let sent = false;
  let closed = false;
  applyBtn.addEventListener('click', () => {
    setTimeout(() => {
      const overlay = body.appendChild(new FakeEl('div', { className: 'x_mask' }));
      overlay._rect = { left: 0, top: 0, right: 1440, bottom: 900, width: 1440, height: 900 };
      const box = overlay.appendChild(new FakeEl('div', { className: 'x_box' }));
      box._rect = { left: 400, top: 200, right: 1000, bottom: 620, width: 600, height: 420 };
      box.appendChild(new FakeEl('div', { className: 'x_hd', text: '选择需要同步发送的附件简历' }));
      const listWrap = box.appendChild(new FakeEl('div', { className: 'x_list' }));
      const makeRow = (label) => {
        const row = listWrap.appendChild(new FakeEl('div', { className: 'x_row' }));
        const dot = row.appendChild(new FakeEl('span', { className: 'x_dot' }));
        row.appendChild(new FakeEl('div', { className: 'x_card', text: label }));
        row.addEventListener('click', () => { chosen = label; row.className = 'x_row selected'; });
        dot.addEventListener('click', () => { chosen = label; row.className = 'x_row selected'; });
        return row;
      };
      makeRow('张明 简历.pdf');
      makeRow('张明 后端开发 简历');
      const row3 = makeRow('张明 前端架构师 简历');
      const defRow = row3.appendChild(new FakeEl('div', { className: 'x_def' }));
      defRow.appendChild(new FakeEl('span', { className: 'x_def_chk' }));
      defRow.appendChild(new FakeEl('span', { text: '设为默认投递 (你已连续多次投递该附件)' }));

      const sendBtn = box.appendChild(new FakeEl('div', { className: 'x_send', text: '发送' }));
      sendBtn.addEventListener('click', () => {
        if (!chosen) return;
        sent = true;
        body.removeChild(overlay);
        setTimeout(() => {
          const okOverlay = body.appendChild(new FakeEl('div', { className: 'y_mask' }));
          okOverlay._rect = { left: 0, top: 0, right: 1440, bottom: 900, width: 1440, height: 900 };
          const okCard = okOverlay.appendChild(new FakeEl('div', { className: 'y_card' }));
          okCard._rect = { left: 360, top: 180, right: 980, bottom: 620, width: 620, height: 440 };
          okCard.appendChild(new FakeEl('div', { className: 'y_title', text: '投递成功' }));
          okCard.appendChild(new FakeEl('div', { className: 'y_qr', text: '微信扫一扫与HR沟通 优先抢占机会' }));
          const closeIcon = okOverlay.appendChild(new FakeEl('i', { className: 'y_x' }));
          closeIcon._rect = { left: 970, top: 168, right: 1002, bottom: 200, width: 32, height: 32 };
          closeIcon.addEventListener('click', () => { closed = true; body.removeChild(okOverlay); });
        }, 80);
      });
    }, 80);
  });

  const t0 = Date.now();
  const res = await api.applyOnCard({ el: card, title: '前端架构师', company: '示例科技' }, '前端架构师');
  assert.equal(res.ok, true);
  assert.equal(chosen, '张明 前端架构师 简历');
  assert.equal(sent, true);
  assert.equal(closed, true);
  assert.ok(Date.now() - t0 >= 1500, 'Human-like modal pacing should be active');

  // 3) 重复投递 Toast 捕获跳过
  const dupCard = body.appendChild(new FakeEl('div', { className: 'joblist-item' }));
  const dupBtn = dupCard.appendChild(new FakeEl('button', { className: 'btn apply', text: '投递' }));
  dupBtn.addEventListener('click', () => {
    setTimeout(() => {
      const toast = new FakeEl('div', { className: 'el-message', text: '7天内已投递过该职位，请勿重复投递' });
      body.appendChild(toast);
      emitAdded(toast);
    }, 80);
  });
  const dupRes = await api.applyOnCard({ el: dupCard, title: '前端开发', company: '示例公司' }, '前端架构师');
  assert.equal(dupRes.already, true);
});
