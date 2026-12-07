// ==UserScript==
// @name         JobHunter · 智联招聘全功能版
// @namespace    https://github.com/GuiDI-666/job-hunter
// @version      2.3.0
// @description  在真实浏览器内完成智联招聘新版左右分栏自动搜索、跨页续跑、JD 与工商筛选、精准选择附件简历投递、自动 IM 打招呼、拟人节律与配置互通
// @author       GuiDi (https://github.com/GuiDI-666)
// @license      MIT
// @homepageURL  https://github.com/GuiDI-666/job-hunter
// @supportURL   https://github.com/GuiDI-666/job-hunter/issues
// @updateURL    https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter-zhilian.user.js
// @downloadURL  https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter-zhilian.user.js
// @match        https://www.zhaopin.com/jobs/*
// @match        https://www.zhaopin.com/jobdetail/*
// @match        https://www.zhaopin.com/companydetail/*
// @match        https://i.zhaopin.com/im*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_openInTab
// @run-at       document-idle
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  if (window.__JH_ZHILIAN_LOADED__) return;
  window.__JH_ZHILIAN_LOADED__ = true;

  // ============================================================
  // 常量与智联新版左右分栏 + 附件简历弹窗 + IM 真实选择器
  // ============================================================

  const VERSION = '2.3.0';
  const PLATFORM = 'zhilian';
  const K_CFG = 'jhzl_cfg';
  const K_SEEN = 'jhzl_seen';
  const K_DAILY = 'jhzl_daily';
  const K_RECORDS = 'jhzl_records';
  const K_LOG = 'jhzl_log';
  const K_RUN = 'jhzl_run_state';
  const K_UI = 'jhzl_ui_state';
  const K_PENDING_IM = 'jhzl_pending_im';
  const K_IM_DONE = 'jhzl_im_done';
  const S_RUN = 'jhzl_run';
  const S_STATS = 'jhzl_stats';

  const SEL = {
    cards: ['.job-list-panel .job-card', '.job-card', '.joblist-box__item'],
    cardClick: ['.job-card__title-row', '.job-card__title-main', 'a.jobinfo__name'],
    title: ['.job-card__title-clamp .vue-clamp__text', '.job-card__title-main', '.jobinfo__name'],
    salary: ['.job-card__salary', '.jobinfo__salary'],
    company: ['.job-card__company-name', 'a.job-card__company-name', '.companyinfo__name'],
    companyLink: ['a.job-card__company-name--link', 'a[href*="/companydetail/"]'],
    city: ['.job-card__location span', '.job-card__location'],
    tags: ['.job-card__skill-tag', '.jobinfo__other-info-item'],
    detailTitle: ['.job-detail-summary__header-main', '.job-detail-summary__title', 'h1'],
    detailJd: ['.job-description__content', '.describtion__detail-content', '.job-detail__content'],
    detailTags: ['.job-description__tag'],
    detailHrName: ['.job-detail-publisher__name', '.manager__name'],
    detailHrActive: ['.job-detail-publisher__online', '.job-detail-publisher__activity-tag'],
    detailViewMore: ['a.job-detail-view-more', 'a[href*="/jobdetail/"]'],
    detailCompanyLink: ['a.job-company-info__name', 'a.job-detail-summary__company-name--link', 'a[href*="/companydetail/"]'],
    applyBtn: ['button.job-detail-summary__apply', 'button.a-job-apply-button', 'button.a-button.a--filled'],
    prechatBtn: ['button.job-detail-summary__prechat', 'button.summary-planes__prechat'],
    deliverModal: ['.deliver-greeting-modal'],
    deliverStay: ['.deliver-greeting-modal button.deliver-greeting-modal__btn--secondary', 'button.deliver-greeting-modal__btn--secondary'],
    deliverContinue: ['.deliver-greeting-modal button.deliver-greeting-modal__btn--primary', 'button.deliver-greeting-modal__btn--primary'],
    imInput: ['textarea.im-sender__input', 'textarea[placeholder*="开启对话"]', 'textarea'],
    imSend: ['button.im-sender__send-btn:not([disabled])', 'button.im-sender__send-btn'],
    verify: ['.nc_wrapper', '.geetest_widget', '.captcha-box', '.zp-passport-login', '.login-dialog'],
  };

  const CITY_CODES = {
    全国: '489', 北京: '530', 上海: '538', 广州: '763', 深圳: '765',杭州: '653', 成都: '801',
    重庆: '551', 南京: '635', 武汉: '736', 西安: '854', 苏州: '639', 天津: '531', 长沙: '749',
    郑州: '719', 厦门: '682', 青岛: '703', 合肥: '664', 宁波: '654', 无锡: '636', 佛山: '768',
    东莞: '779', 济南: '702', 福州: '681', 大连: '600', 沈阳: '599',
  };

  const QUICK_CITIES = ['成都', '上海', '北京', '深圳', '杭州', '广州', '重庆', '南京', '武汉', '西安', '苏州', '全国'];
  const EXP_OPTIONS = ['经验不限', '在校/应届', '1年以内', '1-3年', '3-5年', '5-10年', '10年以上'];
  const EDU_OPTIONS = ['学历不限', '高中及以下', '中专/中技', '大专', '本科', '硕士', '博士'];
  const EDU_TOKENS = ['博士', '硕士', '本科', '大专', '中专', '中技', '高中', '学历不限', '专科'];

  function makeDefaultDirection(name) {
    return {
      name: name || '默认求职方向',
      enabled: true,
      searchKeywords: '前端工程师',
      splitSearch: true,
      cities: '全国',
      salaryMin: 7,
      salaryMax: 0,
      allowNegotiable: true,
      experienceLevels: '',
      educationLevels: '',
      activeOnly: false,
      activeKeywords: '在线, 刚刚活跃, 今日活跃, 高回复率, 回复',
      skipApplied: true,
      sameCompanyDays: 7,
      titleInclude: '',
      titleExclude: '外包, 驻场, 实习, 培训',
      jdKeywords: '',
      jdExclude: '外派, 驻场, 劳务派遣',
      minScore: 60,
      autoGreet: true,
      greeting: '您好，看到贵司在招聘{job_title}岗位，我的业务经验较为契合，希望能进一步沟通，方便的话我可以发一份简历给您参考。',
      autoSendResume: true,
      resumeName: '',
    };
  }

  const DEFAULT_CFG = {
    schemaVersion: 2,
    filters: {
      companyExclude: '',
      companyMinCapitalWan: 100,
      companyMinYears: 2,
      allowMissingCompanyInfo: true,
      visitCompanyDetailIfMissing: true,
    },
    directions: [makeDefaultDirection('默认求职方向')],
    delivery: {
      dryRun: true,
      runAllDirections: false,
      defaultGreeting: '您好，看到贵司在招聘{job_title}岗位，我的业务经验较为契合，希望能进一步沟通。',
      defaultResumeName: '',
    },
    behavior: {
      maxPerRun: 20,
      maxPerDay: 30,
      maxPagesPerKeyword: 5,
      minDelay: 4,
      maxDelay: 10,
      readMin: 2,
      readMax: 5,
      restEvery: 8,
      restMin: 30,
      restMax: 75,
    },
  };

  // ============================================================
  // 存储、配置与工具
  // ============================================================

  const store = {
    get(key, fallback) {
      try {
        const raw = typeof GM_getValue === 'function' ? GM_getValue(key, '') : localStorage.getItem(key);
        if (raw === '' || raw === null || raw === undefined) return fallback;
        return typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch (err) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        const raw = JSON.stringify(value);
        if (typeof GM_setValue === 'function') GM_setValue(key, raw);
        else localStorage.setItem(key, raw);
      } catch (err) { /* ignore */ }
    },
  };

  function splitWords(raw) {
    return String(raw || '').split(/[,，、;；|｜\n\r\t]+/).map((s) => s.trim()).filter(Boolean);
  }
  function uniqueJoin(lists) {
    const out = []; const set = new Set();
    lists.forEach((raw) => splitWords(raw).forEach((w) => { const k = w.toLowerCase(); if (!set.has(k)) { set.add(k); out.push(w); } }));
    return out.join(', ');
  }
  function deepMerge(base, patch) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(patch || {}).forEach((k) => {
      const v = patch[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base && typeof base[k] === 'object' && !Array.isArray(base[k])) out[k] = deepMerge(base[k], v);
      else if (v !== undefined) out[k] = v;
    });
    return out;
  }
  function normalizeConfig(rawCfg) {
    const merged = deepMerge(JSON.parse(JSON.stringify(DEFAULT_CFG)), rawCfg || {});
    if (!Array.isArray(merged.directions) || !merged.directions.length) merged.directions = [makeDefaultDirection('默认求职方向')];
    merged.directions = merged.directions.map((d, i) => Object.assign(makeDefaultDirection(d && d.name ? d.name : `方向${i + 1}`), d || {}));
    merged.schemaVersion = 2;
    return merged;
  }

  let cfg = normalizeConfig(store.get(K_CFG, null));
  let seen = store.get(K_SEEN, {});
  let daily = store.get(K_DAILY, {});
  let records = store.get(K_RECORDS, []);
  let uiState = deepMerge(
    { collapsed: false, activeTab: 'dir', currentDir: 0, left: null, top: null, logFilter: 'all', recSearch: '', recStatus: 'all' },
    store.get(K_UI, {})
  );

  const state = {
    running: false, paused: false, stopFlag: false, navigating: false, endReason: '',
    statusText: '空闲待命', statusTone: 'idle',
    progressText: '就绪：点击「开始运行」自动搜索、筛选并投递智联招聘岗位',
    progressPct: 0,
    stats: { scanned: 0, matched: 0, greeted: 0, resumed: 0, skipped: 0, failed: 0, dry: 0 },
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function nowTime() { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`; }
  function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function textOf(root, sels) {
    if (!root) return '';
    for (const sel of sels) {
      let el = null;
      try { el = root.querySelector(sel); } catch (err) { el = null; }
      if (el) { const t = (el.innerText || el.textContent || '').trim(); if (t) return t.replace(/\s+/g, ' '); }
    }
    return '';
  }
  function allTexts(root, sels) {
    if (!root) return [];
    const out = [];
    for (const sel of sels) {
      let list = null;
      try { list = root.querySelectorAll(sel); } catch (err) { list = null; }
      if (list && list.length) {
        Array.from(list).forEach((el) => { const t = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' '); if (t && !out.includes(t)) out.push(t); });
      }
    }
    return out;
  }
  function attrOf(root, sels, attr) {
    if (!root) return '';
    for (const sel of sels) {
      let el = null;
      try { el = root.querySelector(sel); } catch (err) { el = null; }
      if (el) { const v = el.getAttribute(attr); if (v) return v.trim(); }
    }
    return '';
  }
  function visible(el) {
    if (!el) return false;
    try {
      const st = window.getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 2 && r.height > 2;
    } catch (err) { return false; }
  }
  function findVisible(root, sels) {
    if (!root) return null;
    for (const sel of sels) {
      let list = [];
      try { list = root.querySelectorAll(sel); } catch (err) { list = []; }
      for (const el of list) if (visible(el)) return el;
    }
    return null;
  }
  function findByText(root, texts, selector) {
    if (!root) return null;
    const nodes = root.querySelectorAll(selector || 'button, a, span, div');
    for (const n of nodes) {
      if (n.children && n.children.length > 3) continue;
      const t = (n.innerText || '').trim().replace(/\s+/g, '');
      if (!t || t.length > 24) continue;
      if (texts.some((x) => t === x || t.includes(x)) && visible(n)) return n;
    }
    return null;
  }
  function waitFor(fn, timeoutMs, interval) {
    const step = interval || 250;
    return new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        if (state.stopFlag) { resolve(null); return; }
        let val = null;
        try { val = fn(); } catch (err) { val = null; }
        if (val) { resolve(val); return; }
        if (Date.now() - start >= timeoutMs) { resolve(null); return; }
        setTimeout(tick, step);
      };
      tick();
    });
  }
  async function interruptibleWait(sec) {
    const endAt = Date.now() + Math.max(0, sec) * 1000;
    while (Date.now() < endAt) {
      if (state.stopFlag) return false;
      while (state.paused && !state.stopFlag) await sleep(300);
      if (state.stopFlag) return false;
      await sleep(Math.min(350, Math.max(50, endAt - Date.now())));
    }
    return !state.stopFlag;
  }

  function parseSalaryK(text) {
    const raw = String(text || '').replace(/\s/g, '');
    if (!raw || /面议|议薪/.test(raw)) return { min: 0, max: 0, negotiable: true };
    let m = raw.match(/(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)万\/年/);
    if (m) return { min: Math.round((parseFloat(m[1]) * 10) / 12 * 10) / 10, max: Math.round((parseFloat(m[2]) * 10) / 12 * 10) / 10, negotiable: false };
    m = raw.match(/(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)万/);
    if (m) return { min: parseFloat(m[1]) * 10, max: parseFloat(m[2]) * 10, negotiable: false };
    m = raw.match(/(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)[kK千]/);
    if (m) return { min: parseFloat(m[1]), max: parseFloat(m[2]), negotiable: false };
    m = raw.match(/(\d+)-(\d+)元/);
    if (m) return { min: Math.round((parseFloat(m[1]) / 1000) * 10) / 10, max: Math.round((parseFloat(m[2]) / 1000) * 10) / 10, negotiable: false };
    return { min: 0, max: 0, negotiable: true };
  }
  function parseCapitalWan(text) {
    const src = String(text || '');
    const m = src.match(/(\d[\d,]*(?:\.\d+)?)\s*(亿|万)?\s*(?:元)?\s*(人民币|美元|美金|USD|港元|港币|HKD|欧元|EUR)?/i);
    if (!m) return null;
    const num = parseFloat(String(m[1]).replace(/,/g, ''));
    if (!isFinite(num)) return null;
    const rate = { 美元: 7.2, 美金: 7.2, usd: 7.2, 港元: 0.92, 港币: 0.92, hkd: 0.92, 欧元: 7.8, eur: 7.8 }[(m[3] || '').toLowerCase()] || 1;
    const wan = m[2] === '亿' ? num * 10000 : m[2] === '万' ? num : (src.includes('元') || num >= 100000 ? num / 10000 : num);
    return Math.round(wan * rate * 100) / 100;
  }
  function parseAgeYears(text) {
    const src = String(text || '');
    let m = src.match(/((?:19|20)\d{2})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/);
    let y; let mo = 1; let d = 1;
    if (m) { y = parseInt(m[1], 10); mo = parseInt(m[2], 10); d = parseInt(m[3], 10); }
    else {
      m = src.match(/((?:19|20)\d{2})\s*[-/.年]\s*(\d{1,2})/);
      if (m) { y = parseInt(m[1], 10); mo = parseInt(m[2], 10); }
      else { m = src.match(/((?:19|20)\d{2})/); if (!m) return null; y = parseInt(m[1], 10); }
    }
    const days = (Date.now() - new Date(y, Math.min(11, Math.max(0, mo - 1)), Math.min(27, Math.max(1, d))).getTime()) / 86400000;
    return isFinite(days) && days >= 0 ? Math.round((days / 365.25) * 10) / 10 : null;
  }
  function parseExpEdu(tags) {
    let exp = ''; let edu = '';
    for (const tag of tags || []) {
      if (!edu && EDU_TOKENS.some((t) => tag.includes(t))) edu = tag;
      else if (!exp && !/年终|年假|年金/.test(tag) && (/不限|应届|在校|无经验|以内|以上|\d+-\d+年|\d+年/.test(tag))) exp = tag;
    }
    return { exp, edu };
  }
  function matchExpOption(jobExp, wantList) {
    if (!wantList.length || !jobExp) return true;
    const raw = jobExp.replace(/\s+/g, '');
    return wantList.some((opt) => raw.includes(opt) || opt.includes(raw) || (opt === '经验不限' && /不限|无经验/.test(raw)) || (opt === '在校/应届' && /在校|应届/.test(raw)));
  }
  function matchEduOption(jobEdu, wantList) {
    if (!wantList.length || !jobEdu) return true;
    const raw = jobEdu.replace(/\s+/g, '');
    return wantList.some((opt) => raw.includes(opt) || opt.includes(raw) || (opt === '学历不限' && /不限/.test(raw)) || (opt === '高中及以下' && /高中|初中|以下/.test(raw)) || (opt === '中专/中技' && /中专|中技/.test(raw)) || (opt === '大专' && /大专|专科/.test(raw)));
  }
  function fingerprint(job) {
    const idPart = job.jobId ? `zl:${job.jobId}` : `${job.company || ''}::${job.title || ''}`;
    return idPart.replace(/\s+/g, '').toLowerCase();
  }
  function renderGreeting(tpl, job, matched) {
    return String(tpl || cfg.delivery.defaultGreeting || '')
      .replace(/\{job_title\}/g, job.title || '该岗位')
      .replace(/\{company\}/g, job.company || '贵司')
      .replace(/\{hr_name\}/g, job.hr || '您好')
      .replace(/\{city\}/g, job.city || '')
      .replace(/\{salary\}/g, job.salary || '')
      .replace(/\{matched_keywords\}/g, (matched || []).join('、') || '相关经验');
  }
  function isVerifyPage() {
    if (/passport\.zhaopin\.com|verify|captcha/i.test(location.href)) return true;
    for (const sel of SEL.verify) if (findVisible(document, [sel])) return true;
    const body = document.body ? (document.body.innerText || '').slice(0, 1200) : '';
    return /请完成安全验证|拖动滑块完成拼图|扫码登录/.test(body);
  }
  function isJobsListPage() {
    return /\/jobs\/?$/i.test(location.pathname) && !location.hostname.includes('i.zhaopin.com');
  }

  function mergedFilter(dir) {
    const d = dir || makeDefaultDirection('默认方向');
    const shared = cfg.filters || {};
    return {
      searchKeywords: String(d.searchKeywords || '').trim(),
      splitSearch: d.splitSearch !== false,
      cities: String(d.cities || '').trim(),
      salaryMin: Number(d.salaryMin) || 0,
      salaryMax: Number(d.salaryMax) || 0,
      allowNegotiable: d.allowNegotiable !== false,
      experienceLevels: String(d.experienceLevels || '').trim(),
      educationLevels: String(d.educationLevels || '').trim(),
      activeOnly: Boolean(d.activeOnly),
      activeKeywords: String(d.activeKeywords || '在线, 刚刚活跃, 今日活跃, 高回复率, 回复'),
      skipApplied: d.skipApplied !== false,
      sameCompanyDays: Number(d.sameCompanyDays) || 0,
      titleInclude: String(d.titleInclude || '').trim(),
      titleExclude: String(d.titleExclude || '').trim(),
      jdKeywords: String(d.jdKeywords || '').trim(),
      jdExclude: String(d.jdExclude || '').trim(),
      minScore: Number(d.minScore) || 0,
      greeting: String(d.greeting || '').trim() || cfg.delivery.defaultGreeting,
      resumeName: String(d.resumeName || '').trim() || cfg.delivery.defaultResumeName,
      autoGreet: d.autoGreet !== false,
      autoSendResume: d.autoSendResume !== false,
      companyExclude: String(shared.companyExclude || '').trim(),
      companyMinCapitalWan: Number(shared.companyMinCapitalWan) || 0,
      companyMinYears: Number(shared.companyMinYears) || 0,
      allowMissingCompanyInfo: shared.allowMissingCompanyInfo !== false,
      visitCompanyDetailIfMissing: shared.visitCompanyDetailIfMissing !== false,
    };
  }
  function buildTasks() {
    const tasks = [];
    if (!cfg.directions.length) return tasks;
    const curIdx = Math.max(0, Math.min(cfg.directions.length - 1, Number(uiState.currentDir) || 0));
    const runAll = Boolean(cfg.delivery && cfg.delivery.runAllDirections);
    const indices = [];
    if (!runAll) {
      indices.push(curIdx);
    } else {
      if (cfg.directions[curIdx] && cfg.directions[curIdx].enabled) indices.push(curIdx);
      cfg.directions.forEach((d, idx) => {
        if (idx !== curIdx && d && d.enabled) indices.push(idx);
      });
    }
    indices.forEach((dirIndex) => {
      const dir = cfg.directions[dirIndex];
      if (!dir) return;
      const f = mergedFilter(dir);
      const words = splitWords(f.searchKeywords);
      const queries = !words.length ? [''] : (f.splitSearch ? words : [words.join(' ')]);
      const cities = splitWords(f.cities);
      const cityList = cities.length ? cities : [''];
      queries.forEach((keyword) => cityList.forEach((city) => tasks.push({ dirIndex, dirName: dir.name || `方向${dirIndex + 1}`, keyword, city })));
    });
    return tasks;
  }

  // ============================================================
  // 独立标签页 IM 打招呼接管器（jobdetail -> i.zhaopin.com/im -> 自动关闭）
  // ============================================================

  function setNativeValue(el, text) {
    el.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
    if (setter && setter.set) setter.set.call(el, text);
    else el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  async function handleBackgroundImWorkerIfNeeded() {
    const pending = store.get(K_PENDING_IM, null);
    if (!pending || Date.now() - (pending.ts || 0) > 90 * 1000) return false;

    // 阶段 A：在 /jobdetail/ 页面自动点击「继续沟通 / 先聊聊」跳往 i.zhaopin.com/im?sessionId=...
    if (/\/jobdetail\//i.test(location.pathname)) {
      await sleep(1200);
      const btn = await waitFor(() => (
        findByText(document, ['继续沟通', '先聊聊', '立即沟通'], 'button, a') ||
        findVisible(document, SEL.prechatBtn)
      ), 8000, 300);
      if (btn) {
        btn.click();
        // 若先弹出 .deliver-greeting-modal，点「继续沟通」进入 IM
        const cont = await waitFor(() => findVisible(document, SEL.deliverContinue), 3500, 250);
        if (cont) cont.click();
      } else {
        store.set(K_IM_DONE, { id: pending.id, ok: false, reason: '详情页未找到沟通按钮', ts: Date.now() });
        store.set(K_PENDING_IM, null);
        try { window.close(); } catch (err) { /* ignore */ }
      }
      return true;
    }

    // 阶段 B：在 i.zhaopin.com/im 页面自动输入自定义打招呼语并点击「发送」
    if (location.hostname.includes('i.zhaopin.com') && /\/im/i.test(location.pathname)) {
      const input = await waitFor(() => findVisible(document, SEL.imInput), 10000, 300);
      if (!input) {
        store.set(K_IM_DONE, { id: pending.id, ok: false, reason: 'IM 输入框加载超时', ts: Date.now() });
        store.set(K_PENDING_IM, null);
        try { window.close(); } catch (err) { /* ignore */ }
        return true;
      }

      setNativeValue(input, pending.greeting);
      await sleep(rand(500, 900));
      const sendBtn = findVisible(document, SEL.imSend) || findByText(document, ['发送'], 'button');
      if (sendBtn && !sendBtn.disabled) sendBtn.click();
      else input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));

      await sleep(rand(1000, 1600));
      const ok = !(input.value || '').trim();
      store.set(K_IM_DONE, { id: pending.id, ok, reason: ok ? 'IM 已发送' : '输入框未清空', ts: Date.now() });
      store.set(K_PENDING_IM, null);
      await sleep(500);
      try { window.close(); } catch (err) { /* ignore */ }
      return true;
    }
    return false;
  }

  // ============================================================
  // 日志系统
  // ============================================================

  let logEntries = [];
  let logFlushTimer = null;
  function normalizeLogEntries(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.slice(-250).map((x) => (x && typeof x === 'object' && 'msg' in x ? x : { ts: '', level: 'dim', msg: String(x || '') }));
  }
  function flushLogsNow() { if (logFlushTimer) { clearTimeout(logFlushTimer); logFlushTimer = null; } store.set(K_LOG, logEntries.slice(-250)); }
  function scheduleLogFlush() { if (logFlushTimer) clearTimeout(logFlushTimer); logFlushTimer = setTimeout(flushLogsNow, 300); }
  function matchesLogFilter(e, f) { return f === 'all' || (f === 'ok' && e.level === 'ok') || (f === 'skip' && e.level === 'dim') || (f === 'issue' && (e.level === 'warn' || e.level === 'err')); }
  function formatLogLine(e) { return `${e.ts ? `[${e.ts}] ` : ''}${e.msg}`; }
  function renderLogDom() {
    if (!ui.log) return;
    const frag = document.createDocumentFragment();
    const list = logEntries.filter((e) => matchesLogFilter(e, uiState.logFilter || 'all')).slice(-200);
    if (!list.length) { const d = document.createElement('div'); d.className = 'log-line dim'; d.textContent = '暂无符合条件的日志记录。'; frag.appendChild(d); }
    else list.forEach((e) => { const d = document.createElement('div'); d.className = `log-line ${e.level || 'info'}`; d.textContent = formatLogLine(e); frag.appendChild(d); });
    ui.log.textContent = ''; ui.log.appendChild(frag); ui.log.scrollTop = ui.log.scrollHeight;
    if (ui.miniLog && logEntries.length) { const last = logEntries[logEntries.length - 1]; ui.miniLog.className = `mini-log ${last.level || 'info'}`; ui.miniLog.textContent = formatLogLine(last); }
  }
  function log(level, message, immediate) {
    const entry = { ts: nowTime(), level: level || 'info', msg: String(message || '') };
    logEntries.push(entry);
    if (logEntries.length > 260) logEntries = logEntries.slice(-260);
    if (immediate) flushLogsNow(); else scheduleLogFlush();
    if (ui.miniLog) { ui.miniLog.className = `mini-log ${entry.level}`; ui.miniLog.textContent = formatLogLine(entry); }
    if (!ui.log) return;
    if (matchesLogFilter(entry, uiState.logFilter || 'all')) {
      const div = document.createElement('div'); div.className = `log-line ${entry.level}`; div.textContent = formatLogLine(entry);
      ui.log.appendChild(div);
      while (ui.log.childNodes.length > 220) ui.log.removeChild(ui.log.firstChild);
      ui.log.scrollTop = ui.log.scrollHeight;
    }
  }

  // ============================================================
  // 悬浮面板 UI（智联科技蓝主题）
  // ============================================================

  const ui = { host: null, root: null, panel: null, body: null, log: null, miniLog: null };
  let autoSaveTimer = null;

  const PANEL_HTML = `
<style>
  :host {
    all: initial; color-scheme: light;
    --jh-brand: #2563eb; --jh-brand-dark: #1d4ed8; --jh-brand-soft: #eff6ff;
    --jh-bg: #ffffff; --jh-surface: #f8fafc; --jh-border: #e2e8f0;
    --jh-text: #0f172a; --jh-muted: #475569; --jh-ok: #15803d; --jh-err: #b91c1c;
    --scrollbar-thumb: #94a3b8; --scrollbar-track: #f1f5f9;
  }
  * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Microsoft YaHei UI", "PingFang SC", sans-serif; }
  .panel { width: 448px; max-width: calc(100vw - 24px); max-height: 88vh; display: flex; flex-direction: column; background: var(--jh-bg); color: var(--jh-text); border-radius: 14px; box-shadow: 0 18px 44px rgba(15,23,42,.24), 0 0 0 1px rgba(15,23,42,.08); font-size: 12px; overflow: hidden; }
  .head { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: linear-gradient(135deg, #1d4ed8, #3b82f6); color: #fff; }
  .drag-handle { display: flex; align-items: center; gap: 7px; flex: 1; min-width: 0; border: 0; background: transparent; color: #fff; padding: 0; text-align: left; cursor: grab; touch-action: none; -webkit-user-select: none; user-select: none; }
  .drag-handle.dragging { cursor: grabbing; }
  .title { font-weight: 700; font-size: 13px; white-space: nowrap; }
  .ver { font-size: 10px; padding: 1px 6px; border-radius: 999px; background: rgba(255,255,255,.22); font-weight: 600; }
  .status-pill { font-size: 11px; padding: 2px 8px; border-radius: 999px; font-weight: 600; white-space: nowrap; background: rgba(255,255,255,.22); color: #fff; }
  .status-pill[data-tone="running"] { background: #dcfce7; color: #14532d; }
  .status-pill[data-tone="paused"] { background: #fef3c7; color: #78350f; }
  .status-pill[data-tone="error"] { background: #fee2e2; color: #7f1d1d; }
  .head-btn { border: 0; background: rgba(255,255,255,.2); color: #fff; cursor: pointer; border-radius: 6px; padding: 4px 8px; font-size: 11px; font-weight: 600; }
  .control-strip { padding: 8px 12px; background: var(--jh-surface); border-bottom: 1px solid var(--jh-border); display: flex; flex-direction: column; gap: 7px; }
  .mode-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 9px; border-radius: 8px; border: 1px solid #fde68a; background: #fffbeb; color: #92400e; font-size: 11px; font-weight: 600; }
  .mode-bar.live { border-color: #bbf7d0; background: #f0fdf4; color: #166534; }
  .mode-toggle { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; accent-color: var(--jh-brand); }
  .saved-badge { font-size: 10px; color: var(--jh-muted); }
  .progress-box { display: flex; flex-direction: column; gap: 4px; padding: 6px 9px; border-radius: 8px; background: #fff; border: 1px solid var(--jh-border); }
  .progress-text { font-size: 11px; color: var(--jh-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .progress-track { height: 4px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .progress-fill { height: 100%; width: 0%; background: var(--jh-brand); transition: width .25s ease; }
  .btns { display: flex; gap: 6px; }
  button.act { flex: 1; border: 0; border-radius: 8px; padding: 7px 10px; cursor: pointer; font-weight: 600; font-size: 12px; color: #fff; background: var(--jh-brand); }
  button.act:hover { background: var(--jh-brand-dark); }
  button.act:disabled { opacity: .45; cursor: not-allowed; }
  button.act.ghost { background: #e2e8f0; color: #1e293b; }
  button.act.warn { background: #dc2626; } button.act.amber { background: #d97706; } button.act.sm { padding: 4px 8px; font-size: 11px; flex: 0 0 auto; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
  .stat-card { background: #fff; border: 1px solid var(--jh-border); border-radius: 7px; padding: 4px 6px; display: flex; align-items: baseline; justify-content: space-between; font-size: 11px; color: var(--jh-muted); }
  .stat-card b { color: var(--jh-brand); font-size: 13px; } .stat-card.ok b { color: var(--jh-ok); } .stat-card.err b { color: var(--jh-err); }
  .tabs { display: flex; background: #f1f5f9; border-bottom: 1px solid var(--jh-border); }
  .tabs button { flex: 1; border: 0; background: transparent; padding: 8px 2px; cursor: pointer; color: var(--jh-muted); font-size: 12px; font-weight: 600; border-bottom: 2px solid transparent; }
  .tabs button.active { color: var(--jh-brand); border-bottom-color: var(--jh-brand); background: #fff; }
  .body { display: flex; flex-direction: column; min-height: 0; flex: 1; }
  .body.collapsed { display: none; }
  .tab-scroll { padding: 10px 12px; overflow-y: auto; flex: 1; min-height: 180px; scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track); }
  .tabpane { display: none; flex-direction: column; gap: 9px; } .tabpane.active { display: flex; }
  fieldset { border: 1px solid var(--jh-border); border-radius: 10px; padding: 9px 10px 10px; margin: 0; background: #fff; min-width: 0; }
  legend { padding: 0 6px; font-weight: 700; color: var(--jh-brand); font-size: 11px; }
  .field { display: flex; align-items: center; gap: 6px; margin: 5px 0; min-width: 0; }
  .field.top { align-items: flex-start; }
  .field > .lb { flex: 0 0 74px; color: var(--jh-muted); font-size: 11px; font-weight: 600; padding-top: 2px; }
  input[type=text], input[type=number], textarea, select { flex: 1; min-width: 0; border: 1px solid #cbd5e1; border-radius: 7px; padding: 5px 8px; font-size: 12px; color: var(--jh-text); background: #fff; accent-color: var(--jh-brand); }
  #d-cities { width: 100%; flex: 0 0 auto; }
  textarea { resize: vertical; min-height: 46px; line-height: 1.45; }
  .row2 { display: flex; gap: 6px; align-items: center; margin: 4px 0; min-width: 0; }
  .row2 > label { display: flex; align-items: center; gap: 4px; flex: 1; min-width: 0; font-size: 11px; color: var(--jh-muted); white-space: nowrap; }
  .row2 input[type=number] { flex: 1; min-width: 44px; width: 44px; padding: 4px 6px; }
  .inline-chk { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; font-size: 11px; color: var(--jh-text); accent-color: var(--jh-brand); white-space: nowrap; }
  .chip-group { display: flex; flex-wrap: wrap; gap: 4px; flex: 1; }
  .chip { display: inline-flex; align-items: center; gap: 3px; padding: 2px 7px; border-radius: 999px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; font-size: 11px; cursor: pointer; -webkit-user-select: none; user-select: none; }
  .chip input { position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none; }
  .chip:has(:checked) { background: var(--jh-brand-soft); border-color: var(--jh-brand); color: var(--jh-brand-dark); font-weight: 600; }
  .dirbar { display: flex; gap: 5px; align-items: center; margin-bottom: 6px; }
  .dirbar select { flex: 1; font-weight: 600; }
  .log-tools { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
  .filter-pill { border: 1px solid var(--jh-border); background: #fff; color: var(--jh-muted); border-radius: 999px; padding: 3px 9px; font-size: 11px; cursor: pointer; font-weight: 600; }
  .filter-pill.active { background: var(--jh-brand); border-color: var(--jh-brand); color: #fff; }
  .log { height: 280px; overflow-y: auto; background: #0f172a; color: #e2e8f0; border-radius: 9px; padding: 8px 10px; font-family: Consolas, monospace; font-size: 11px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; }
  .log-line.ok { color: #4ade80; } .log-line.warn { color: #fbbf24; } .log-line.err { color: #f87171; } .log-line.dim { color: #94a3b8; }
  .footer-bar { padding: 6px 12px; background: #0f172a; color: #cbd5e1; border-top: 1px solid #1e293b; display: flex; align-items: center; gap: 8px; }
  .mini-log { flex: 1; font-family: Consolas, monospace; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
  .mini-log.ok { color: #4ade80; } .mini-log.warn { color: #fbbf24; } .mini-log.err { color: #f87171; } .mini-log.dim { color: #94a3b8; }
  .scroll { max-height: 260px; overflow: auto; border: 1px solid var(--jh-border); border-radius: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border-bottom: 1px solid #eef2f7; padding: 5px 6px; text-align: left; vertical-align: top; }
  th { position: sticky; top: 0; background: #f8fafc; color: var(--jh-muted); font-weight: 700; }
  .badge { display: inline-block; padding: 1px 6px; border-radius: 999px; font-size: 10px; font-weight: 600; background: #e2e8f0; color: #334155; }
  .badge.ok { background: #dcfce7; color: #166534; } .badge.dry { background: #fef3c7; color: #92400e; } .badge.err { background: #fee2e2; color: #991b1b; }
  .hint { color: var(--jh-muted); font-size: 11px; line-height: 1.45; }
</style>
<div class="panel" id="jh-panel">
  <div class="head" id="jh-head">
    <button type="button" class="drag-handle" id="jh-drag" aria-label="拖动智联招聘 JobHunter 面板">
      <span class="title">JobHunter · 智联招聘</span>
      <span class="ver">v${VERSION}</span>
    </button>
    <span class="status-pill" id="jh-status-pill" data-tone="idle">空闲待命</span>
    <button type="button" class="head-btn" id="jh-dock">停靠</button>
    <button type="button" class="head-btn" id="jh-collapse">收起</button>
  </div>

  <div class="body" id="jh-body">
    <div class="control-strip">
      <div class="mode-bar" id="jh-mode-bar">
        <label class="mode-toggle"><input type="checkbox" id="g-dry"><span id="jh-mode-label">试运行预览模式（仅筛选记录，不投递/不发消息）</span></label>
        <span class="saved-badge" id="jh-saved-badge">已自动记忆</span>
      </div>
      <div class="progress-box">
        <div class="progress-text" id="jh-progress-text">就绪：点击「开始运行」自动搜索、筛选并投递智联招聘岗位</div>
        <div class="progress-track"><div class="progress-fill" id="jh-progress-fill"></div></div>
      </div>
      <div class="btns">
        <button type="button" class="act" id="jh-start">开始试运行</button>
        <button type="button" class="act amber" id="jh-pause" disabled>暂停</button>
        <button type="button" class="act warn" id="jh-stop" disabled>停止</button>
        <button type="button" class="act ghost sm" id="jh-diag">页面自检</button>
      </div>
      <div class="stats">
        <div class="stat-card"><span>扫描</span><b id="st-scan">0</b></div>
        <div class="stat-card ok"><span>命中</span><b id="st-match">0</b></div>
        <div class="stat-card ok"><span>已投递</span><b id="st-resume">0</b></div>
        <div class="stat-card ok"><span>已招呼</span><b id="st-greet">0</b></div>
        <div class="stat-card"><span>跳过</span><b id="st-skip">0</b></div>
        <div class="stat-card err"><span>失败</span><b id="st-fail">0</b></div>
        <div class="stat-card"><span>试运行</span><b id="st-dry">0</b></div>
        <div class="stat-card"><span>今日</span><b id="st-today">0</b></div>
      </div>
    </div>

    <div class="tabs" id="jh-tabs">
      <button type="button" data-tab="dir" class="active">方向与筛选</button>
      <button type="button" data-tab="company">公司与节律</button>
      <button type="button" data-tab="records">投递记录</button>
      <button type="button" data-tab="logs">实时日志</button>
    </div>

    <div class="tab-scroll">
      <div class="tabpane active" data-pane="dir">
        <fieldset>
          <legend>① 求职方向与岗位筛选（各方向独立生效）</legend>
          <div class="dirbar">
            <select id="d-select"></select>
            <button type="button" class="act sm" id="d-add">新增</button>
            <button type="button" class="act ghost sm" id="d-dup">复制</button>
            <button type="button" class="act warn sm" id="d-del">删除</button>
          </div>
          <div class="row2">
            <label class="inline-chk" title="勾选：逗号/顿号隔开的词挨个搜索；不勾：合并成一个词搜索"><input type="checkbox" id="d-split-search"> 分开逐个搜索</label>
            <label class="inline-chk" title="不勾（默认）：只运行上方当前选中的方向；勾选：依次运行所有已启用的方向"><input type="checkbox" id="d-run-all"> 轮询全部已启用方向</label>
          </div>
          <div class="row2">
            <label class="inline-chk" title="仅在勾选「轮询全部已启用方向」时生效"><input type="checkbox" id="d-enabled"> 允许本方向参与轮询</label>
          </div>
          <div class="field"><span class="lb">方向名称</span><input type="text" id="d-name"></div>
          <div class="field top"><span class="lb">方向搜索词</span><textarea id="d-search" placeholder="逗号或顿号分隔"></textarea></div>
          <div class="field top">
            <span class="lb">期望城市</span>
            <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
              <div class="chip-group" id="d-city-chips"></div>
              <input type="text" id="d-cities" placeholder="勾选快捷城市或手动输入">
            </div>
          </div>
          <div class="row2">
            <label>最低月薪(K)<input type="number" id="d-sal-min" min="0" max="500"></label>
            <label>最高(0不限)<input type="number" id="d-sal-max" min="0" max="500"></label>
            <label class="inline-chk" style="flex:0 0 auto"><input type="checkbox" id="d-negotiable"> 允许面议</label>
          </div>
          <div class="field top"><span class="lb">工作经验</span><div class="chip-group" id="d-exp-chips"></div></div>
          <div class="field top"><span class="lb">学历要求</span><div class="chip-group" id="d-edu-chips"></div></div>
          <div class="row2">
            <label class="inline-chk"><input type="checkbox" id="d-active"> 仅筛选活跃 HR</label>
            <label class="inline-chk"><input type="checkbox" id="d-skip-applied"> 跳过历史已投</label>
          </div>
          <div class="row2">
            <label>最低匹配分<input type="number" id="d-min-score" min="0" max="100"></label>
            <label>同司冷却(天)<input type="number" id="d-cooldown" min="0" max="365"></label>
          </div>
          <div class="field"><span class="lb">标题必含词</span><input type="text" id="d-title-inc" placeholder="标题含任一词即可，留空不限"></div>
          <div class="field"><span class="lb">标题排除词</span><input type="text" id="d-title-exc" placeholder="如：外包, 驻场, 实习, 培训"></div>
          <div class="field top"><span class="lb">JD 匹配词</span><textarea id="d-jd-kw" placeholder="命中任一关键词即通过（命中越多得分越高），留空不限"></textarea></div>
          <div class="field"><span class="lb">JD 排除词</span><input type="text" id="d-jd-exc" placeholder="命中即淘汰"></div>
        </fieldset>

        <fieldset>
          <legend>② 本方向专属附件简历与 IM 打招呼话术</legend>
          <div class="row2">
            <label class="inline-chk"><input type="checkbox" id="d-auto-resume"> 自动选择附件简历投递</label>
            <label class="inline-chk"><input type="checkbox" id="d-auto-greet"> 投递后自动在 IM 发打招呼语</label>
          </div>
          <div class="field"><span class="lb">附件简历名</span><input type="text" id="d-resume" placeholder="如：前端工程师简历（精准匹配防错发）"></div>
          <div class="field top"><span class="lb">专属话术</span><textarea id="d-greeting" style="min-height:60px" placeholder="支持变量：{job_title} {company} {hr_name} {salary} {matched_keywords}"></textarea></div>
        </fieldset>
      </div>

      <div class="tabpane" data-pane="company">
        <fieldset>
          <legend>公司工商门槛与黑名单（所有方向共享）</legend>
          <div class="row2">
            <label>最低注册资本(万)<input type="number" id="f-capital" min="0"></label>
            <label>最低成立年限(年)<input type="number" id="f-years" min="0"></label>
          </div>
          <div class="row2">
            <label class="inline-chk"><input type="checkbox" id="f-allow-missing"> 工商信息缺失放行</label>
            <label class="inline-chk"><input type="checkbox" id="f-visit-company"> 缺失时补查公司页</label>
          </div>
          <div class="field top"><span class="lb">公司黑名单</span><textarea id="f-company-exc" placeholder="逗号/顿号或换行分隔"></textarea></div>
        </fieldset>

        <fieldset>
          <legend>拟人节律、限额与跨平台配置互通</legend>
          <div class="row2">
            <label>单次上限<input type="number" id="b-max-run" min="1"></label>
            <label>每日上限<input type="number" id="b-max-day" min="1"></label>
            <label>每词最多批数<input type="number" id="b-max-pages" min="1" max="30"></label>
          </div>
          <div class="row2">
            <label>岗位间隔(秒)<input type="number" id="b-delay-min" min="1"></label>
            <label>~<input type="number" id="b-delay-max" min="1"></label>
          </div>
          <div class="row2">
            <label>每 N 岗长休<input type="number" id="b-rest-every" min="0"></label>
            <label>休息(秒)<input type="number" id="b-rest-min" min="0"></label>
            <label>~<input type="number" id="b-rest-max" min="0"></label>
          </div>
          <div class="btns" style="margin-top:6px;">
            <button type="button" class="act ghost sm" id="cfg-export">导出配置 JSON</button>
            <button type="button" class="act ghost sm" id="cfg-import">导入配置 JSON</button>
          </div>
          <div class="hint" style="margin-top:4px;">支持与 BOSS直聘 / 前程无忧 油猴脚本一键导入导出求职方向配置。</div>
        </fieldset>
      </div>

      <div class="tabpane" data-pane="records">
        <div class="row2">
          <input type="text" id="r-search" placeholder="筛选岗位 / 公司 / 方向...">
          <select id="r-status" style="flex:0 0 108px">
            <option value="all">全部状态</option>
            <option value="applied">已投递/招呼</option>
            <option value="dry">试运行命中</option>
            <option value="failed">失败</option>
          </select>
        </div>
        <div class="btns">
          <button type="button" class="act sm" id="r-export">导出 CSV</button>
          <button type="button" class="act ghost sm" id="r-clear">清空记录</button>
          <button type="button" class="act ghost sm" id="r-reset-seen">清空去重</button>
        </div>
        <div class="scroll">
          <table id="r-table">
            <thead><tr><th>时间</th><th>岗位 / 公司</th><th>方向</th><th>分</th><th>状态</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
        <div class="hint" id="r-count"></div>
      </div>

      <div class="tabpane" data-pane="logs">
        <div class="log-tools">
          <button type="button" class="filter-pill active" data-log-filter="all">全部</button>
          <button type="button" class="filter-pill" data-log-filter="ok">命中/成功</button>
          <button type="button" class="filter-pill" data-log-filter="skip">跳过</button>
          <button type="button" class="filter-pill" data-log-filter="issue">警告/错误</button>
          <span style="flex:1"></span>
          <button type="button" class="act ghost sm" id="log-copy">复制日志</button>
          <button type="button" class="act ghost sm" id="log-clear">清空</button>
        </div>
        <div class="log" id="jh-log"></div>
      </div>
    </div>

    <div class="footer-bar">
      <span class="mini-log dim" id="jh-mini-log" title="点击查看实时日志">智联招聘 JobHunter 就绪</span>
    </div>
  </div>
</div>`;

  function saveUiState() { store.set(K_UI, uiState); }
  function persist(showSaved) {
    if (autoSaveTimer) { clearTimeout(autoSaveTimer); autoSaveTimer = null; }
    store.set(K_CFG, cfg);
    if (showSaved !== false && ui.root) { const b = ui.root.getElementById('jh-saved-badge'); if (b) b.textContent = `已保存 ${nowTime()}`; }
  }
  function refreshReadySummary() {
    if (state.running) return;
    const tasks = buildTasks();
    const runAll = Boolean(cfg.delivery && cfg.delivery.runAllDirections);
    if (!tasks.length) {
      state.progressText = '就绪：当前没有可执行的求职方向，请检查方向配置';
    } else if (!runAll) {
      const d = currentDirObj();
      const mode = d.splitSearch !== false ? '分搜' : '合搜';
      state.progressText = `就绪：当前方向【${d.name || '未命名方向'}】｜${tasks.length} 组搜索（${mode}）`;
    } else {
      const names = Array.from(new Set(tasks.map((t) => t.dirName)));
      state.progressText = `就绪：轮询 ${names.length} 个方向（${names.join(' → ')}）｜共 ${tasks.length} 组搜索`;
    }
    updateStatusUI();
  }
  function schedulePersist() { if (autoSaveTimer) clearTimeout(autoSaveTimer); autoSaveTimer = setTimeout(() => persist(true), 250); }
  function currentDirObj() {
    if (!cfg.directions.length) cfg.directions.push(makeDefaultDirection('默认求职方向'));
    if (uiState.currentDir >= cfg.directions.length || uiState.currentDir < 0) uiState.currentDir = 0;
    return cfg.directions[uiState.currentDir];
  }
  function updateStatusUI() {
    if (!ui.root) return;
    const pill = ui.root.getElementById('jh-status-pill');
    if (pill) { pill.textContent = state.statusText; pill.setAttribute('data-tone', state.statusTone || 'idle'); }
    const pt = ui.root.getElementById('jh-progress-text'); if (pt) pt.textContent = state.progressText;
    const pf = ui.root.getElementById('jh-progress-fill'); if (pf) pf.style.width = `${Math.max(0, Math.min(100, state.progressPct || 0))}%`;
    const bs = ui.root.getElementById('jh-start');
    const bp = ui.root.getElementById('jh-pause');
    const bst = ui.root.getElementById('jh-stop');
    if (bs) { bs.disabled = state.running; bs.textContent = cfg.delivery.dryRun ? '开始试运行' : '开始正式投递'; }
    if (bp) { bp.disabled = !state.running; bp.textContent = state.paused ? '继续' : '暂停'; }
    if (bst) bst.disabled = !state.running;
    const mb = ui.root.getElementById('jh-mode-bar'); const ml = ui.root.getElementById('jh-mode-label');
    if (mb && ml) {
      const live = !cfg.delivery.dryRun;
      mb.classList.toggle('live', live);
      ml.textContent = live ? '正式执行模式（将精准投递附件简历并发送 IM 招呼）' : '试运行预览模式（仅筛选记录，不投递/不发消息）';
    }
  }
  function setStatus(text, tone, progressText, pct) {
    state.statusText = text; state.statusTone = tone || 'idle';
    if (progressText !== undefined) state.progressText = progressText;
    if (pct !== undefined) state.progressPct = pct;
    updateStatusUI();
  }
  function switchTab(tabName) {
    if (!ui.root) return;
    uiState.activeTab = tabName; saveUiState();
    ui.root.querySelectorAll('#jh-tabs button').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tabName));
    ui.root.querySelectorAll('.tabpane').forEach((p) => p.classList.toggle('active', p.getAttribute('data-pane') === tabName));
    if (tabName === 'records') renderRecords();
    if (tabName === 'logs') renderLogDom();
  }
  function buildChips(container, options, onChange) {
    if (!container) return;
    container.innerHTML = options.map((opt) => `<label class="chip"><input type="checkbox" value="${escapeHtml(opt)}"><span>${escapeHtml(opt)}</span></label>`).join('');
    container.addEventListener('change', onChange);
  }
  function syncChipsFromString(c, raw) { if (!c) return; const set = new Set(splitWords(raw)); c.querySelectorAll('input[type="checkbox"]').forEach((cb) => { cb.checked = set.has(cb.value); }); }
  function readChipsAsList(c) { return c ? Array.from(c.querySelectorAll('input[type="checkbox"]:checked')).map((cb) => cb.value) : []; }
  function clampPanelPosition(left, top) {
    if (!ui.host || !ui.panel) return;
    const w = ui.panel.offsetWidth || 448; const h = ui.panel.offsetHeight || 120;
    const cl = Math.max(8, Math.min(left, Math.max(8, window.innerWidth - w - 8)));
    const ct = Math.max(8, Math.min(top, Math.max(8, window.innerHeight - Math.min(h, 140) - 8)));
    ui.host.style.right = 'auto'; ui.host.style.left = `${cl}px`; ui.host.style.top = `${ct}px`;
    uiState.left = cl; uiState.top = ct;
  }
  function setupDragging(handle) {
    let ox = 0; let oy = 0; let moved = false;
    handle.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const rect = ui.host.getBoundingClientRect(); ox = ev.clientX - rect.left; oy = ev.clientY - rect.top; moved = false;
      try { handle.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    });
    handle.addEventListener('pointermove', (ev) => {
      if (!handle.hasPointerCapture || !handle.hasPointerCapture(ev.pointerId)) return;
      handle.classList.add('dragging'); moved = true; clampPanelPosition(ev.clientX - ox, ev.clientY - oy);
    });
    handle.addEventListener('lostpointercapture', () => { handle.classList.remove('dragging'); if (moved) saveUiState(); });
    window.addEventListener('resize', () => { if (uiState.left != null && uiState.top != null) clampPanelPosition(uiState.left, uiState.top); });
  }

  function buildPanel() {
    if (document.getElementById('jhzl-host')) return;
    const host = document.createElement('div');
    host.id = 'jhzl-host';
    host.style.cssText = 'position:fixed;z-index:2147483647;top:68px;right:16px;';
    document.documentElement.appendChild(host);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = PANEL_HTML;
    ui.host = host; ui.root = root; ui.panel = root.getElementById('jh-panel');
    ui.body = root.getElementById('jh-body'); ui.log = root.getElementById('jh-log'); ui.miniLog = root.getElementById('jh-mini-log');

    if (uiState.left != null && uiState.top != null) clampPanelPosition(uiState.left, uiState.top);
    if (uiState.collapsed) { ui.body.classList.add('collapsed'); root.getElementById('jh-collapse').textContent = '展开'; }
    root.getElementById('jh-collapse').addEventListener('click', (ev) => { const c = ui.body.classList.toggle('collapsed'); ev.target.textContent = c ? '展开' : '收起'; uiState.collapsed = c; saveUiState(); });
    root.getElementById('jh-dock').addEventListener('click', () => { const rect = host.getBoundingClientRect(); const left = rect.left > window.innerWidth / 2; clampPanelPosition(left ? 16 : window.innerWidth - (ui.panel.offsetWidth || 448) - 16, Math.max(64, rect.top)); saveUiState(); });
    setupDragging(root.getElementById('jh-drag'));
    root.getElementById('jh-tabs').addEventListener('click', (ev) => { const btn = ev.target.closest('button[data-tab]'); if (btn) switchTab(btn.getAttribute('data-tab')); });
    ui.miniLog.addEventListener('click', () => switchTab('logs'));

    buildChips(root.getElementById('d-city-chips'), QUICK_CITIES, () => {
      const d = currentDirObj();
      const custom = splitWords(d.cities).filter((c) => !QUICK_CITIES.includes(c));
      d.cities = uniqueJoin([readChipsAsList(root.getElementById('d-city-chips')).join(','), custom.join(',')]);
      root.getElementById('d-cities').value = d.cities; persist();
    });
    buildChips(root.getElementById('d-exp-chips'), EXP_OPTIONS, () => { currentDirObj().experienceLevels = readChipsAsList(root.getElementById('d-exp-chips')).join(', '); persist(); });
    buildChips(root.getElementById('d-edu-chips'), EDU_OPTIONS, () => { currentDirObj().educationLevels = readChipsAsList(root.getElementById('d-edu-chips')).join(', '); persist(); });

    bindAll(); loadGlobalForm(); renderDirections(); renderRecords(); refreshStats();
    switchTab(uiState.activeTab || 'dir'); updateStatusUI(); renderLogDom();
  }

  const GLOBAL_FIELDS = {
    'f-company-exc': ['filters', 'companyExclude', 'text'],
    'f-capital': ['filters', 'companyMinCapitalWan', 'number'],
    'f-years': ['filters', 'companyMinYears', 'number'],
    'b-max-run': ['behavior', 'maxPerRun', 'number'],
    'b-max-day': ['behavior', 'maxPerDay', 'number'],
    'b-max-pages': ['behavior', 'maxPagesPerKeyword', 'number'],
    'b-delay-min': ['behavior', 'minDelay', 'number'],
    'b-delay-max': ['behavior', 'maxDelay', 'number'],
    'b-rest-every': ['behavior', 'restEvery', 'number'],
    'b-rest-min': ['behavior', 'restMin', 'number'],
    'b-rest-max': ['behavior', 'restMax', 'number'],
  };
  const GLOBAL_CHECKS = {
    'f-allow-missing': ['filters', 'allowMissingCompanyInfo'],
    'f-visit-company': ['filters', 'visitCompanyDetailIfMissing'],
    'g-dry': ['delivery', 'dryRun'],
    'd-run-all': ['delivery', 'runAllDirections'],
  };

  function bindAll() {
    const r = ui.root;
    Object.entries(GLOBAL_FIELDS).forEach(([id, [g, k, t]]) => {
      const el = r.getElementById(id); if (!el) return;
      const sync = (imm) => { cfg[g][k] = t === 'number' ? Number(el.value) || 0 : el.value; if (imm) persist(); else schedulePersist(); };
      el.addEventListener('input', () => sync(false)); el.addEventListener('change', () => sync(true));
    });
    Object.entries(GLOBAL_CHECKS).forEach(([id, [g, k]]) => {
      const el = r.getElementById(id); if (!el) return;
      el.addEventListener('change', () => { cfg[g][k] = el.checked; persist(); updateStatusUI(); if (id === 'd-run-all') refreshReadySummary(); });
    });
    const dirText = { 'd-name': 'name', 'd-search': 'searchKeywords', 'd-cities': 'cities', 'd-title-inc': 'titleInclude', 'd-title-exc': 'titleExclude', 'd-jd-kw': 'jdKeywords', 'd-jd-exc': 'jdExclude', 'd-resume': 'resumeName', 'd-greeting': 'greeting' };
    Object.entries(dirText).forEach(([id, k]) => {
      const el = r.getElementById(id); if (!el) return;
      const sync = (imm) => { const d = currentDirObj(); d[k] = el.value; if (k === 'cities') syncChipsFromString(r.getElementById('d-city-chips'), d.cities); if (imm) { persist(); if (k === 'name' || k === 'searchKeywords') renderDirections(); if (k === 'cities') refreshReadySummary(); } else { schedulePersist(); if (k === 'name' || k === 'searchKeywords' || k === 'cities') refreshReadySummary(); } };
      el.addEventListener('input', () => sync(false)); el.addEventListener('change', () => sync(true));
    });
    const dirNum = { 'd-sal-min': 'salaryMin', 'd-sal-max': 'salaryMax', 'd-min-score': 'minScore', 'd-cooldown': 'sameCompanyDays' };
    Object.entries(dirNum).forEach(([id, k]) => {
      const el = r.getElementById(id); if (!el) return;
      const sync = (imm) => { currentDirObj()[k] = Number(el.value) || 0; if (imm) persist(); else schedulePersist(); };
      el.addEventListener('input', () => sync(false)); el.addEventListener('change', () => sync(true));
    });
    const dirChk = { 'd-enabled': 'enabled', 'd-split-search': 'splitSearch', 'd-negotiable': 'allowNegotiable', 'd-active': 'activeOnly', 'd-skip-applied': 'skipApplied', 'd-auto-resume': 'autoSendResume', 'd-auto-greet': 'autoGreet' };
    Object.entries(dirChk).forEach(([id, k]) => {
      const el = r.getElementById(id); if (!el) return;
      el.addEventListener('change', () => { currentDirObj()[k] = el.checked; persist(); if (k === 'enabled' || k === 'splitSearch') renderDirections(); });
    });

    r.getElementById('d-select').addEventListener('change', (ev) => {
      uiState.currentDir = Number(ev.target.value) || 0;
      saveUiState();
      loadDirectionForm();
      const activeDir = currentDirObj();
      if (state.running) {
        log('warn', `已切换面板方向为【${activeDir.name}】；当前任务正在运行旧方向，请先点「停止」再重新开始。`);
      } else {
        clearRunState();
        refreshReadySummary();
        log('info', `已切换求职方向为【${activeDir.name}】`);
      }
    });
    r.getElementById('d-add').addEventListener('click', () => { cfg.directions.push(makeDefaultDirection(`求职方向${cfg.directions.length + 1}`)); uiState.currentDir = cfg.directions.length - 1; persist(); saveUiState(); renderDirections(); });
    r.getElementById('d-dup').addEventListener('click', () => { const c = JSON.parse(JSON.stringify(currentDirObj())); c.name = `${c.name} (副本)`; cfg.directions.push(c); uiState.currentDir = cfg.directions.length - 1; persist(); saveUiState(); renderDirections(); });
    r.getElementById('d-del').addEventListener('click', () => { if (cfg.directions.length <= 1) { log('warn', '至少保留一个求职方向。'); return; } cfg.directions.splice(uiState.currentDir, 1); uiState.currentDir = 0; persist(); saveUiState(); renderDirections(); });

    r.getElementById('jh-start').addEventListener('click', startRun);
    r.getElementById('jh-pause').addEventListener('click', () => { if (!state.running) return; state.paused = !state.paused; setStatus(state.paused ? '已暂停' : '运行中', state.paused ? 'paused' : 'running'); });
    r.getElementById('jh-stop').addEventListener('click', () => { state.stopFlag = true; state.paused = false; state.navigating = false; clearRunState(); setStatus('正在停止', 'paused', '正在安全停止...'); log('warn', '已手动停止任务并清除续跑游标。', true); });
    r.getElementById('jh-diag').addEventListener('click', () => {
      switchTab('logs');
      log('info', `页面自检：${diagnosePage()}`);
      const cards = findCards();
      if (cards.length) { const j = parseCard(cards[0]); log('ok', `首卡：${j ? `${j.title} @ ${j.company}｜${j.salary}｜${j.city}` : '失败'}`); }
    });

    r.getElementById('cfg-export').addEventListener('click', async () => {
      const payload = JSON.stringify({ directions: cfg.directions, filters: cfg.filters, behavior: cfg.behavior, delivery: cfg.delivery }, null, 2);
      try { await navigator.clipboard.writeText(payload); log('ok', '配置 JSON 已复制到剪贴板，可直接粘贴导入到 BOSS / 51job 脚本！'); }
      catch (err) { window.prompt('复制以下配置 JSON：', payload); }
    });
    r.getElementById('cfg-import').addEventListener('click', () => {
      const raw = window.prompt('请粘贴从 BOSS / 51job / 智联导出的配置 JSON：');
      if (!raw || !raw.trim()) return;
      try { cfg = normalizeConfig(deepMerge(cfg, JSON.parse(raw))); persist(); loadGlobalForm(); renderDirections(); updateStatusUI(); log('ok', `已成功导入配置（共 ${cfg.directions.length} 个求职方向）！`); }
      catch (err) { log('err', `配置 JSON 无效：${err && err.message ? err.message : err}`); }
    });

    const rs = r.getElementById('r-search'); const rst = r.getElementById('r-status');
    rs.value = uiState.recSearch || ''; rst.value = uiState.recStatus || 'all';
    rs.addEventListener('input', () => { uiState.recSearch = rs.value; saveUiState(); renderRecords(); });
    rst.addEventListener('change', () => { uiState.recStatus = rst.value; saveUiState(); renderRecords(); });
    r.getElementById('r-export').addEventListener('click', exportCsv);

    const bindTwo = (btn, l1, l2, fn) => {
      let tm = null;
      btn.addEventListener('click', () => {
        if (btn.dataset.armed !== '1') { btn.dataset.armed = '1'; btn.textContent = l2; tm = setTimeout(() => { btn.dataset.armed = ''; btn.textContent = l1; }, 3500); return; }
        clearTimeout(tm); btn.dataset.armed = ''; btn.textContent = l1; fn();
      });
    };
    bindTwo(r.getElementById('r-clear'), '清空记录', '确认清空?', () => { records = []; store.set(K_RECORDS, records); renderRecords(); log('ok', '已清空记录。'); });
    bindTwo(r.getElementById('r-reset-seen'), '清空去重', '确认重置?', () => { seen = {}; store.set(K_SEEN, seen); log('ok', '已重置去重记录。'); });

    r.querySelectorAll('[data-log-filter]').forEach((btn) => {
      const v = btn.getAttribute('data-log-filter');
      btn.classList.toggle('active', v === (uiState.logFilter || 'all'));
      btn.addEventListener('click', () => { uiState.logFilter = v; saveUiState(); r.querySelectorAll('[data-log-filter]').forEach((b) => b.classList.toggle('active', b === btn)); renderLogDom(); });
    });
    r.getElementById('log-copy').addEventListener('click', async () => {
      const dump = [`=== JobHunter 智联 v${VERSION} ===`, `URL: ${location.href}`, `自检: ${diagnosePage()}`, ...logEntries.map(formatLogLine)].join('\n');
      try { await navigator.clipboard.writeText(dump); log('ok', `已复制 ${logEntries.length} 条日志。`); } catch (err) { log('warn', '请手动复制日志。'); }
    });
    r.getElementById('log-clear').addEventListener('click', () => { logEntries = []; flushLogsNow(); renderLogDom(); log('dim', '已清空日志。'); });
  }

  function loadGlobalForm() {
    const r = ui.root;
    Object.entries(GLOBAL_FIELDS).forEach(([id, [g, k]]) => { const el = r.getElementById(id); if (el) el.value = cfg[g][k] == null ? '' : cfg[g][k]; });
    Object.entries(GLOBAL_CHECKS).forEach(([id, [g, k]]) => { const el = r.getElementById(id); if (el) el.checked = Boolean(cfg[g][k]); });
  }
  function renderDirections() {
    const sel = ui.root && ui.root.getElementById('d-select'); if (!sel) return;
    sel.innerHTML = cfg.directions.map((d, i) => `<option value="${i}">${d.enabled ? '● ' : '○ '}${escapeHtml(d.name || `方向${i + 1}`)} [${splitWords(d.searchKeywords).length}词·${d.splitSearch !== false ? '分搜' : '合搜'}]</option>`).join('');
    if (uiState.currentDir >= cfg.directions.length) uiState.currentDir = 0;
    sel.value = String(uiState.currentDir || 0);
    loadDirectionForm();
    refreshReadySummary();
  }
  function loadDirectionForm() {
    const d = currentDirObj(); const r = ui.root; if (!r || !d) return;
    const sv = (id, v) => { const el = r.getElementById(id); if (el) el.value = v == null ? '' : v; };
    const sc = (id, v) => { const el = r.getElementById(id); if (el) el.checked = Boolean(v); };
    sv('d-name', d.name); sv('d-search', d.searchKeywords); sv('d-cities', d.cities);
    sv('d-sal-min', d.salaryMin); sv('d-sal-max', d.salaryMax); sv('d-min-score', d.minScore); sv('d-cooldown', d.sameCompanyDays);
    sv('d-title-inc', d.titleInclude); sv('d-title-exc', d.titleExclude); sv('d-jd-kw', d.jdKeywords); sv('d-jd-exc', d.jdExclude);
    sv('d-resume', d.resumeName); sv('d-greeting', d.greeting);
    sc('d-enabled', d.enabled); sc('d-split-search', d.splitSearch !== false); sc('d-negotiable', d.allowNegotiable !== false);
    sc('d-active', d.activeOnly); sc('d-skip-applied', d.skipApplied !== false); sc('d-auto-resume', d.autoSendResume !== false); sc('d-auto-greet', d.autoGreet !== false);
    syncChipsFromString(r.getElementById('d-city-chips'), d.cities);
    syncChipsFromString(r.getElementById('d-exp-chips'), d.experienceLevels);
    syncChipsFromString(r.getElementById('d-edu-chips'), d.educationLevels);
  }

  function refreshStats() {
    if (!ui.root) return;
    const s = state.stats;
    const set = (id, v) => { const el = ui.root.getElementById(id); if (el) el.textContent = String(v); };
    set('st-scan', s.scanned); set('st-match', s.matched); set('st-resume', s.resumed); set('st-greet', s.greeted);
    set('st-skip', s.skipped); set('st-fail', s.failed); set('st-dry', s.dry); set('st-today', todayCount());
    saveStats();
  }
  function saveStats() { try { sessionStorage.setItem(S_STATS, JSON.stringify(state.stats)); } catch (err) { /* ignore */ } store.set('jhzl_stats_persist', state.stats); }
  function loadStats() {
    try { const raw = sessionStorage.getItem(S_STATS); if (raw) { state.stats = Object.assign(state.stats, JSON.parse(raw)); return; } } catch (err) { /* ignore */ }
    const p = store.get('jhzl_stats_persist', null); if (p && typeof p === 'object') state.stats = Object.assign(state.stats, p);
  }
  function addRecord(entry) { records.push(entry); if (records.length > 2000) records = records.slice(-2000); store.set(K_RECORDS, records); renderRecords(); }
  function renderRecords() {
    if (!ui.root) return;
    const tbody = ui.root.querySelector('#r-table tbody'); if (!tbody) return;
    const q = String(uiState.recSearch || '').trim().toLowerCase(); const st = uiState.recStatus || 'all';
    const filtered = records.filter((r) => {
      if (st === 'applied' && !/已投递|已招呼/.test(r.status || '')) return false;
      if (st === 'dry' && !/试运行/.test(r.status || '')) return false;
      if (st === 'failed' && !/失败/.test(r.status || '')) return false;
      if (q && !`${r.title || ''} ${r.company || ''} ${r.direction || ''} ${r.status || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const rows = filtered.slice(-200).reverse();
    tbody.innerHTML = rows.length ? rows.map((r) => {
      const s = r.status || '';
      const cls = /失败/.test(s) ? 'err' : /试运行/.test(s) ? 'dry' : /已投递|已招呼/.test(s) ? 'ok' : '';
      const t = r.url ? `<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener" style="color:#2563eb;text-decoration:none;font-weight:600">${escapeHtml(r.title || '')}</a>` : `<b>${escapeHtml(r.title || '')}</b>`;
      return `<tr><td style="white-space:nowrap;color:#64748b">${escapeHtml((r.time || '').slice(5, 16))}</td><td>${t}<div style="color:#64748b;font-size:10px">${escapeHtml(r.company || '')}</div></td><td>${escapeHtml(r.direction || '')}</td><td><b>${r.score == null ? '' : r.score}</b></td><td><span class="badge ${cls}">${escapeHtml(s)}</span></td></tr>`;
    }).join('') : '<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:14px;">暂无匹配的记录</td></tr>';
    const cnt = ui.root.getElementById('r-count'); if (cnt) cnt.textContent = `显示 ${rows.length} 条 / 符合 ${filtered.length} 条 / 总计 ${records.length} 条`;
  }
  function exportCsv() {
    if (!records.length) { log('warn', '暂无记录可导出。'); return; }
    const headers = ['时间', '平台', '岗位', '公司', '城市', '薪资', '匹配分', '命中词', '求职方向', '状态', '话术', '简历', '链接'];
    const rows = records.map((r) => [r.time, PLATFORM, r.title, r.company, r.city, r.salary, r.score, r.matched, r.direction, r.status, r.greeting, r.resume, r.url]);
    const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map((row) => row.map(esc).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `job-hunter-zhilian-${todayKey()}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    log('ok', `已导出 ${records.length} 条记录到 CSV。`);
  }

  // ============================================================
  // 智联新版左右分栏解析、工商补全、附件简历精准投递与 IM 打招呼
  // ============================================================

  function findCards() {
    for (const sel of SEL.cards) {
      const list = document.querySelectorAll(sel);
      if (list && list.length) {
        const vis = Array.from(list).filter((el) => visible(el));
        if (vis.length) return vis;
      }
    }
    return [];
  }
  function diagnosePage() {
    const cards = findCards().length;
    const apply = findVisible(document, SEL.applyBtn);
    const run = loadRunState();
    return `路径=${location.pathname}${location.search.slice(0, 40)}｜卡片=${cards}｜主按钮=${apply ? (apply.innerText || '').trim() : '无'}｜游标=${run ? `任务${run.taskIndex + 1}/${run.tasks.length}` : '无'}`;
  }
  function parseCard(card) {
    if (!card) return null;
    const title = textOf(card, SEL.title);
    const company = textOf(card, SEL.company);
    if (!title && !company) return null;
    const tags = allTexts(card, SEL.tags);
    const ee = parseExpEdu(tags);
    const compHref = attrOf(card, SEL.companyLink, 'href');
    return {
      jobId: card.getAttribute('data-jobid') || '',
      title, company, salary: textOf(card, SEL.salary), city: textOf(card, SEL.city),
      exp: ee.exp, edu: ee.edu, tags, hr: '', hrActive: '',
      url: '', companyUrl: compHref ? new URL(compHref, location.origin).href : '',
      el: card,
    };
  }
  let highlightedCard = null;
  function highlightCard(card) {
    if (highlightedCard && highlightedCard !== card) { highlightedCard.style.outline = ''; highlightedCard.style.outlineOffset = ''; }
    highlightedCard = card || null;
    if (card) { card.style.outline = '2px solid #2563eb'; card.style.outlineOffset = '2px'; try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) { /* ignore */ } }
  }

  async function loadSplitDetail(job, filter) {
    const target = findVisible(job.el, SEL.cardClick) || job.el;
    target.click();
    const normTitle = (job.title || '').trim().slice(0, 10);
    await waitFor(() => {
      const cur = textOf(document, SEL.detailTitle);
      return (cur && normTitle && cur.includes(normTitle)) ? true : null;
    }, 4500, 200);
    await sleep(450);

    const jd = textOf(document, SEL.detailJd);
    const extraTags = allTexts(document, SEL.detailTags);
    job.tags = Array.from(new Set([...(job.tags || []), ...extraTags]));
    job.hr = textOf(document, SEL.detailHrName) || job.hr;
    job.hrActive = allTexts(document, SEL.detailHrActive).join(' ');

    const moreHref = attrOf(document, SEL.detailViewMore, 'href');
    if (moreHref) {
      job.url = new URL(moreHref, location.origin).href;
      const m = job.url.match(/\/jobdetail\/([A-Za-z0-9_]+)\.htm/i);
      if (m && !job.jobId) job.jobId = m[1];
    }
    if (!job.companyUrl) {
      const ch = attrOf(document, SEL.detailCompanyLink, 'href');
      if (ch && !ch.startsWith('javascript:')) job.companyUrl = new URL(ch, location.origin).href;
    }

    let capitalWan = null; let ageYears = null;
    const needBus = filter.companyMinCapitalWan > 0 || filter.companyMinYears > 0;
    if (needBus && filter.visitCompanyDetailIfMissing && job.companyUrl) {
      try {
        const res = await fetch(job.companyUrl, { credentials: 'include' });
        if (res.ok) {
          const txt = new DOMParser().parseFromString(await res.text(), 'text/html').body.textContent || '';
          const cm = txt.match(/注册资[本金][\s:：]*([^\n]{0,40})/);
          if (cm) capitalWan = parseCapitalWan(cm[1]);
          const em = txt.match(/(?:成立时间|成立日期|创立时间)[\s:：]*([^\n]{0,30})/);
          if (em) ageYears = parseAgeYears(em[1]);
        }
      } catch (err) { /* ignore */ }
    }
    return { jd, capitalWan, ageYears };
  }

  function prefilter(job, filter) {
    const tl = (job.title || '').toLowerCase();
    const tinc = splitWords(filter.titleInclude);
    if (tinc.length && !tinc.some((w) => tl.includes(w.toLowerCase()))) return `标题未命中必含词`;
    for (const w of splitWords(filter.titleExclude)) if (tl.includes(w.toLowerCase())) return `标题含排除词「${w}」`;
    for (const w of splitWords(filter.companyExclude)) if ((job.company || '').toLowerCase().includes(w.toLowerCase())) return `公司命中黑名单「${w}」`;
    const wantCities = splitWords(filter.cities).filter((c) => c !== '全国');
    if (wantCities.length && job.city && !wantCities.some((c) => job.city.includes(c))) return `城市 ${job.city} 不匹配`;
    const sal = parseSalaryK(job.salary);
    if (sal.negotiable) { if (!filter.allowNegotiable) return '薪资面议未允许'; }
    else {
      if (filter.salaryMax > 0 && sal.min > filter.salaryMax) return `薪资高于上限 ${filter.salaryMax}K`;
      if (filter.salaryMin > 0 && sal.max < filter.salaryMin) return `薪资低于下限 ${filter.salaryMin}K`;
    }
    if (!matchExpOption(job.exp, splitWords(filter.experienceLevels))) return `经验「${job.exp}」不匹配`;
    if (!matchEduOption(job.edu, splitWords(filter.educationLevels))) return `学历「${job.edu}」不匹配`;
    return '';
  }

  function scoreJob(job, jd, filter) {
    const kws = splitWords(filter.jdKeywords);
    const neg = splitWords(filter.jdExclude);
    const hay = `${job.title || ''}\n${(job.tags || []).join(' ')}\n${jd || ''}`.toLowerCase();
    for (const w of neg) if (hay.includes(w.toLowerCase())) return { pass: false, score: 0, matched: [], reason: `JD 命中排除词「${w}」` };
    const matched = kws.filter((w) => hay.includes(w.toLowerCase()));
    if (kws.length && !matched.length) return { pass: false, score: 0, matched: [], reason: 'JD 未命中任何匹配关键词' };
    let score = 60;
    if (kws.length) score = Math.min(100, Math.round(62 + (matched.length - 1) * 6 + (matched.length / kws.length) * 18));
    const minScore = Number(filter.minScore || 0);
    return { pass: score >= minScore, score, matched: Array.from(new Set(matched)), reason: score >= minScore ? '通过' : `评分 ${score} 低于阈值 ${minScore}` };
  }

  function closeOpenZhilianDialog() {
    const closeBtn = findVisible(document, ['.a-dialog .a-dialog__close', '.a-modal .a-dialog__close', '.deliver-greeting-modal button.deliver-greeting-modal__btn--secondary']);
    if (closeBtn) closeBtn.click();
  }

  function isZhilianApplyVerified(applyBtn) {
    if (findVisible(document, SEL.deliverModal)) return true;
    const t = applyBtn ? (applyBtn.innerText || '').trim() : '';
    if (/已投递|已申请|继续沟通/.test(t) || (applyBtn && applyBtn.disabled)) return true;
    return false;
  }

  function extractResumeTitle(el, titleSelector) {
    if (!el) return '';
    let raw = '';
    if (titleSelector) {
      const sub = el.querySelector(titleSelector);
      raw = sub ? (sub.innerText || sub.textContent || '').trim() : '';
    }
    if (!raw) raw = (el.innerText || el.textContent || '').trim();
    const firstLine = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0] || '';
    return firstLine.replace(/\s*\d{4}[.\-/]\d{1,2}[.\-/]\d{1,2}\s*(上传|更新)?\s*$/, '').trim();
  }

  function compactResumeText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/\.(pdf|docx?|rtf|txt)$/i, '')
      .replace(/[\s\-_·—–.,，、;；()（）\[\]【】+]+/g, '');
  }

  function lcsLength(a, b) {
    const m = a.length;
    const n = b.length;
    if (!m || !n) return 0;
    let prev = new Array(n + 1).fill(0);
    let curr = new Array(n + 1).fill(0);
    for (let i = 1; i <= m; i += 1) {
      for (let j = 1; j <= n; j += 1) {
        curr[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], curr[j - 1]);
      }
      const tmp = prev; prev = curr; curr = tmp; curr.fill(0);
    }
    return prev[n];
  }

  function pickResumeItem(items, resumeName, titleSelector) {
    const list = Array.from(items || []).map((el) => {
      const title = extractResumeTitle(el, titleSelector);
      return { el, title, compact: compactResumeText(title) };
    });
    const available = list.map((x) => x.title).filter(Boolean);
    const query = String(resumeName || '').trim();
    if (!list.length) return { picked: null, title: '', available, fuzzy: false };
    if (!query) return { picked: list[0].el, title: list[0].title, available, fuzzy: false };

    const qCompact = compactResumeText(query);
    const qTokens = query
      .replace(/\.(pdf|docx?|rtf|txt)$/i, '')
      .split(/[\s\-_·—–,，、;；()（）\[\]【】+]+/)
      .map((s) => compactResumeText(s))
      .filter(Boolean);

    let best = null;
    let bestScore = -1;
    for (const item of list) {
      if (!item.compact) continue;
      let score = -1;
      const extraLen = Math.max(0, item.compact.length - qCompact.length);
      if (qCompact && item.compact === qCompact) {
        score = 1000;
      } else if (qCompact && item.compact.includes(qCompact)) {
        score = 800 - Math.min(200, extraLen);
      } else if (qTokens.length >= 2 && qTokens.every((tk) => item.compact.includes(tk))) {
        score = 600 - Math.min(200, extraLen);
      }
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }
    if (best) return { picked: best.el, title: best.title, available, fuzzy: false };

    if (qCompact.length >= 4) {
      const scored = list
        .filter((item) => item.compact)
        .map((item) => ({ item, ratio: lcsLength(qCompact, item.compact) / qCompact.length }))
        .sort((a, b) => b.ratio - a.ratio);
      if (scored.length) {
        const top = scored[0];
        const secondRatio = scored.length > 1 ? scored[1].ratio : 0;
        if (top.ratio >= 0.8 && top.ratio - secondRatio >= 0.25) {
          return { picked: top.item.el, title: top.item.title, available, fuzzy: true };
        }
      }
    }
    return { picked: null, title: '', available, fuzzy: false };
  }

  async function deliverZhilian(job, greetingText, filter) {
    const applyBtn = findVisible(document, SEL.applyBtn) || findByText(document, ['立即投递', '同意并投递', '继续沟通', '已投递'], 'button');
    let applied = false;
    let resumeUsed = '';
    let greeted = false;

    if (applyBtn) {
      const bt = (applyBtn.innerText || '').trim();
      if (/已投递|已申请|继续沟通/.test(bt)) {
        return { ok: false, already: true, applied: false, greeted: false, used: '', reason: `按钮显示「${bt}」，自动跳过` };
      }

      if (filter.autoSendResume || !filter.autoGreet) {
        applyBtn.click();
        await sleep(rand(900, 1400));

        const deadline = Date.now() + 7000;
        while (Date.now() < deadline) {
          const errEl = findVisible(document, ['.a-job-apply-error-message-panel', '.a-black-user-panel']);
          if (errEl) {
            const msg = (errEl.innerText || '').trim().slice(0, 120);
            closeOpenZhilianDialog();
            return { ok: false, already: false, applied: false, greeted: false, used: '', reason: `智联报错：${msg}` };
          }

          // 1) 新版智联附件简历选择弹窗 (.a-attachment-select)
          const attPanel = findVisible(document, ['.a-attachment-select']);
          if (attPanel) {
            const items = Array.from(attPanel.querySelectorAll('.a-attachment-select__item')).filter((el) => visible(el) && !el.querySelector('.radio-disable'));
            const resPick = pickResumeItem(items, filter.resumeName, '.attachment-name');
            if (!resPick.picked) {
              closeOpenZhilianDialog();
              const cand = resPick.available.length ? `（当前可选：${resPick.available.join(' / ')}）` : '';
              return { ok: false, already: false, applied: false, greeted: false, used: '', reason: `附件简历列表未找到匹配「${filter.resumeName}」的简历${cand}，为防错发已取消` };
            }
            resumeUsed = resPick.title || filter.resumeName || '默认简历';
            if (typeof resPick.picked.scrollIntoView === 'function') resPick.picked.scrollIntoView({ block: 'nearest' });
            resPick.picked.click();
            await sleep(rand(400, 750));
            const submitA = attPanel.querySelector('a.a-attachment-select__action-btn__delivery') || findByText(attPanel, ['投递简历'], 'a, button');
            if (!submitA) { closeOpenZhilianDialog(); return { ok: false, already: false, applied: false, greeted: false, used: '', reason: '未找到「投递简历」提交按钮' }; }
            submitA.click();
            await sleep(rand(1000, 1600));
            continue;
          }

          // 2) 多份在线简历弹窗 (.a-job-apply-resume-selection-panel)
          const onlinePanel = findVisible(document, ['.a-job-apply-resume-selection-panel']);
          if (onlinePanel) {
            const submitB = onlinePanel.querySelector('.a-job-apply-resume-selection-panel__deliver') || findByText(onlinePanel, ['立即申请'], 'button');
            if (submitB) { submitB.click(); resumeUsed = filter.resumeName || '在线简历'; await sleep(rand(1000, 1600)); continue; }
          }

          // 3) 内推码弹窗 -> 跳过
          const invPanel = findVisible(document, ['.a-job-apply-invite-code-panel']);
          if (invPanel) {
            const skipBtn = findByText(invPanel, ['跳过'], 'button');
            if (skipBtn) { skipBtn.click(); await sleep(800); continue; }
          }

          if (isZhilianApplyVerified(applyBtn)) { applied = true; break; }
          await sleep(250);
        }

        if (!applied) {
          closeOpenZhilianDialog();
          return { ok: false, already: false, applied: false, greeted: false, used: '', reason: '未检测到投递成功反馈，已取消记为成功' };
        }

        // 关闭「留在此页」保持主列表不跳走
        const stay = findVisible(document, SEL.deliverStay);
        if (stay) { stay.click(); await sleep(450); }
      }
    }

    // 2. 通过后台独立标签页进入智联 IM 发送自定义打招呼语（不破坏 /jobs/ 主列表！）
    if (filter.autoGreet && greetingText.trim() && job.url) {
      const reqId = `im_${Date.now()}_${rand(100, 999)}`;
      store.set(K_IM_DONE, null);
      store.set(K_PENDING_IM, { id: reqId, ts: Date.now(), greeting: greetingText.trim(), jobTitle: job.title });
      let tabHandle = null;
      try {
        if (typeof GM_openInTab === 'function') tabHandle = GM_openInTab(job.url, { active: false, insert: true });
        else tabHandle = window.open(job.url, '_blank');
      } catch (err) { /* ignore */ }

      const res = await waitFor(() => {
        const d = store.get(K_IM_DONE, null);
        return (d && d.id === reqId) ? d : null;
      }, 22000, 400);

      if (res && res.ok) greeted = true;
      store.set(K_PENDING_IM, null);
      if (tabHandle && typeof tabHandle.close === 'function') {
        try { tabHandle.close(); } catch (err) { /* ignore */ }
      }
    }

    if (!applied && !greeted) {
      return { ok: false, already: false, applied: false, greeted: false, used: '', reason: '投递与 IM 打招呼均未生效' };
    }
    const rLabel = resumeUsed || filter.resumeName || '默认简历';
    const detail = applied && greeted ? `已投递(${rLabel})并发送IM招呼` : applied ? `已投递(${rLabel})` : '已发送IM招呼';
    return { ok: true, already: false, applied, greeted, used: rLabel, reason: detail };
  }

  // ============================================================
  // 跨页续跑与无限滚动主循环
  // ============================================================

  function markSeen(job) { seen[fingerprint(job)] = Date.now(); if (job.company) seen[`company::${job.company}`] = Date.now(); store.set(K_SEEN, seen); }
  function bumpDaily() { const k = todayKey(); daily[k] = (daily[k] || 0) + 1; store.set(K_DAILY, daily); }
  function todayCount() { return daily[todayKey()] || 0; }
  function companyCooling(company, filter) { const d = Number(filter.sameCompanyDays || 0); if (d <= 0 || !company) return false; const last = seen[`company::${company}`]; return Boolean(last) && Date.now() - last < d * 24 * 3600 * 1000; }

  function saveRunState(run) { run.updatedAt = Date.now(); try { sessionStorage.setItem(S_RUN, JSON.stringify(run)); } catch (err) { /* ignore */ } store.set(K_RUN, run); }
  function loadRunState() {
    let run = null;
    try { const raw = sessionStorage.getItem(S_RUN); if (raw) run = JSON.parse(raw); } catch (err) { /* ignore */ }
    if (!run) run = store.get(K_RUN, null);
    if (run && Array.isArray(run.tasks) && run.tasks.length && Date.now() - (run.updatedAt || run.startedAt || 0) < 30 * 60 * 1000) return run;
    return null;
  }
  function clearRunState() { try { sessionStorage.removeItem(S_RUN); } catch (err) { /* ignore */ } store.set(K_RUN, null); }

  function searchUrl(keyword, city) {
    const origin = location.hostname.includes('zhaopin.com') ? 'https://www.zhaopin.com' : location.origin;
    const jl = CITY_CODES[city] || CITY_CODES['全国'];
    return `${origin}/jobs/?jl=${encodeURIComponent(jl)}&kw=${encodeURIComponent(keyword || '')}`;
  }
  function isOnTargetSearch(task) {
    if (!isJobsListPage()) return false;
    if (!task.keyword) return true;
    const sp = new URLSearchParams(location.search);
    const sameKw = (sp.get('kw') || '').trim().toLowerCase() === task.keyword.trim().toLowerCase();
    const wantJl = CITY_CODES[task.city] || '';
    const curJl = (sp.get('jl') || '').trim();
    return sameKw && (!wantJl || !curJl || wantJl === curJl);
  }
  function navigateForTask(run, targetUrl, reasonMsg) {
    state.navigating = true; state.endReason = 'paging';
    saveRunState(run); saveStats();
    setStatus('跨页续跑', 'running', reasonMsg);
    log('info', `${reasonMsg} → ${targetUrl}`, true);
    location.href = targetUrl;
  }

  function startRun() {
    if (state.running) { log('warn', '任务已在运行中。'); return; }
    if (isVerifyPage()) { setStatus('需人工验证', 'error', '请先手动完成登录或验证'); log('err', '请先登录智联招聘后再启动。'); return; }
    persist(false);
    const tasks = buildTasks();
    if (!tasks.length) { log('err', '没有已启用的求职方向。'); return; }
    state.stats = { scanned: 0, matched: 0, greeted: 0, resumed: 0, skipped: 0, failed: 0, dry: 0 };
    refreshStats();
    const run = { tasks, taskIndex: 0, page: 1, startedAt: Date.now(), updatedAt: Date.now() };
    saveRunState(run);
    const scopeLabel = cfg.delivery.runAllDirections ? '轮询全部已启用方向' : `仅当前方向【${currentDirObj().name}】`;
    log('ok', `智联任务启动｜${scopeLabel}｜共 ${tasks.length} 组搜索｜模式=${cfg.delivery.dryRun ? '试运行预览' : '正式执行'}`, true);
    const first = tasks[0];
    if (!isJobsListPage() || (first.keyword && !isOnTargetSearch(first))) {
      navigateForTask(run, searchUrl(first.keyword, first.city), `跳转到第 1 组搜索「${first.keyword || '默认'} · ${first.city || '全国'}」`);
      return;
    }
    runLoop();
  }

  function reachedLimits() {
    const maxRun = Number(cfg.behavior.maxPerRun || 20);
    const maxDay = Number(cfg.behavior.maxPerDay || 30);
    if (state.stats.matched >= maxRun) { log('ok', `已达单次命中上限 ${maxRun}，停止。`); return true; }
    if (!cfg.delivery.dryRun && todayCount() >= maxDay) { log('ok', `已达每日投递上限 ${maxDay}，停止。`); return true; }
    return false;
  }

  async function tryScrollMoreZhilian(prevCount) {
    const left = document.querySelector('.job-split-layout__left');
    if (left) left.scrollTop = left.scrollHeight;
    window.scrollTo(0, document.body.scrollHeight);
    return waitFor(() => (findCards().length > prevCount ? findCards() : null), 4200, 350);
  }

  async function runLoop() {
    const run = loadRunState();
    if (!run || !run.tasks || !run.tasks.length) return;
    state.running = true; state.stopFlag = false; state.paused = false; state.navigating = false; state.endReason = '';
    loadStats(); refreshStats();
    const processedSet = new Set();

    try {
      while (!state.stopFlag) {
        if (isVerifyPage()) { setStatus('需人工验证', 'error', '检测到登录/验证，已安全停止'); state.endReason = 'verify'; break; }
        const task = run.tasks[run.taskIndex];
        if (!task) { state.endReason = 'done'; break; }
        const dir = cfg.directions[task.dirIndex] || cfg.directions[0];
        const filter = mergedFilter(dir);
        const taskTag = `[${run.taskIndex + 1}/${run.tasks.length} · ${dir.name}]`;

        if (task.keyword && !isOnTargetSearch(task)) {
          navigateForTask(run, searchUrl(task.keyword, task.city), `${taskTag} 切换搜索「${task.keyword} · ${task.city || '全国'}」`);
          return;
        }

        setStatus('运行中', 'running', `${taskTag} 等待岗位卡片...`, 10);
        let cards = await waitFor(() => (findCards().length ? findCards() : null), 18000, 500);
        if (!cards || !cards.length) {
          log('warn', `${taskTag} 未加载出岗位卡片：${diagnosePage()}`);
          run.taskIndex += 1;
          const nt = run.tasks[run.taskIndex];
          if (nt && !state.stopFlag) { navigateForTask(run, searchUrl(nt.keyword, nt.city), `切换下一组「${nt.keyword}」`); return; }
          state.endReason = 'nocard'; break;
        }

        const maxRounds = Math.max(1, Number(cfg.behavior.maxPagesPerKeyword || 5));
        let round = 0;
        while (!state.stopFlag && round < maxRounds) {
          round += 1;
          await processBatch(cards, dir, filter, processedSet, taskTag);
          if (state.stopFlag || reachedLimits()) break;
          if (round < maxRounds) {
            const more = await tryScrollMoreZhilian(cards.length);
            if (more && more.length > cards.length) { cards = more; continue; }
          }
          break;
        }

        if (state.stopFlag) { state.endReason = 'stop'; break; }
        if (reachedLimits()) { state.endReason = 'limit'; break; }

        run.taskIndex += 1;
        const nextTask = run.tasks[run.taskIndex];
        if (nextTask) {
          navigateForTask(run, searchUrl(nextTask.keyword, nextTask.city), `进入下一组搜索 [${run.taskIndex + 1}/${run.tasks.length}]「${nextTask.keyword} · ${nextTask.city || '全国'}」`);
          return;
        }
        state.endReason = 'done'; break;
      }
    } catch (err) {
      log('err', `运行异常：${err && err.message ? err.message : err}`, true);
      state.endReason = 'error';
    } finally {
      highlightCard(null);
      state.running = false;
      if (!state.navigating && state.endReason !== 'paging') {
        clearRunState();
        const lbl = state.endReason === 'done' ? '已完成' : state.endReason === 'limit' ? '已达上限' : state.endReason === 'verify' ? '需人工验证' : state.endReason === 'stop' ? '已停止' : '已结束';
        setStatus(lbl, state.endReason === 'verify' || state.endReason === 'error' ? 'error' : 'idle', `${lbl}：扫描 ${state.stats.scanned}｜命中 ${state.stats.matched}｜投递 ${state.stats.resumed}｜招呼 ${state.stats.greeted}`, state.endReason === 'done' ? 100 : state.progressPct);
        log('ok', `本轮${lbl}｜扫描 ${state.stats.scanned}｜命中 ${state.stats.matched}｜投递 ${state.stats.resumed}｜招呼 ${state.stats.greeted}｜试运行 ${state.stats.dry}｜跳过 ${state.stats.skipped}｜失败 ${state.stats.failed}`, true);
      }
    }
  }

  async function processBatch(cards, dir, filter, processedSet, taskTag) {
    for (let i = 0; i < cards.length; i += 1) {
      if (state.stopFlag || reachedLimits()) break;
      while (state.paused && !state.stopFlag) await sleep(400);
      if (state.stopFlag) break;

      const card = cards[i];
      const job = parseCard(card);
      if (!job) continue;
      const fp = fingerprint(job);
      if (processedSet.has(fp)) continue;
      processedSet.add(fp);

      state.stats.scanned += 1;
      const pct = Math.round(((i + 1) / cards.length) * 100);
      setStatus('运行中', 'running', `${taskTag} (${i + 1}/${cards.length}) 评估：${job.title} @ ${job.company}`, pct);
      refreshStats();

      if (filter.skipApplied && seen[fp]) { state.stats.skipped += 1; refreshStats(); await sleep(rand(120, 260)); continue; }
      if (companyCooling(job.company, filter)) { state.stats.skipped += 1; log('dim', `跳过（同司冷却）${job.title} @ ${job.company}`); refreshStats(); await sleep(rand(180, 360)); continue; }

      highlightCard(card);
      await sleep(rand(320, 760));
      if (state.stopFlag) break;

      const skip = prefilter(job, filter);
      if (skip) { state.stats.skipped += 1; log('dim', `初筛淘汰（${skip}）${job.title} @ ${job.company}`); refreshStats(); continue; }

      const detail = await loadSplitDetail(job, filter);
      const readMin = Math.max(0, Number(cfg.behavior.readMin != null ? cfg.behavior.readMin : 2));
      const readMax = Math.max(readMin, Number(cfg.behavior.readMax != null ? cfg.behavior.readMax : 5));
      if (readMax > 0) {
        const rSec = rand(readMin, readMax);
        if (rSec > 0) {
          setStatus('运行中', 'running', `${taskTag} (${i + 1}/${cards.length}) 拟人阅读 JD ${rSec}s：${job.title}`, pct);
          if (!(await interruptibleWait(rSec))) break;
        }
      }

      if (filter.activeOnly) {
        const words = splitWords(filter.activeKeywords);
        if (words.length && !words.some((w) => (job.hrActive || '').includes(w))) {
          state.stats.skipped += 1; log('dim', `活跃淘汰（HR状态:${job.hrActive || '未知'}）${job.title}`); refreshStats(); continue;
        }
      }

      const minCap = filter.companyMinCapitalWan; const minYrs = filter.companyMinYears;
      if (minCap > 0 || minYrs > 0) {
        const missing = (minCap > 0 && detail.capitalWan == null) || (minYrs > 0 && detail.ageYears == null);
        if (missing && !filter.allowMissingCompanyInfo) { state.stats.skipped += 1; log('dim', `工商淘汰（信息缺失）${job.company}`); refreshStats(); continue; }
        if (minCap > 0 && detail.capitalWan != null && detail.capitalWan < minCap) { state.stats.skipped += 1; log('dim', `工商淘汰（资本 ${detail.capitalWan}万 < ${minCap}万）${job.company}`); refreshStats(); continue; }
        if (minYrs > 0 && detail.ageYears != null && detail.ageYears < minYrs) { state.stats.skipped += 1; log('dim', `工商淘汰（年限 ${detail.ageYears}年 < ${minYrs}年）${job.company}`); refreshStats(); continue; }
      }

      const score = scoreJob(job, detail.jd, filter);
      if (!score.pass) { state.stats.skipped += 1; log('dim', `JD 淘汰（${score.reason}）${job.title} @ ${job.company}`); refreshStats(); continue; }

      state.stats.matched += 1; refreshStats();
      const greetingText = renderGreeting(filter.greeting, job, score.matched);
      const baseRec = {
        time: new Date().toLocaleString('zh-CN'), platform: PLATFORM,
        title: job.title, company: job.company, city: job.city, salary: job.salary,
        score: score.score, matched: score.matched.join('/'), direction: dir.name,
        greeting: greetingText, resume: filter.resumeName || '', url: job.url,
      };

      if (cfg.delivery.dryRun) {
        state.stats.dry += 1;
        addRecord(Object.assign(baseRec, { status: '试运行命中' }));
        log('ok', `[试运行命中 ${score.score}分] ${job.title} @ ${job.company}｜${job.salary}｜命中词: ${score.matched.join('、') || '无'}`);
        refreshStats();
        await sleep(rand(350, 750));
        continue;
      }

      const res = await deliverZhilian(job, greetingText, filter);
      if (res.already) { state.stats.skipped += 1; markSeen(job); log('dim', `跳过（${res.reason}）${job.title}`); refreshStats(); await sleep(rand(1000, 2000)); continue; }
      if (!res.ok) { state.stats.failed += 1; addRecord(Object.assign(baseRec, { status: `失败：${res.reason}` })); log('err', `执行失败：${job.title}｜${res.reason}`); refreshStats(); await sleep(rand(1600, 3000)); continue; }

      if (res.applied) state.stats.resumed += 1;
      if (res.greeted) state.stats.greeted += 1;
      bumpDaily(); markSeen(job);
      addRecord(Object.assign(baseRec, { resume: res.used || filter.resumeName, status: res.reason }));
      log('ok', `已处理 [${score.score}分]：${job.title} @ ${job.company}｜${res.reason}`);
      refreshStats();

      const dSec = rand(Number(cfg.behavior.minDelay || 4), Math.max(Number(cfg.behavior.minDelay || 4), Number(cfg.behavior.maxDelay || 10)));
      if (!(await interruptibleWait(dSec))) break;
      const restEvery = Number(cfg.behavior.restEvery || 0);
      if (restEvery > 0 && state.stats.resumed > 0 && state.stats.resumed % restEvery === 0) {
        const rest = rand(Number(cfg.behavior.restMin || 30), Math.max(Number(cfg.behavior.restMin || 30), Number(cfg.behavior.restMax || 75)));
        setStatus('防风控休息', 'paused', `已处理 ${state.stats.resumed} 岗，长休 ${rest} 秒...`, pct);
        if (!(await interruptibleWait(rest))) break;
      }
    }
  }

  async function boot() {
    // 若本标签页是主列表拉起用于发送智联 IM 招呼的后台标签，执行完即自动关闭，不挂载重复面板
    if (await handleBackgroundImWorkerIfNeeded()) return;
    if (location.hostname.includes('i.zhaopin.com')) return;

    logEntries = normalizeLogEntries(store.get(K_LOG, []));
    buildPanel();
    loadStats();
    refreshStats();
    log('dim', `--- 页面就绪 ${location.pathname}${location.search.slice(0, 60)} ---`);
    log('ok', `JobHunter 智联招聘油猴版 v${VERSION} 已加载`);

    window.__JHZL__ = {
      version: VERSION,
      get cfg() { return cfg; },
      get state() { return state; },
      get records() { return records; },
      get logs() { return logEntries; },
      findCards, parseCard, scoreJob, buildTasks, mergedFilter, diagnosePage, loadRunState, pickResumeItem,
    };

    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('显示 / 重置智联 JobHunter 面板', () => {
        const host = document.getElementById('jhzl-host');
        if (host) host.style.display = '';
        else buildPanel();
        uiState.collapsed = false;
        clampPanelPosition(Math.max(16, window.innerWidth - 464), 68);
        saveUiState();
        if (ui.body) ui.body.classList.remove('collapsed');
      });
    }

    const pendingRun = loadRunState();
    if (pendingRun && isJobsListPage()) {
      const t = pendingRun.tasks[pendingRun.taskIndex];
      const lbl = t ? `「${t.keyword || '当前页'} · ${t.city || '全国'}」` : '后续任务';
      setStatus('跨页续跑', 'running', `检测到未完成任务，1.2 秒后自动续跑 ${lbl}...`, 5);
      log('ok', `检测到跨页续跑游标（任务 ${pendingRun.taskIndex + 1}/${pendingRun.tasks.length}：${lbl}），自动继续执行...`, true);
      setTimeout(() => { if (!state.running && !state.stopFlag && loadRunState()) runLoop(); }, 1200);
    }

    window.addEventListener('beforeunload', () => { flushLogsNow(); saveStats(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
