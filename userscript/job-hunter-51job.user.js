// ==UserScript==
// @name         JobHunter · 前程无忧(51job)全功能版
// @namespace    https://github.com/GuiDI-666/job-hunter
// @version      2.3.0
// @description  在真实浏览器内完成前程无忧求职方向独立配置、SPA原地翻页、卡片结构化解析、JD 与工商筛选、附件简历精准选择投递、拟人节律与配置互通
// @author       GuiDi (https://github.com/GuiDI-666)
// @license      MIT
// @homepageURL  https://github.com/GuiDI-666/job-hunter
// @supportURL   https://github.com/GuiDI-666/job-hunter/issues
// @updateURL    https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter-51job.user.js
// @downloadURL  https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter-51job.user.js
// @match        https://we.51job.com/*
// @match        https://jobs.51job.com/*
// @match        https://i.51job.com/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  if (window.__JH_51JOB_LOADED__) return;
  window.__JH_51JOB_LOADED__ = true;

  // ============================================================
  // 常量与 51job 真实选择器
  // ============================================================

  const VERSION = '2.3.0';
  const PLATFORM = 'job51';
  const K_CFG = 'jh51_cfg';
  const K_SEEN = 'jh51_seen';
  const K_DAILY = 'jh51_daily';
  const K_RECORDS = 'jh51_records';
  const K_LOG = 'jh51_log';
  const K_RUN = 'jh51_run_state';
  const K_UI = 'jh51_ui_state';
  const S_RUN = 'jh51_run';
  const S_STATS = 'jh51_stats';

  const SEL = {
    cards: ['.joblist-item', '.j_joblist .e'],
    title: ['.joblist-item-jobname .jname', '.jname'],
    salary: ['.sal'],
    company: ['.joblist-item-right .cname', '.cname'],
    companyLink: ['.joblist-item-right a.comp', 'a[href*="jobs.51job.com/all/co"]'],
    companyMeta: ['.joblist-item-right .bc .dc'],
    city: ['.area .shrink-0', '.area'],
    tags: ['.tags .tag', '.tip.shrink-0'],
    cardApplyBtn: [
      'button.btn.apply',
      '.br button.apply',
      'button[trace-name*="申请职位"]',
      '[class*="apply-btn"]',
      '[class*="btn-apply"]',
    ],
    resumeModalItems: [
      '.el-dialog .resume-list li',
      '.el-dialog .resume_item',
      '.el-dialog .el-radio',
      '.el-dialog [class*="resume"] li',
      '.el-dialog [class*="resume-item"]',
      '.el-dialog [class*="resume_item"]',
      '.resume-list li',
      '.resume_item',
      '[class*="resume-select"] [class*="item"]',
      '[class*="resume-list"] [class*="item"]',
      '[class*="dialog"] .el-radio',
      '[class*="modal"] .el-radio',
    ],
    resumeModalConfirm: [
      '.el-dialog button.el-button--primary',
      '.el-message-box button.el-button--primary',
      '.el-dialog button:not(.el-dialog__headerbtn)',
      '.dialog-footer button',
      '[class*="dialog"] button[class*="primary"]',
      '[class*="modal"] button[class*="primary"]',
    ],
    detailJd: ['.bmsg.job_msg', '.job-detail', '[class*="job_msg"]'],
    nextPage: [
      '.el-pagination button.btn-next',
      'button.btn-next',
      '.el-pagination .btn-next',
      '[class*="pagination"] [class*="next"]',
      'li.next a',
      'a[title*="下一页"]',
      'button[aria-label*="下一页"]',
    ],
    activePage: [
      '.el-pagination .el-pager li.active',
      '.el-pagination .el-pager li.is-active',
      '.el-pager li.active',
      '[class*="pagination"] .active',
      '[class*="pagination"] [aria-current="page"]',
      '.p_in li.on',
    ],
    pagerContainer: [
      '.el-pagination',
      '.el-pager',
      '[class*="pagination"]',
      '.p_in',
    ],
    verify: [
      '.nc_wrapper',
      '#nc_1_n1z',
      '.waf-nc-h5-wrapper',
      '#baxia-dialog-content',
      'iframe[src*="punish"]',
      'iframe[src*="captcha"]',
      '.login-box',
    ],
  };

  const CITY_CODES = {
    全国: '000000', 北京: '010000', 上海: '020000', 广州: '030200', 深圳: '040000',
    杭州: '080200', 成都: '090200', 重庆: '060000', 南京: '070200', 武汉: '180200',
    西安: '200200', 苏州: '070300', 天津: '050000', 长沙: '190200', 郑州: '170200',
    厦门: '110300', 青岛: '120300', 合肥: '150200', 宁波: '080300', 无锡: '070400',
    佛山: '030600', 东莞: '030800', 济南: '120200', 福州: '110200', 大连: '230300',
    沈阳: '230200',
  };

  const QUICK_CITIES = ['成都', '上海', '北京', '深圳', '杭州', '广州', '重庆', '南京', '武汉', '西安', '苏州', '全国'];
  const EXP_OPTIONS = ['经验不限', '在校/应届', '1年以内', '1-3年', '3-5年', '5-10年', '10年以上'];
  const EDU_OPTIONS = ['学历不限', '高中及以下', '中专/中技', '大专', '本科', '硕士', '博士'];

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
      activeKeywords: '简历处理快, 在线, 刚刚活跃, 今日活跃',
      skipApplied: true,
      sameCompanyDays: 7,
      titleInclude: '',
      titleExclude: '外包, 驻场, 实习, 培训',
      jdKeywords: '',
      jdExclude: '外派, 驻场, 劳务派遣',
      minScore: 60,
      autoGreet: false,
      greeting: '您好，看到贵司在招聘{job_title}岗位，我的业务经验较为契合，希望能进一步沟通。',
      autoSendResume: true,
      resumeName: '',
    };
  }

  const DEFAULT_CFG = {
    schemaVersion: 2,
    filters: {
      companyExclude: '',
      companyMinCapitalWan: 0,
      companyMinYears: 0,
      allowMissingCompanyInfo: true,
      visitCompanyDetailIfMissing: false,
      listOnlyFastMode: false, // 勾选后仅按列表卡片筛选直投，不请求详情页，最大程度避免触发滑块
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
      maxPerDay: 40,
      maxPagesPerKeyword: 5,
      minDelay: 4,
      maxDelay: 10,
      readMin: 2,
      readMax: 5,
      restEvery: 10,
      restMin: 40,
      restMax: 90,
    },
  };

  // ============================================================
  // 存储与配置工具（与 BOSS / 智联脚本配置格式 100% 互通）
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
    return String(raw || '')
      .split(/[,，、;；|｜\n\r\t]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function uniqueJoin(lists) {
    const out = [];
    const set = new Set();
    lists.forEach((raw) => {
      splitWords(raw).forEach((w) => {
        const k = w.toLowerCase();
        if (!set.has(k)) { set.add(k); out.push(w); }
      });
    });
    return out.join(', ');
  }

  function deepMerge(base, patch) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(patch || {}).forEach((key) => {
      const val = patch[key];
      if (
        val && typeof val === 'object' && !Array.isArray(val) &&
        base && typeof base[key] === 'object' && !Array.isArray(base[key])
      ) {
        out[key] = deepMerge(base[key], val);
      } else if (val !== undefined) {
        out[key] = val;
      }
    });
    return out;
  }

  function normalizeConfig(rawCfg) {
    const merged = deepMerge(JSON.parse(JSON.stringify(DEFAULT_CFG)), rawCfg || {});
    if (!Array.isArray(merged.directions) || !merged.directions.length) {
      merged.directions = [makeDefaultDirection('默认求职方向')];
    }
    merged.directions = merged.directions.map((d, i) =>
      Object.assign(makeDefaultDirection(d && d.name ? d.name : `方向${i + 1}`), d || {})
    );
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
    running: false,
    paused: false,
    stopFlag: false,
    navigating: false,
    endReason: '',
    statusText: '空闲待命',
    statusTone: 'idle',
    progressText: '就绪：点击「开始运行」自动搜索、筛选并投递前程无忧岗位',
    progressPct: 0,
    stats: { scanned: 0, matched: 0, greeted: 0, resumed: 0, skipped: 0, failed: 0, dry: 0 },
  };

  // ============================================================
  // 通用与业务解析工具
  // ============================================================

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function nowTime() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function textOf(root, sels) {
    if (!root) return '';
    for (const sel of sels) {
      let el = null;
      try { el = root.querySelector(sel); } catch (err) { el = null; }
      if (el) {
        const txt = (el.innerText || el.textContent || '').trim();
        if (txt) return txt.replace(/\s+/g, ' ');
      }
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
        Array.from(list).forEach((el) => {
          const t = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ');
          if (t && !out.includes(t)) out.push(t);
        });
      }
    }
    return out;
  }

  function attrOf(root, sels, attr) {
    if (!root) return '';
    for (const sel of sels) {
      let el = null;
      try { el = root.querySelector(sel); } catch (err) { el = null; }
      if (el) {
        const val = el.getAttribute(attr);
        if (val) return val.trim();
      }
    }
    return '';
  }

  function visible(el) {
    if (!el) return false;
    try {
      const st = window.getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 2 && rect.height > 2;
    } catch (err) {
      return false;
    }
  }

  function findVisible(root, sels) {
    if (!root) return null;
    for (const sel of sels) {
      let list = [];
      try { list = root.querySelectorAll(sel); } catch (err) { list = []; }
      for (const el of list) {
        if (visible(el)) return el;
      }
    }
    return null;
  }

  function findByText(root, texts, selector) {
    if (!root) return null;
    const nodes = root.querySelectorAll(selector || 'button, a, span, div, li');
    for (const node of nodes) {
      if (node.children && node.children.length > 3) continue;
      const txt = (node.innerText || '').trim().replace(/\s+/g, '');
      if (!txt || txt.length > 24) continue;
      if (texts.some((t) => txt === t || txt.includes(t)) && visible(node)) return node;
    }
    return null;
  }

  function waitFor(fn, timeoutMs, interval) {
    const step = interval || 280;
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
    m = raw.match(/(\d+(?:\.\d+)?)[kK千]以上/);
    if (m) return { min: parseFloat(m[1]), max: 999, negotiable: false };
    m = raw.match(/(\d+)-(\d+)元\/天/);
    if (m) return { min: Math.round((parseFloat(m[1]) * 22) / 1000), max: Math.round((parseFloat(m[2]) * 22) / 1000), negotiable: false };
    m = raw.match(/(\d+)-(\d+)元/);
    if (m) return { min: Math.round((parseFloat(m[1]) / 1000) * 10) / 10, max: Math.round((parseFloat(m[2]) / 1000) * 10) / 10, negotiable: false };
    return { min: 0, max: 0, negotiable: true };
  }

  function parseCapitalWan(text) {
    const src = String(text || '');
    if (!src) return null;
    const m = src.match(/(\d[\d,]*(?:\.\d+)?)\s*(亿|万)?\s*(?:元)?\s*(人民币|美元|美金|USD|港元|港币|HKD|欧元|EUR)?/i);
    if (!m) return null;
    const num = parseFloat(String(m[1]).replace(/,/g, ''));
    if (!isFinite(num)) return null;
    const unit = m[2] || '';
    const currency = (m[3] || '').toLowerCase();
    const rate = { 美元: 7.2, 美金: 7.2, usd: 7.2, 港元: 0.92, 港币: 0.92, hkd: 0.92, 欧元: 7.8, eur: 7.8 }[currency] || 1;
    let wan;
    if (unit === '亿') wan = num * 10000;
    else if (unit === '万') wan = num;
    else wan = src.includes('元') || num >= 100000 ? num / 10000 : num;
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
      else {
        m = src.match(/((?:19|20)\d{2})/);
        if (!m) return null;
        y = parseInt(m[1], 10);
      }
    }
    const start = new Date(y, Math.min(11, Math.max(0, mo - 1)), Math.min(27, Math.max(1, d)));
    const days = (Date.now() - start.getTime()) / 86400000;
    if (!isFinite(days) || days < 0) return null;
    return Math.round((days / 365.25) * 10) / 10;
  }

  function matchExpOption(jobExp, wantList) {
    if (!wantList.length || !jobExp) return true;
    const raw = jobExp.replace(/\s+/g, '');
    return wantList.some((opt) => {
      if (raw.includes(opt) || opt.includes(raw)) return true;
      if (opt === '经验不限' && /不限|无需经验|无经验/.test(raw)) return true;
      if (opt === '在校/应届' && /在校|应届|实习/.test(raw)) return true;
      // 兼容 51job「3年及以上」「2年经验」「5年及以上」
      const m = raw.match(/^(\d+)年/);
      if (m) {
        const yr = parseInt(m[1], 10);
        if (opt === '1年以内' && yr <= 1) return true;
        if (opt === '1-3年' && yr >= 1 && yr <= 3) return true;
        if (opt === '3-5年' && yr >= 3 && yr <= 5) return true;
        if (opt === '5-10年' && yr >= 5 && yr <= 10) return true;
        if (opt === '10年以上' && yr >= 10) return true;
      }
      return false;
    });
  }

  function matchEduOption(jobEdu, wantList) {
    if (!wantList.length || !jobEdu) return true;
    const raw = jobEdu.replace(/\s+/g, '');
    return wantList.some((opt) => {
      if (raw.includes(opt) || opt.includes(raw)) return true;
      if (opt === '学历不限' && /不限/.test(raw)) return true;
      if (opt === '高中及以下' && /高中|初中|以下/.test(raw)) return true;
      if (opt === '中专/中技' && /中专|中技|职高/.test(raw)) return true;
      if (opt === '大专' && /大专|专科/.test(raw)) return true;
      return false;
    });
  }

  function fingerprint(job) {
    const idPart = job.jobId ? `51:${job.jobId}` : `${job.company || ''}::${job.title || ''}`;
    return idPart.replace(/\s+/g, '').toLowerCase();
  }

  function isVerifyPage() {
    if (/login\.51job\.com|punish|captcha|waf/i.test(location.href)) return true;
    if (/滑动验证|访问验证|安全验证/.test(document.title || '')) return true;
    for (const sel of SEL.verify) {
      if (findVisible(document, [sel])) return true;
    }
    const body = document.body ? (document.body.innerText || '').slice(0, 1200) : '';
    return /请按住滑块|拖动到最右边|访问验证|请完成安全验证/.test(body);
  }

  function isSearchPage() {
    return /\/pc\/search/i.test(location.pathname);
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
      activeKeywords: String(d.activeKeywords || '简历处理快, 在线, 刚刚活跃, 今日活跃'),
      skipApplied: d.skipApplied !== false,
      sameCompanyDays: Number(d.sameCompanyDays) || 0,
      titleInclude: String(d.titleInclude || '').trim(),
      titleExclude: String(d.titleExclude || '').trim(),
      jdKeywords: String(d.jdKeywords || '').trim(),
      jdExclude: String(d.jdExclude || '').trim(),
      minScore: Number(d.minScore) || 0,
      resumeName: String(d.resumeName || '').trim() || cfg.delivery.defaultResumeName,
      autoSendResume: d.autoSendResume !== false,
      companyExclude: String(shared.companyExclude || '').trim(),
      companyMinCapitalWan: Number(shared.companyMinCapitalWan) || 0,
      companyMinYears: Number(shared.companyMinYears) || 0,
      allowMissingCompanyInfo: shared.allowMissingCompanyInfo !== false,
      visitCompanyDetailIfMissing: Boolean(shared.visitCompanyDetailIfMissing),
      listOnlyFastMode: Boolean(shared.listOnlyFastMode),
    };
  }

  function expandSearchQueries(rawKeywords, splitSearch) {
    const words = splitWords(rawKeywords);
    if (!words.length) return [''];
    return splitSearch ? words : [words.join(' ')];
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
      const queries = expandSearchQueries(f.searchKeywords, f.splitSearch);
      const cities = splitWords(f.cities);
      const cityList = cities.length ? cities : [''];
      queries.forEach((keyword) => {
        cityList.forEach((city) => {
          tasks.push({ dirIndex, dirName: dir.name || `方向${dirIndex + 1}`, keyword, city });
        });
      });
    });
    return tasks;
  }

  // ============================================================
  // 持久化日志系统
  // ============================================================

  let logEntries = [];
  let logFlushTimer = null;

  function normalizeLogEntries(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.slice(-250).map((item) => (item && typeof item === 'object' && 'msg' in item ? item : { ts: '', level: 'dim', msg: String(item || '') }));
  }

  function flushLogsNow() {
    if (logFlushTimer) { clearTimeout(logFlushTimer); logFlushTimer = null; }
    store.set(K_LOG, logEntries.slice(-250));
  }

  function scheduleLogFlush() {
    if (logFlushTimer) clearTimeout(logFlushTimer);
    logFlushTimer = setTimeout(flushLogsNow, 300);
  }

  function matchesLogFilter(entry, filter) {
    if (filter === 'all') return true;
    if (filter === 'ok') return entry.level === 'ok';
    if (filter === 'skip') return entry.level === 'dim';
    if (filter === 'issue') return entry.level === 'warn' || entry.level === 'err';
    return true;
  }

  function formatLogLine(entry) {
    return `${entry.ts ? `[${entry.ts}] ` : ''}${entry.msg}`;
  }

  function renderLogDom() {
    if (!ui.log) return;
    const filter = uiState.logFilter || 'all';
    const frag = document.createDocumentFragment();
    const visibleItems = logEntries.filter((e) => matchesLogFilter(e, filter)).slice(-200);
    if (!visibleItems.length) {
      const empty = document.createElement('div');
      empty.className = 'log-line dim';
      empty.textContent = '暂无符合条件的日志记录。';
      frag.appendChild(empty);
    } else {
      visibleItems.forEach((entry) => {
        const div = document.createElement('div');
        div.className = `log-line ${entry.level || 'info'}`;
        div.textContent = formatLogLine(entry);
        frag.appendChild(div);
      });
    }
    ui.log.textContent = '';
    ui.log.appendChild(frag);
    ui.log.scrollTop = ui.log.scrollHeight;
    if (ui.miniLog && logEntries.length) {
      const last = logEntries[logEntries.length - 1];
      ui.miniLog.className = `mini-log ${last.level || 'info'}`;
      ui.miniLog.textContent = formatLogLine(last);
    }
  }

  function log(level, message, immediate) {
    const entry = { ts: nowTime(), level: level || 'info', msg: String(message || '') };
    logEntries.push(entry);
    if (logEntries.length > 260) logEntries = logEntries.slice(-260);
    if (immediate) flushLogsNow();
    else scheduleLogFlush();

    if (ui.miniLog) {
      ui.miniLog.className = `mini-log ${entry.level}`;
      ui.miniLog.textContent = formatLogLine(entry);
    }
    if (!ui.log) return;
    if (matchesLogFilter(entry, uiState.logFilter || 'all')) {
      const div = document.createElement('div');
      div.className = `log-line ${entry.level}`;
      div.textContent = formatLogLine(entry);
      ui.log.appendChild(div);
      while (ui.log.childNodes.length > 220) ui.log.removeChild(ui.log.firstChild);
      ui.log.scrollTop = ui.log.scrollHeight;
    }
  }

  // ============================================================
  // 悬浮面板 UI（51job 暖橙主题，与 BOSS / 智联脚本完全统一交互）
  // ============================================================

  const ui = { host: null, root: null, panel: null, body: null, log: null, miniLog: null };
  let autoSaveTimer = null;

  const PANEL_HTML = `
<style>
  :host {
    all: initial;
    color-scheme: light;
    --jh-brand: #ea580c;
    --jh-brand-dark: #c2410c;
    --jh-brand-soft: #fff7ed;
    --jh-bg: #ffffff;
    --jh-surface: #f8fafc;
    --jh-border: #e2e8f0;
    --jh-text: #0f172a;
    --jh-muted: #475569;
    --jh-ok: #15803d;
    --jh-err: #b91c1c;
    --scrollbar-thumb: #94a3b8;
    --scrollbar-track: #f1f5f9;
  }
  * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Microsoft YaHei UI", "PingFang SC", sans-serif; }
  .panel {
    width: 448px; max-width: calc(100vw - 24px); max-height: 88vh;
    display: flex; flex-direction: column; background: var(--jh-bg); color: var(--jh-text);
    border-radius: 14px; box-shadow: 0 18px 44px rgba(15, 23, 42, 0.24), 0 0 0 1px rgba(15, 23, 42, 0.08);
    font-size: 12px; overflow: hidden;
  }
  .head {
    display: flex; align-items: center; gap: 8px; padding: 10px 12px;
    background: linear-gradient(135deg, #c2410c, #f97316); color: #fff;
  }
  .drag-handle {
    display: flex; align-items: center; gap: 7px; flex: 1; min-width: 0;
    border: 0; background: transparent; color: #fff; padding: 0; text-align: left;
    cursor: grab; touch-action: none; -webkit-user-select: none; user-select: none;
  }
  .drag-handle.dragging { cursor: grabbing; }
  .drag-handle:focus-visible { outline: 2px solid #fff; outline-offset: 2px; border-radius: 4px; }
  .title { font-weight: 700; font-size: 13px; white-space: nowrap; }
  .ver { font-size: 10px; padding: 1px 6px; border-radius: 999px; background: rgba(255,255,255,.22); font-weight: 600; }
  .status-pill { font-size: 11px; padding: 2px 8px; border-radius: 999px; font-weight: 600; white-space: nowrap; background: rgba(255,255,255,.22); color: #fff; }
  .status-pill[data-tone="running"] { background: #dcfce7; color: #14532d; }
  .status-pill[data-tone="paused"] { background: #fef3c7; color: #78350f; }
  .status-pill[data-tone="error"] { background: #fee2e2; color: #7f1d1d; }
  .head-btn { border: 0; background: rgba(255,255,255,.2); color: #fff; cursor: pointer; border-radius: 6px; padding: 4px 8px; font-size: 11px; font-weight: 600; }
  .head-btn:hover { background: rgba(255,255,255,.32); }

  .control-strip { padding: 8px 12px; background: var(--jh-surface); border-bottom: 1px solid var(--jh-border); display: flex; flex-direction: column; gap: 7px; }
  .mode-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 9px; border-radius: 8px; border: 1px solid #fde68a; background: #fffbeb; color: #92400e; font-size: 11px; font-weight: 600; }
  .mode-bar.live { border-color: #bbf7d0; background: #f0fdf4; color: #166534; }
  .mode-toggle { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; accent-color: var(--jh-brand); }
  .saved-badge { font-size: 10px; color: var(--jh-muted); font-weight: 500; }

  .progress-box { display: flex; flex-direction: column; gap: 4px; padding: 6px 9px; border-radius: 8px; background: #fff; border: 1px solid var(--jh-border); }
  .progress-text { font-size: 11px; color: var(--jh-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .progress-track { height: 4px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .progress-fill { height: 100%; width: 0%; background: var(--jh-brand); transition: width .25s ease; }

  .btns { display: flex; gap: 6px; }
  button.act { flex: 1; border: 0; border-radius: 8px; padding: 7px 10px; cursor: pointer; font-weight: 600; font-size: 12px; color: #fff; background: var(--jh-brand); }
  button.act:hover { background: var(--jh-brand-dark); }
  button.act:disabled { opacity: .45; cursor: not-allowed; }
  button.act.ghost { background: #e2e8f0; color: #1e293b; }
  button.act.ghost:hover { background: #cbd5e1; }
  button.act.warn { background: #dc2626; }
  button.act.amber { background: #d97706; }
  button.act.sm { padding: 4px 8px; font-size: 11px; flex: 0 0 auto; }

  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
  .stat-card { background: #fff; border: 1px solid var(--jh-border); border-radius: 7px; padding: 4px 6px; display: flex; align-items: baseline; justify-content: space-between; font-size: 11px; color: var(--jh-muted); }
  .stat-card b { color: var(--jh-brand); font-size: 13px; }
  .stat-card.ok b { color: var(--jh-ok); }
  .stat-card.err b { color: var(--jh-err); }

  .tabs { display: flex; background: #f1f5f9; border-bottom: 1px solid var(--jh-border); }
  .tabs button { flex: 1; border: 0; background: transparent; padding: 8px 2px; cursor: pointer; color: var(--jh-muted); font-size: 12px; font-weight: 600; border-bottom: 2px solid transparent; }
  .tabs button.active { color: var(--jh-brand); border-bottom-color: var(--jh-brand); background: #fff; }

  .body { display: flex; flex-direction: column; min-height: 0; flex: 1; }
  .body.collapsed { display: none; }
  .tab-scroll { padding: 10px 12px; overflow-y: auto; flex: 1; min-height: 180px; scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track); }
  @supports not (scrollbar-color: auto) {
    .tab-scroll::-webkit-scrollbar, .log::-webkit-scrollbar, .scroll::-webkit-scrollbar { width: 8px; height: 8px; }
    .tab-scroll::-webkit-scrollbar-thumb, .log::-webkit-scrollbar-thumb, .scroll::-webkit-scrollbar-thumb { background: var(--scrollbar-thumb); border-radius: 4px; }
    .tab-scroll::-webkit-scrollbar-track, .log::-webkit-scrollbar-track, .scroll::-webkit-scrollbar-track { background: var(--scrollbar-track); }
  }

  .tabpane { display: none; flex-direction: column; gap: 9px; }
  .tabpane.active { display: flex; }

  fieldset { border: 1px solid var(--jh-border); border-radius: 10px; padding: 9px 10px 10px; margin: 0; background: #fff; min-width: 0; }
  legend { padding: 0 6px; font-weight: 700; color: var(--jh-brand); font-size: 11px; }
  .field { display: flex; align-items: center; gap: 6px; margin: 5px 0; min-width: 0; }
  .field.top { align-items: flex-start; }
  .field > .lb { flex: 0 0 74px; color: var(--jh-muted); font-size: 11px; font-weight: 600; padding-top: 2px; }
  input[type=text], input[type=number], textarea, select {
    flex: 1; min-width: 0; border: 1px solid #cbd5e1; border-radius: 7px; padding: 5px 8px;
    font-size: 12px; color: var(--jh-text); background: #fff; accent-color: var(--jh-brand);
  }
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
  .log { height: 280px; overflow-y: auto; background: #0f172a; color: #e2e8f0; border-radius: 9px; padding: 8px 10px; font-family: Consolas, monospace; font-size: 11px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; scrollbar-color: #475569 #1e293b; }
  .log-line.ok { color: #4ade80; } .log-line.warn { color: #fbbf24; } .log-line.err { color: #f87171; } .log-line.dim { color: #94a3b8; } .log-line.info { color: #e2e8f0; }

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
    <button type="button" class="drag-handle" id="jh-drag" aria-label="拖动前程无忧 JobHunter 面板">
      <span class="title">JobHunter · 前程无忧</span>
      <span class="ver">v${VERSION}</span>
    </button>
    <span class="status-pill" id="jh-status-pill" data-tone="idle">空闲待命</span>
    <button type="button" class="head-btn" id="jh-dock">停靠</button>
    <button type="button" class="head-btn" id="jh-collapse">收起</button>
  </div>

  <div class="body" id="jh-body">
    <div class="control-strip">
      <div class="mode-bar" id="jh-mode-bar">
        <label class="mode-toggle"><input type="checkbox" id="g-dry"><span id="jh-mode-label">试运行预览模式（仅筛选记录，不投递）</span></label>
        <span class="saved-badge" id="jh-saved-badge">已自动记忆</span>
      </div>
      <div class="progress-box">
        <div class="progress-text" id="jh-progress-text">就绪：点击「开始运行」自动搜索并筛选前程无忧岗位</div>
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
        <div class="stat-card"><span>试运行</span><b id="st-dry">0</b></div>
        <div class="stat-card"><span>跳过</span><b id="st-skip">0</b></div>
        <div class="stat-card err"><span>失败</span><b id="st-fail">0</b></div>
        <div class="stat-card"><span>今日</span><b id="st-today">0</b></div>
        <div class="stat-card"><span>模式</span><b id="st-mode">详情</b></div>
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
            <label class="inline-chk"><input type="checkbox" id="d-active"> 仅看活跃/处理快</label>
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
          <legend>② 本方向专属投递简历</legend>
          <div class="row2">
            <label class="inline-chk"><input type="checkbox" id="d-auto-resume"> 自动点击投递简历</label>
          </div>
          <div class="field"><span class="lb">简历名关键词</span><input type="text" id="d-resume" placeholder="多份简历弹窗时精准匹配该简历名（如 前端工程师简历）"></div>
        </fieldset>
      </div>

      <div class="tabpane" data-pane="company">
        <fieldset>
          <legend>公司底线、黑名单与抓取模式（共享）</legend>
          <label class="inline-chk" style="margin-bottom:6px;"><input type="checkbox" id="f-list-only"> 仅列表页快速筛选直投（不请求详情页，最大程度避免触发滑块）</label>
          <div class="row2">
            <label>最低注册资本(万)<input type="number" id="f-capital" min="0"></label>
            <label>最低成立年限(年)<input type="number" id="f-years" min="0"></label>
          </div>
          <div class="row2">
            <label class="inline-chk"><input type="checkbox" id="f-allow-missing"> 工商信息缺失放行</label>
            <label class="inline-chk"><input type="checkbox" id="f-visit-company"> 缺失补查公司页</label>
          </div>
          <div class="field top"><span class="lb">公司黑名单</span><textarea id="f-company-exc" placeholder="逗号/顿号或换行分隔"></textarea></div>
        </fieldset>

        <fieldset>
          <legend>拟人节律、限额与跨平台配置互通</legend>
          <div class="row2">
            <label>单次上限<input type="number" id="b-max-run" min="1"></label>
            <label>每日上限<input type="number" id="b-max-day" min="1"></label>
            <label>每词最多页数<input type="number" id="b-max-pages" min="1" max="30"></label>
          </div>
          <div class="row2">
            <label>岗位间隔(秒)<input type="number" id="b-delay-min" min="1"></label>
            <label>~<input type="number" id="b-delay-max" min="1"></label>
          </div>
          <div class="row2">
            <label>阅读停留(秒)<input type="number" id="b-read-min" min="0" max="60"></label>
            <label>~<input type="number" id="b-read-max" min="0" max="60"></label>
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
          <div class="hint" style="margin-top:4px;">支持与 BOSS直聘 / 智联招聘油猴脚本一键互通求职方向与筛选配置。</div>
        </fieldset>
      </div>

      <div class="tabpane" data-pane="records">
        <div class="row2">
          <input type="text" id="r-search" placeholder="筛选岗位 / 公司 / 方向...">
          <select id="r-status" style="flex:0 0 108px">
            <option value="all">全部状态</option>
            <option value="applied">已投递</option>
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
      <span class="mini-log dim" id="jh-mini-log" title="点击查看实时日志">前程无忧 JobHunter 就绪</span>
    </div>
  </div>
</div>`;

  function saveUiState() { store.set(K_UI, uiState); }

  function persist(showSaved) {
    if (autoSaveTimer) { clearTimeout(autoSaveTimer); autoSaveTimer = null; }
    store.set(K_CFG, cfg);
    if (showSaved !== false && ui.root) {
      const b = ui.root.getElementById('jh-saved-badge');
      if (b) b.textContent = `已保存 ${nowTime()}`;
    }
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

  function schedulePersist() {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => persist(true), 250);
  }

  function currentDirObj() {
    if (!cfg.directions.length) cfg.directions.push(makeDefaultDirection('默认求职方向'));
    if (uiState.currentDir >= cfg.directions.length || uiState.currentDir < 0) uiState.currentDir = 0;
    return cfg.directions[uiState.currentDir];
  }

  function updateStatusUI() {
    if (!ui.root) return;
    const pill = ui.root.getElementById('jh-status-pill');
    if (pill) { pill.textContent = state.statusText; pill.setAttribute('data-tone', state.statusTone || 'idle'); }
    const pt = ui.root.getElementById('jh-progress-text');
    if (pt) pt.textContent = state.progressText;
    const pf = ui.root.getElementById('jh-progress-fill');
    if (pf) pf.style.width = `${Math.max(0, Math.min(100, state.progressPct || 0))}%`;

    const bs = ui.root.getElementById('jh-start');
    const bp = ui.root.getElementById('jh-pause');
    const bst = ui.root.getElementById('jh-stop');
    if (bs) { bs.disabled = state.running; bs.textContent = cfg.delivery.dryRun ? '开始试运行' : '开始正式投递'; }
    if (bp) { bp.disabled = !state.running; bp.textContent = state.paused ? '继续' : '暂停'; }
    if (bst) bst.disabled = !state.running;

    const mb = ui.root.getElementById('jh-mode-bar');
    const ml = ui.root.getElementById('jh-mode-label');
    if (mb && ml) {
      const live = !cfg.delivery.dryRun;
      mb.classList.toggle('live', live);
      ml.textContent = live ? '正式投递模式（匹配后将真实点击投递）' : '试运行预览模式（仅筛选记录，不投递）';
    }
    const modeCard = ui.root.getElementById('st-mode');
    if (modeCard) modeCard.textContent = cfg.filters.listOnlyFastMode ? '仅列表' : '含详情';
  }

  function setStatus(text, tone, progressText, pct) {
    state.statusText = text;
    state.statusTone = tone || 'idle';
    if (progressText !== undefined) state.progressText = progressText;
    if (pct !== undefined) state.progressPct = pct;
    updateStatusUI();
  }

  function switchTab(tabName) {
    if (!ui.root) return;
    uiState.activeTab = tabName;
    saveUiState();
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

  function syncChipsFromString(container, rawStr) {
    if (!container) return;
    const set = new Set(splitWords(rawStr));
    container.querySelectorAll('input[type="checkbox"]').forEach((cb) => { cb.checked = set.has(cb.value); });
  }

  function readChipsAsList(container) {
    if (!container) return [];
    return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map((cb) => cb.value);
  }

  function clampPanelPosition(left, top) {
    if (!ui.host || !ui.panel) return;
    const w = ui.panel.offsetWidth || 448;
    const h = ui.panel.offsetHeight || 120;
    const cl = Math.max(8, Math.min(left, Math.max(8, window.innerWidth - w - 8)));
    const ct = Math.max(8, Math.min(top, Math.max(8, window.innerHeight - Math.min(h, 140) - 8)));
    ui.host.style.right = 'auto';
    ui.host.style.left = `${cl}px`;
    ui.host.style.top = `${ct}px`;
    uiState.left = cl;
    uiState.top = ct;
  }

  function setupDragging(handle) {
    let ox = 0; let oy = 0; let moved = false;
    handle.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const rect = ui.host.getBoundingClientRect();
      ox = ev.clientX - rect.left; oy = ev.clientY - rect.top; moved = false;
      try { handle.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    });
    handle.addEventListener('pointermove', (ev) => {
      if (!handle.hasPointerCapture || !handle.hasPointerCapture(ev.pointerId)) return;
      handle.classList.add('dragging'); moved = true;
      clampPanelPosition(ev.clientX - ox, ev.clientY - oy);
    });
    handle.addEventListener('lostpointercapture', () => {
      handle.classList.remove('dragging');
      if (moved) saveUiState();
    });
    window.addEventListener('resize', () => {
      if (uiState.left != null && uiState.top != null) clampPanelPosition(uiState.left, uiState.top);
    });
  }

  function buildPanel() {
    if (document.getElementById('jh51-host')) return;
    const host = document.createElement('div');
    host.id = 'jh51-host';
    host.style.cssText = 'position:fixed;z-index:2147483647;top:68px;right:16px;';
    document.documentElement.appendChild(host);

    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = PANEL_HTML;
    ui.host = host; ui.root = root;
    ui.panel = root.getElementById('jh-panel');
    ui.body = root.getElementById('jh-body');
    ui.log = root.getElementById('jh-log');
    ui.miniLog = root.getElementById('jh-mini-log');

    if (uiState.left != null && uiState.top != null) clampPanelPosition(uiState.left, uiState.top);
    if (uiState.collapsed) { ui.body.classList.add('collapsed'); root.getElementById('jh-collapse').textContent = '展开'; }

    root.getElementById('jh-collapse').addEventListener('click', (ev) => {
      const c = ui.body.classList.toggle('collapsed');
      ev.target.textContent = c ? '展开' : '收起';
      uiState.collapsed = c; saveUiState();
    });
    root.getElementById('jh-dock').addEventListener('click', () => {
      const rect = host.getBoundingClientRect();
      const dockLeft = rect.left > window.innerWidth / 2;
      clampPanelPosition(dockLeft ? 16 : window.innerWidth - (ui.panel.offsetWidth || 448) - 16, Math.max(64, rect.top));
      saveUiState();
    });
    setupDragging(root.getElementById('jh-drag'));
    root.getElementById('jh-tabs').addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-tab]');
      if (btn) switchTab(btn.getAttribute('data-tab'));
    });
    ui.miniLog.addEventListener('click', () => switchTab('logs'));

    buildChips(root.getElementById('d-city-chips'), QUICK_CITIES, () => {
      const dir = currentDirObj();
      const custom = splitWords(dir.cities).filter((c) => !QUICK_CITIES.includes(c));
      dir.cities = uniqueJoin([readChipsAsList(root.getElementById('d-city-chips')).join(','), custom.join(',')]);
      root.getElementById('d-cities').value = dir.cities;
      persist();
    });
    buildChips(root.getElementById('d-exp-chips'), EXP_OPTIONS, () => {
      currentDirObj().experienceLevels = readChipsAsList(root.getElementById('d-exp-chips')).join(', ');
      persist();
    });
    buildChips(root.getElementById('d-edu-chips'), EDU_OPTIONS, () => {
      currentDirObj().educationLevels = readChipsAsList(root.getElementById('d-edu-chips')).join(', ');
      persist();
    });

    bindAll();
    loadGlobalForm();
    renderDirections();
    renderRecords();
    refreshStats();
    switchTab(uiState.activeTab || 'dir');
    updateStatusUI();
    renderLogDom();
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
    'b-read-min': ['behavior', 'readMin', 'number'],
    'b-read-max': ['behavior', 'readMax', 'number'],
    'b-rest-every': ['behavior', 'restEvery', 'number'],
    'b-rest-min': ['behavior', 'restMin', 'number'],
    'b-rest-max': ['behavior', 'restMax', 'number'],
  };
  const GLOBAL_CHECKS = {
    'f-list-only': ['filters', 'listOnlyFastMode'],
    'f-allow-missing': ['filters', 'allowMissingCompanyInfo'],
    'f-visit-company': ['filters', 'visitCompanyDetailIfMissing'],
    'g-dry': ['delivery', 'dryRun'],
    'd-run-all': ['delivery', 'runAllDirections'],
  };

  function bindAll() {
    const r = ui.root;
    Object.entries(GLOBAL_FIELDS).forEach(([id, [g, k, t]]) => {
      const el = r.getElementById(id);
      if (!el) return;
      const sync = (imm) => { cfg[g][k] = t === 'number' ? Number(el.value) || 0 : el.value; if (imm) persist(); else schedulePersist(); };
      el.addEventListener('input', () => sync(false));
      el.addEventListener('change', () => sync(true));
    });
    Object.entries(GLOBAL_CHECKS).forEach(([id, [g, k]]) => {
      const el = r.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => { cfg[g][k] = el.checked; persist(); updateStatusUI(); if (id === 'd-run-all') refreshReadySummary(); });
    });

    const dirText = { 'd-name': 'name', 'd-search': 'searchKeywords', 'd-cities': 'cities', 'd-title-inc': 'titleInclude', 'd-title-exc': 'titleExclude', 'd-jd-kw': 'jdKeywords', 'd-jd-exc': 'jdExclude', 'd-resume': 'resumeName' };
    Object.entries(dirText).forEach(([id, k]) => {
      const el = r.getElementById(id);
      if (!el) return;
      const sync = (imm) => {
        const d = currentDirObj();
        d[k] = el.value;
        if (k === 'cities') syncChipsFromString(r.getElementById('d-city-chips'), d.cities);
        if (imm) { persist(); if (k === 'name' || k === 'searchKeywords') renderDirections(); if (k === 'cities') refreshReadySummary(); } else { schedulePersist(); if (k === 'name' || k === 'searchKeywords' || k === 'cities') refreshReadySummary(); }
      };
      el.addEventListener('input', () => sync(false));
      el.addEventListener('change', () => sync(true));
    });

    const dirNum = { 'd-sal-min': 'salaryMin', 'd-sal-max': 'salaryMax', 'd-min-score': 'minScore', 'd-cooldown': 'sameCompanyDays' };
    Object.entries(dirNum).forEach(([id, k]) => {
      const el = r.getElementById(id);
      if (!el) return;
      const sync = (imm) => { currentDirObj()[k] = Number(el.value) || 0; if (imm) persist(); else schedulePersist(); };
      el.addEventListener('input', () => sync(false));
      el.addEventListener('change', () => sync(true));
    });

    const dirChk = { 'd-enabled': 'enabled', 'd-split-search': 'splitSearch', 'd-negotiable': 'allowNegotiable', 'd-active': 'activeOnly', 'd-skip-applied': 'skipApplied', 'd-auto-resume': 'autoSendResume' };
    Object.entries(dirChk).forEach(([id, k]) => {
      const el = r.getElementById(id);
      if (!el) return;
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
    r.getElementById('jh-pause').addEventListener('click', () => {
      if (!state.running) return;
      state.paused = !state.paused;
      setStatus(state.paused ? '已暂停' : '运行中', state.paused ? 'paused' : 'running');
      log('warn', state.paused ? '已暂停，再次点击继续' : '已继续执行');
    });
    r.getElementById('jh-stop').addEventListener('click', () => {
      state.stopFlag = true; state.paused = false; state.navigating = false; clearRunState();
      setStatus('正在停止', 'paused', '已收到停止指令...');
      log('warn', '已手动停止任务并清除续跑游标。', true);
    });
    r.getElementById('jh-diag').addEventListener('click', () => {
      switchTab('logs');
      log('info', `页面自检：${diagnosePage()}`);
      const cards = findCards();
      if (cards.length) {
        const j = parseCard(cards[0]);
        log('ok', `首卡解析：${j ? `${j.title} @ ${j.company}｜${j.salary}｜${j.city}｜经验:${j.exp || '-'}｜学历:${j.edu || '-'}` : '失败'}`);
      } else {
        log('warn', '当前页面未识别到 51job 岗位卡片，请确认停在 we.51job.com/pc/search 搜索页。');
      }
    });

    // 配置导入导出（三平台互通）
    r.getElementById('cfg-export').addEventListener('click', async () => {
      const payload = JSON.stringify({ directions: cfg.directions, filters: cfg.filters, behavior: cfg.behavior, delivery: cfg.delivery }, null, 2);
      try {
        await navigator.clipboard.writeText(payload);
        log('ok', '配置 JSON 已复制到剪贴板，可直接粘贴导入到 BOSS / 智联脚本！');
      } catch (err) {
        window.prompt('复制以下配置 JSON：', payload);
      }
    });
    r.getElementById('cfg-import').addEventListener('click', () => {
      const raw = window.prompt('请粘贴从 BOSS / 智联 / 51job 导出的配置 JSON：');
      if (!raw || !raw.trim()) return;
      try {
        const parsed = JSON.parse(raw);
        cfg = normalizeConfig(deepMerge(cfg, parsed));
        persist();
        loadGlobalForm();
        renderDirections();
        updateStatusUI();
        log('ok', `已成功导入配置（共 ${cfg.directions.length} 个求职方向）！`);
      } catch (err) {
        log('err', `配置 JSON 格式无效：${err && err.message ? err.message : err}`);
      }
    });

    const rs = r.getElementById('r-search');
    const rst = r.getElementById('r-status');
    rs.value = uiState.recSearch || ''; rst.value = uiState.recStatus || 'all';
    rs.addEventListener('input', () => { uiState.recSearch = rs.value; saveUiState(); renderRecords(); });
    rst.addEventListener('change', () => { uiState.recStatus = rst.value; saveUiState(); renderRecords(); });
    r.getElementById('r-export').addEventListener('click', exportCsv);

    const bindTwoStep = (btn, label, confirmLabel, action) => {
      let timer = null;
      btn.addEventListener('click', () => {
        if (btn.dataset.armed !== '1') {
          btn.dataset.armed = '1'; btn.textContent = confirmLabel;
          timer = setTimeout(() => { btn.dataset.armed = ''; btn.textContent = label; }, 3500);
          return;
        }
        clearTimeout(timer); btn.dataset.armed = ''; btn.textContent = label; action();
      });
    };
    bindTwoStep(r.getElementById('r-clear'), '清空记录', '确认清空?', () => { records = []; store.set(K_RECORDS, records); renderRecords(); log('ok', '已清空记录。'); });
    bindTwoStep(r.getElementById('r-reset-seen'), '清空去重', '确认重置?', () => { seen = {}; store.set(K_SEEN, seen); log('ok', '已重置去重记录。'); });

    r.querySelectorAll('[data-log-filter]').forEach((btn) => {
      const val = btn.getAttribute('data-log-filter');
      btn.classList.toggle('active', val === (uiState.logFilter || 'all'));
      btn.addEventListener('click', () => {
        uiState.logFilter = val; saveUiState();
        r.querySelectorAll('[data-log-filter]').forEach((b) => b.classList.toggle('active', b === btn));
        renderLogDom();
      });
    });
    r.getElementById('log-copy').addEventListener('click', async () => {
      const dump = [`=== JobHunter 51job v${VERSION} ===`, `URL: ${location.href}`, `自检: ${diagnosePage()}`, ...logEntries.map(formatLogLine)].join('\n');
      try { await navigator.clipboard.writeText(dump); log('ok', `已复制 ${logEntries.length} 条日志。`); } catch (err) { log('warn', '请手动选中日志复制。'); }
    });
    r.getElementById('log-clear').addEventListener('click', () => { logEntries = []; flushLogsNow(); renderLogDom(); log('dim', '已清空日志。'); });
  }

  function loadGlobalForm() {
    const r = ui.root;
    Object.entries(GLOBAL_FIELDS).forEach(([id, [g, k]]) => { const el = r.getElementById(id); if (el) el.value = cfg[g][k] == null ? '' : cfg[g][k]; });
    Object.entries(GLOBAL_CHECKS).forEach(([id, [g, k]]) => { const el = r.getElementById(id); if (el) el.checked = Boolean(cfg[g][k]); });
  }

  function renderDirections() {
    const sel = ui.root && ui.root.getElementById('d-select');
    if (!sel) return;
    sel.innerHTML = cfg.directions.map((d, i) => {
      const kwCnt = splitWords(d.searchKeywords).length;
      const mode = d.splitSearch !== false ? '分搜' : '合搜';
      return `<option value="${i}">${d.enabled ? '● ' : '○ '}${escapeHtml(d.name || `方向${i + 1}`)} [${kwCnt}词·${mode}]</option>`;
    }).join('');
    if (uiState.currentDir >= cfg.directions.length) uiState.currentDir = 0;
    sel.value = String(uiState.currentDir || 0);
    loadDirectionForm();
    refreshReadySummary();
  }

  function loadDirectionForm() {
    const d = currentDirObj(); const r = ui.root;
    if (!r || !d) return;
    const sv = (id, v) => { const el = r.getElementById(id); if (el) el.value = v == null ? '' : v; };
    const sc = (id, v) => { const el = r.getElementById(id); if (el) el.checked = Boolean(v); };
    sv('d-name', d.name); sv('d-search', d.searchKeywords); sv('d-cities', d.cities);
    sv('d-sal-min', d.salaryMin); sv('d-sal-max', d.salaryMax); sv('d-min-score', d.minScore); sv('d-cooldown', d.sameCompanyDays);
    sv('d-title-inc', d.titleInclude); sv('d-title-exc', d.titleExclude); sv('d-jd-kw', d.jdKeywords); sv('d-jd-exc', d.jdExclude); sv('d-resume', d.resumeName);
    sc('d-enabled', d.enabled); sc('d-split-search', d.splitSearch !== false); sc('d-negotiable', d.allowNegotiable !== false);
    sc('d-active', d.activeOnly); sc('d-skip-applied', d.skipApplied !== false); sc('d-auto-resume', d.autoSendResume !== false);
    syncChipsFromString(r.getElementById('d-city-chips'), d.cities);
    syncChipsFromString(r.getElementById('d-exp-chips'), d.experienceLevels);
    syncChipsFromString(r.getElementById('d-edu-chips'), d.educationLevels);
  }

  function refreshStats() {
    if (!ui.root) return;
    const s = state.stats;
    const set = (id, v) => { const el = ui.root.getElementById(id); if (el) el.textContent = String(v); };
    set('st-scan', s.scanned); set('st-match', s.matched); set('st-resume', s.resumed);
    set('st-dry', s.dry); set('st-skip', s.skipped); set('st-fail', s.failed); set('st-today', todayCount());
    saveStats();
  }

  function saveStats() {
    try { sessionStorage.setItem(S_STATS, JSON.stringify(state.stats)); } catch (err) { /* ignore */ }
    store.set('jh51_stats_persist', state.stats);
  }

  function loadStats() {
    try { const raw = sessionStorage.getItem(S_STATS); if (raw) { state.stats = Object.assign(state.stats, JSON.parse(raw)); return; } } catch (err) { /* ignore */ }
    const p = store.get('jh51_stats_persist', null);
    if (p && typeof p === 'object') state.stats = Object.assign(state.stats, p);
  }

  function addRecord(entry) {
    records.push(entry);
    if (records.length > 2000) records = records.slice(-2000);
    store.set(K_RECORDS, records);
    renderRecords();
  }

  function renderRecords() {
    if (!ui.root) return;
    const tbody = ui.root.querySelector('#r-table tbody');
    if (!tbody) return;
    const q = String(uiState.recSearch || '').trim().toLowerCase();
    const st = uiState.recStatus || 'all';
    const filtered = records.filter((r) => {
      if (st === 'applied' && !/已投递/.test(r.status || '')) return false;
      if (st === 'dry' && !/试运行/.test(r.status || '')) return false;
      if (st === 'failed' && !/失败/.test(r.status || '')) return false;
      if (q && !`${r.title || ''} ${r.company || ''} ${r.direction || ''} ${r.status || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const rows = filtered.slice(-200).reverse();
    tbody.innerHTML = rows.length ? rows.map((r) => {
      const s = r.status || '';
      const cls = /失败/.test(s) ? 'err' : /试运行/.test(s) ? 'dry' : /已投递/.test(s) ? 'ok' : '';
      const t = r.url ? `<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener" style="color:#ea580c;text-decoration:none;font-weight:600">${escapeHtml(r.title || '')}</a>` : `<b>${escapeHtml(r.title || '')}</b>`;
      return `<tr><td style="white-space:nowrap;color:#64748b">${escapeHtml((r.time || '').slice(5, 16))}</td><td>${t}<div style="color:#64748b;font-size:10px">${escapeHtml(r.company || '')}</div></td><td>${escapeHtml(r.direction || '')}</td><td><b>${r.score == null ? '' : r.score}</b></td><td><span class="badge ${cls}">${escapeHtml(s)}</span></td></tr>`;
    }).join('') : '<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:14px;">暂无匹配的记录</td></tr>';
    const cnt = ui.root.getElementById('r-count');
    if (cnt) cnt.textContent = `显示 ${rows.length} 条 / 符合 ${filtered.length} 条 / 总计 ${records.length} 条`;
  }

  function exportCsv() {
    if (!records.length) { log('warn', '暂无记录可导出。'); return; }
    const headers = ['时间', '平台', '岗位', '公司', '城市', '薪资', '匹配分', '命中词', '求职方向', '状态', '简历', '链接'];
    const rows = records.map((r) => [r.time, PLATFORM, r.title, r.company, r.city, r.salary, r.score, r.matched, r.direction, r.status, r.resume, r.url]);
    const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map((row) => row.map(esc).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `job-hunter-51job-${todayKey()}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    log('ok', `已导出 ${records.length} 条记录到 CSV。`);
  }

  // ============================================================
  // 51job 卡片解析、详情抓取、筛选与直投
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
    const cards = findCards();
    const curPage = detectCurrentPage();
    const nextBtn = findNextPageButton();
    const firstBtn = cards.length ? findCardApplyBtn(cards[0]) : null;
    const btnInfo = firstBtn ? `${firstBtn.tagName.toLowerCase()}.${String(firstBtn.className || '').trim().split(/\s+/).slice(0, 2).join('.')}「${(firstBtn.innerText || '').trim().slice(0, 10)}」` : '无';
    const run = loadRunState();
    const runInfo = run ? `游标=任务${run.taskIndex + 1}/${run.tasks.length}第${run.page}页` : '无游标';
    return `路径=${location.pathname}${location.search.slice(0, 40)}｜卡片=${cards.length}｜当前页=${curPage || '?'}｜下一页=${nextBtn ? '有' : '无'}｜首卡投递钮=${btnInfo}｜验证页=${isVerifyPage() ? '是' : '否'}｜${runInfo}`;
  }

  function parseSensorsData(card) {
    try {
      const el = card.querySelector('[sensorsdata]');
      if (!el) return {};
      const raw = el.getAttribute('sensorsdata') || '';
      if (raw.trim().startsWith('{')) return JSON.parse(raw);
    } catch (err) { /* ignore */ }
    return {};
  }

  function parseCard(card) {
    if (!card) return null;
    const sd = parseSensorsData(card);
    const title = textOf(card, SEL.title) || String(sd.jobTitle || '').trim();
    const company = textOf(card, SEL.company);
    if (!title && !company) return null;

    const jobId = String(sd.jobId || card.getAttribute('data-jobid') || '').trim();
    const href = /^\d+$/.test(jobId) ? `https://jobs.51job.com/all/${jobId}.html` : '';
    const compHref = attrOf(card, SEL.companyLink, 'href');
    const compId = String(sd.companyId || '').trim();
    const companyUrl = compHref || (/^\d+$/.test(compId) ? `https://jobs.51job.com/all/co${compId}.html` : '');

    return {
      jobId,
      title,
      company,
      href,
      companyUrl,
      salary: textOf(card, SEL.salary) || String(sd.jobSalary || '').trim(),
      city: textOf(card, SEL.city) || String(sd.jobArea || '').trim(),
      exp: String(sd.jobYear || '').trim(),
      edu: String(sd.jobDegree || '').trim(),
      tags: [...allTexts(card, SEL.tags), ...allTexts(card, SEL.companyMeta)],
      el: card,
    };
  }

  let highlightedCard = null;
  function highlightCard(card) {
    if (highlightedCard && highlightedCard !== card) { highlightedCard.style.outline = ''; highlightedCard.style.outlineOffset = ''; }
    highlightedCard = card || null;
    if (card) {
      card.style.outline = '2px solid #ea580c';
      card.style.outlineOffset = '2px';
      try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) { /* ignore */ }
    }
  }

  async function fetchHtml(url) {
    try {
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) return { doc: null, waf: false };
      const html = await res.text();
      if (/滑动验证页面|请按住滑块|访问验证|baxia-dialog/i.test(html.slice(0, 4000))) {
        return { doc: null, waf: true };
      }
      return { doc: new DOMParser().parseFromString(html, 'text/html'), waf: false };
    } catch (err) {
      return { doc: null, waf: false };
    }
  }

  function extractBusinessFromText(text) {
    let capitalWan = null; let ageYears = null;
    const cm = String(text || '').match(/注册资[本金][\s:：]*([^\n]{0,40})/);
    if (cm) capitalWan = parseCapitalWan(cm[1]);
    const em = String(text || '').match(/(?:成立时间|成立日期|创立时间)[\s:：]*([^\n]{0,30})/);
    if (em) ageYears = parseAgeYears(em[1]);
    return { capitalWan, ageYears };
  }

  async function fetchDetail(job, filter) {
    if (filter.listOnlyFastMode || !job.href) {
      return { jd: '', capitalWan: null, ageYears: null, waf: false };
    }
    const res = await fetchHtml(job.href);
    if (res.waf) return { jd: '', capitalWan: null, ageYears: null, waf: true };
    if (!res.doc) return { jd: '', capitalWan: null, ageYears: null, waf: false };

    let jd = '';
    for (const sel of SEL.detailJd) {
      const el = res.doc.querySelector(sel);
      if (el && el.textContent && el.textContent.trim()) { jd = el.textContent.trim(); break; }
    }
    const bus = extractBusinessFromText(res.doc.body ? res.doc.body.textContent || '' : '');
    let { capitalWan, ageYears } = bus;

    const needBus = filter.companyMinCapitalWan > 0 || filter.companyMinYears > 0;
    if (needBus && (capitalWan == null || ageYears == null) && filter.visitCompanyDetailIfMissing && job.companyUrl) {
      const cres = await fetchHtml(job.companyUrl);
      if (cres.doc && cres.doc.body) {
        const cbus = extractBusinessFromText(cres.doc.body.textContent || '');
        if (capitalWan == null) capitalWan = cbus.capitalWan;
        if (ageYears == null) ageYears = cbus.ageYears;
      }
    }
    return { jd, capitalWan, ageYears, waf: false };
  }

  function prefilter(job, filter) {
    const titleLower = (job.title || '').toLowerCase();
    const titleInc = splitWords(filter.titleInclude);
    if (titleInc.length && !titleInc.some((w) => titleLower.includes(w.toLowerCase()))) return `标题未命中必含词（${titleInc.join('/')}）`;
    for (const w of splitWords(filter.titleExclude)) if (titleLower.includes(w.toLowerCase())) return `标题含排除词「${w}」`;
    for (const w of splitWords(filter.companyExclude)) if ((job.company || '').toLowerCase().includes(w.toLowerCase())) return `公司命中黑名单「${w}」`;

    const wantCities = splitWords(filter.cities).filter((c) => c !== '全国');
    if (wantCities.length && job.city && !wantCities.some((c) => job.city.includes(c))) return `城市 ${job.city} 不在期望列表`;

    const sal = parseSalaryK(job.salary);
    if (sal.negotiable) {
      if (!filter.allowNegotiable) return '薪资面议且未允许';
    } else {
      if (filter.salaryMax > 0 && sal.min > filter.salaryMax) return `薪资 ${job.salary} 高于上限 ${filter.salaryMax}K`;
      if (filter.salaryMin > 0 && sal.max < filter.salaryMin) return `薪资 ${job.salary} 低于下限 ${filter.salaryMin}K`;
    }

    if (!matchExpOption(job.exp, splitWords(filter.experienceLevels))) return `经验「${job.exp}」不匹配`;
    if (!matchEduOption(job.edu, splitWords(filter.educationLevels))) return `学历「${job.edu}」不匹配`;

    if (filter.activeOnly) {
      const words = splitWords(filter.activeKeywords);
      const hay = (job.tags || []).join(' ');
      if (words.length && !words.some((w) => hay.includes(w))) return '未含活跃/处理快标签';
    }
    return '';
  }

  function scoreJob(job, jd, filter) {
    const keywords = splitWords(filter.jdKeywords);
    const neg = splitWords(filter.jdExclude);
    const haystack = `${job.title || ''}\n${(job.tags || []).join(' ')}\n${jd || ''}`.toLowerCase();

    for (const w of neg) {
      if (haystack.includes(w.toLowerCase())) return { pass: false, score: 0, matched: [], reason: `JD 命中排除词「${w}」` };
    }
    const matched = keywords.filter((w) => haystack.includes(w.toLowerCase()));
    if (keywords.length && matched.length === 0) {
      // 若为仅列表快速模式且未抓取 JD，仅当列表标题/标签不匹配时给出清晰说明
      return { pass: false, score: 0, matched: [], reason: jd ? 'JD 未命中任何匹配关键词' : '标题/标签未命中匹配关键词（无详情JD）' };
    }

    let score = 60;
    if (keywords.length) {
      const ratio = matched.length / keywords.length;
      score = Math.min(100, Math.round(62 + (matched.length - 1) * 6 + ratio * 18));
    }
    const minScore = Number(filter.minScore || 0);
    return { pass: score >= minScore, score, matched: Array.from(new Set(matched)), reason: score >= minScore ? '通过' : `评分 ${score} 低于阈值 ${minScore}` };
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

    // 安全单字笔误兜底：仅当查询词>=4字、最高顺序重合率>=80% 且严格领先第二名>=25% 时才唯一命中，绝不模糊乱发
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

  function isBtnDisabled(el) {
    if (!el) return true;
    if (el.disabled) return true;
    if (el.getAttribute && (el.getAttribute('disabled') !== null || el.getAttribute('aria-disabled') === 'true')) return true;
    const cls = String(el.className || '');
    return /\b(disabled|is-disabled)\b/i.test(cls);
  }

  function humanClick(el) {
    if (!el) return;
    try { el.scrollIntoView({ block: 'center' }); } catch (err) { /* ignore */ }
    try {
      ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach((type) => {
        el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
      });
    } catch (err) { /* ignore */ }
    el.click();
  }

  function findCardApplyBtn(card) {
    if (!card) return null;
    for (const sel of SEL.cardApplyBtn) {
      let list = null;
      try { list = card.querySelectorAll(sel); } catch (err) { list = null; }
      if (!list) continue;
      for (const el of list) {
        if (!visible(el)) continue;
        const txt = (el.innerText || el.textContent || '').trim();
        if (/聊天|聊聊|收藏/.test(txt)) continue;
        return el;
      }
    }
    const candidates = Array.from(card.querySelectorAll('button, a, span, div')).filter((el) => {
      if (!visible(el)) return false;
      const txt = (el.innerText || el.textContent || '').trim();
      return /^(投递|立即投递|申请职位|申请|已投递|已申请)$/.test(txt);
    });
    if (!candidates.length) return null;
    // 优先选择 button / a，其次选最内层（子元素最少）的节点
    candidates.sort((a, b) => {
      const scoreTag = (x) => (x.tagName === 'BUTTON' || x.tagName === 'A' ? 0 : 1);
      return scoreTag(a) - scoreTag(b) || (a.children ? a.children.length : 0) - (b.children ? b.children.length : 0);
    });
    return candidates[0];
  }

  function isCardAppliedState(card, origBtn, beforeHasApplied) {
    const checkBtn = (b) => {
      if (!b) return false;
      const t = (b.innerText || b.textContent || '').trim();
      if (/已投递|已申请|已沟通|申请成功|投递成功/.test(t)) return true;
      if (isBtnDisabled(b)) return true;
      if (/\b(applied|is-applied|has-apply|applyed)\b/i.test(String(b.className || ''))) return true;
      return false;
    };
    if (origBtn && origBtn.isConnected && checkBtn(origBtn)) return '按钮状态已变为已投递/禁用';
    const curBtn = findCardApplyBtn(card);
    if (curBtn && checkBtn(curBtn)) return `按钮已变为「${(curBtn.innerText || '').trim() || '已投递'}」`;
    if (origBtn && !origBtn.isConnected && !curBtn) return '卡片「投递」按钮已移除';
    if (!beforeHasApplied && card) {
      const cardTxt = (card.innerText || card.textContent || '').trim();
      if (/已投递|已申请/.test(cardTxt)) return '卡片文案已更新为已投递/已申请';
    }
    return '';
  }

  function findVisibleDialogs() {
    const sels = '.el-dialog__wrapper, .el-dialog, .el-message-box__wrapper, .van-dialog, .van-popup, [role="dialog"], [class*="dialog"], [class*="modal"]';
    let nodes = [];
    try { nodes = Array.from(document.querySelectorAll(sels)); } catch (err) { nodes = []; }
    return nodes.filter((el) => {
      if (!el || el.id === 'jh51-host' || (el.closest && el.closest('#jh51-host'))) return false;
      if (!visible(el)) return false;
      const txt = (el.innerText || el.textContent || '').trim();
      return txt.length > 0 && txt.length < 3000;
    });
  }

  function close51Dialog(dlg) {
    const root = dlg || document;
    const closeBtn = root.querySelector('.el-dialog__headerbtn, .el-message-box__headerbtn, .dialog-close, .close-btn, [class*="close"]');
    if (closeBtn && visible(closeBtn)) { closeBtn.click(); return; }
    const cancelBtn = findByText(root, ['取消', '关闭', '知道了', '我知道了'], 'button, a, span');
    if (cancelBtn) { cancelBtn.click(); return; }
    try {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    } catch (err) { /* ignore */ }
    // 若为无 × 关闭按钮的遮罩弹窗，点击外层遮罩空白角退出
    const overlay = dlg && dlg.parentNode && dlg.parentNode !== document.body ? dlg.parentNode : null;
    if (overlay && visible(overlay)) {
      try {
        overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: 12, clientY: 12, view: window }));
      } catch (err) { /* ignore */ }
    }
  }

  function readVisibleToasts(excludeSet) {
    const sels = '.el-message, .el-notification, .van-toast, .ant-message, [role="alert"], [class*="toast"], [class*="el-message__content"]';
    const out = [];
    try {
      document.querySelectorAll(sels).forEach((el) => {
        if (!el || (el.closest && el.closest('#jh51-host'))) return;
        if (excludeSet && excludeSet.has(el)) return;
        if (!visible(el)) return;
        const t = (el.innerText || el.textContent || '').trim();
        if (t && t.length < 240) out.push(t);
      });
    } catch (err) { /* ignore */ }
    return out;
  }

  function classifyFeedbackText(txt) {
    const t = String(txt || '').trim();
    if (!t) return '';
    if (/投递成功|申请成功|简历已投递|已成功投递|投递完成|发送成功/.test(t)) return 'success';
    if (/已投递过|已申请过|重复投递|请勿重复|7天内|已经申请|已经投递/.test(t)) return 'already';
    if (/请先登录|未登录|登录已过期|登录失效|扫码登录|手机号登录/.test(t)) return 'need_login';
    if (/滑动验证|安全验证|访问验证/.test(t)) return 'verify';
    if (/投递.*上限|次数.*上限|操作频繁|频率过高/.test(t)) return 'limit';
    return '';
  }

  function findModalContainerFromHeading(headingEl, requireSubmitBtn) {
    let cur = headingEl ? headingEl.parentNode : null;
    let best = null;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.id === 'jh51-host' || (cur.closest && cur.closest('#jh51-host'))) return null;
      const txt = (cur.innerText || cur.textContent || '').trim();
      if (txt.length >= 4 && txt.length < 3500) {
        const rect = cur.getBoundingClientRect ? cur.getBoundingClientRect() : null;
        const isModalSized = !rect || (rect.width < window.innerWidth * 0.92 && rect.height < window.innerHeight * 0.92);
        if (requireSubmitBtn) {
          // 必须真正包含独立的提交按钮（防止标题「选择需要同步发送的附件简历」自身含「发送」误命中）
          if (findModalSubmitBtn(cur)) {
            best = cur;
            if (isModalSized) return cur;
            break;
          }
        } else {
          if (isModalSized) {
            best = cur;
          } else if (best) {
            return best;
          } else {
            best = cur;
            break;
          }
        }
      }
      cur = cur.parentNode;
    }
    return best;
  }

  function findAttachResumeModal() {
    const titleRe = /选择需要同步发送的附件简历|选择.*附件简历|选择.*投递.*简历|选择简历/;
    let nodes = [];
    try { nodes = Array.from(document.querySelectorAll('div, h1, h2, h3, h4, p, span, header')); } catch (err) { nodes = []; }
    const headingCandidates = nodes.filter((el) => {
      if (!el || el.id === 'jh51-host' || (el.closest && el.closest('#jh51-host'))) return false;
      if (!visible(el)) return false;
      const txt = (el.innerText || el.textContent || '').trim();
      return txt.length >= 4 && txt.length <= 40 && titleRe.test(txt);
    });
    // 优先取最内层的标题节点
    headingCandidates.sort((a, b) => (a.children ? a.children.length : 0) - (b.children ? b.children.length : 0));
    for (const h of headingCandidates) {
      const box = findModalContainerFromHeading(h, true);
      if (box) return box;
    }
    for (const dlg of findVisibleDialogs()) {
      const txt = (dlg.innerText || dlg.textContent || '').trim();
      if (titleRe.test(txt)) return dlg;
    }
    return null;
  }

  function extractAttachResumeRows(modal) {
    if (!modal) return [];
    const titleRe = /选择需要同步发送的附件简历|选择.*附件简历|选择.*投递.*简历/;
    const btnOnlyRe = /^(发送|确定|取消|关闭|确定投递|立即投递|确认投递|投递简历|提交)$/;
    const nonResumeRe = /设为默认投递|连续多次投递|默认投递|不再提示/;

    const isValidResumeRow = (el) => {
      if (!el || !visible(el)) return false;
      const t = (el.innerText || el.textContent || '').trim();
      if (t.length < 2 || t.length > 220) return false;
      const firstLine = t.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0] || '';
      if (!firstLine) return false;
      // 仅按首行判定是否为「设为默认投递」干扰项，防止该复选框嵌套在最后一份简历容器内时把简历整行误滤！
      if (titleRe.test(firstLine) || btnOnlyRe.test(firstLine) || nonResumeRe.test(firstLine)) return false;
      if (titleRe.test(t) || btnOnlyRe.test(t)) return false;
      return true;
    };

    // 1) 优先尝试已知弹窗选择器
    for (const sel of SEL.resumeModalItems) {
      let list = null;
      try { list = modal.querySelectorAll(sel); } catch (err) { list = null; }
      if (list && list.length) {
        const vis = Array.from(list).filter(isValidResumeRow);
        if (vis.length) return vis;
      }
    }

    // 2) 通过 radio / 单选圆圈向上找行节点
    let radios = [];
    try { radios = Array.from(modal.querySelectorAll('input[type="radio"], [role="radio"], [class*="radio"], [class*="check"]')); } catch (err) { radios = []; }
    const radioRows = [];
    const seenRow = new Set();
    for (const r of radios) {
      if (!visible(r) && r.tagName !== 'INPUT') continue;
      // 跳过属于「设为默认投递」子区域的单选/复选框
      const rParentTxt = (r.parentNode && (r.parentNode.innerText || r.parentNode.textContent) || '').trim();
      const rParentFirst = rParentTxt.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0] || '';
      if (nonResumeRe.test(rParentFirst)) continue;
      let cur = r.parentNode;
      let pickedRow = null;
      for (let depth = 0; cur && cur !== modal && depth < 5; depth += 1) {
        if (isValidResumeRow(cur)) {
          pickedRow = cur;
          break;
        }
        cur = cur.parentNode;
      }
      if (pickedRow && !seenRow.has(pickedRow)) {
        seenRow.add(pickedRow);
        radioRows.push(pickedRow);
      }
    }
    if (radioRows.length) return radioRows;

    // 3) 完全不依赖 class 名：在弹窗内查找包含多个同级简历行的列表容器
    let containers = [];
    try { containers = Array.from(modal.querySelectorAll('ul, div, section')); } catch (err) { containers = []; }
    containers.unshift(modal);
    let bestRows = [];
    let bestScore = -1;
    for (const box of containers) {
      const kids = Array.from(box.children || []).filter(isValidResumeRow);
      if (!kids.length) continue;
      const resumeLike = kids.filter((el) => /简历|\.pdf|\.docx?|在线/i.test((el.innerText || el.textContent || '').trim())).length;
      if (resumeLike === 0) continue;
      const score = resumeLike * 10 + kids.length;
      if (score > bestScore) {
        bestScore = score;
        bestRows = kids;
      }
    }
    return bestRows;
  }

  async function selectResumeRow(row) {
    if (!row) return;
    const nonResumeRe = /设为默认投递|连续多次投递|默认投递|不再提示/;
    const isInNonResume = (el) => {
      let cur = el;
      while (cur && cur !== row) {
        const t = (cur.innerText || cur.textContent || '').trim();
        const f = t.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0] || '';
        if (nonResumeRe.test(f)) return true;
        cur = cur.parentNode;
      }
      return false;
    };

    const radios = Array.from(row.querySelectorAll('input[type="radio"], [role="radio"], [class*="radio"], [class*="circle"], [class*="check"], i')).filter((el) => !isInNonResume(el));
    const radio = radios[0] || null;
    const textBox = Array.from(row.children || []).find((c) => {
      if (!visible(c) || isInNonResume(c)) return false;
      const ct = (c.innerText || c.textContent || '').trim();
      return ct.length >= 2 && !nonResumeRe.test(ct);
    }) || null;

    const beforeCls = String(row.className || '');
    const beforeHtml = String(row.innerHTML || '');
    const beforeChecked = Boolean(radio && radio.checked);
    const hasChanged = () =>
      String(row.className || '') !== beforeCls ||
      String(row.innerHTML || '') !== beforeHtml ||
      Boolean(radio && radio.checked && !beforeChecked);

    // 1) 优先点简历的单选圆圈/radio（排除「设为默认投递」的复选框）
    if (radio) {
      humanClick(radio);
      await sleep(180);
    }
    // 2) 若未触发选中变化，点击简历行本身（事件只向上冒泡，不会误触下方「设为默认投递」）
    if (!radio || !hasChanged()) {
      humanClick(row);
      await sleep(180);
    }
    // 3) 若仍未变化，再点击简历文字卡片本身
    if (textBox && textBox !== radio && !hasChanged()) {
      humanClick(textBox);
      await sleep(180);
    }
  }

  function findModalSubmitBtn(modal) {
    if (!modal) return null;
    const exactRe = /^(发送|确定投递|立即投递|确认投递|直接投递|继续投递|投递简历|确定|提交)$/;
    const nodes = Array.from(modal.querySelectorAll('button, a, div, span')).filter((el) => {
      if (!visible(el) || isBtnDisabled(el)) return false;
      const t = (el.innerText || el.textContent || '').trim();
      return exactRe.test(t);
    });
    if (nodes.length) {
      nodes.sort((a, b) => {
        const tagScore = (x) => (x.tagName === 'BUTTON' || x.tagName === 'A' ? 0 : 1);
        return tagScore(a) - tagScore(b) || (a.children ? a.children.length : 0) - (b.children ? b.children.length : 0);
      });
      return nodes[0];
    }
    return findVisible(modal, SEL.resumeModalConfirm) || findByText(modal, ['发送', '确定投递', '立即投递', '确认投递', '投递简历', '确定'], 'button, a');
  }

  function findSuccessModal() {
    const okRe = /投递成功|申请成功|简历已投递/;
    let nodes = [];
    try { nodes = Array.from(document.querySelectorAll('div, h1, h2, h3, h4, p, span')); } catch (err) { nodes = []; }
    const hits = nodes.filter((el) => {
      if (!el || el.id === 'jh51-host' || (el.closest && el.closest('#jh51-host'))) return false;
      if (!visible(el)) return false;
      const t = (el.innerText || el.textContent || '').trim();
      return t.length >= 4 && t.length <= 24 && okRe.test(t);
    });
    hits.sort((a, b) => (a.children ? a.children.length : 0) - (b.children ? b.children.length : 0));
    for (const h of hits) {
      const box = findModalContainerFromHeading(h, null);
      if (box) return box;
    }
    return null;
  }

  async function closeSuccessModal(dlg) {
    if (!dlg) return;
    const scopes = [dlg, dlg.parentNode].filter((s) => s && s !== document.body && s !== document.documentElement);
    for (const scope of scopes) {
      const closeSel = '.el-dialog__headerbtn, .el-dialog__close, .van-popup__close-icon, [class*="close"], [aria-label*="关闭"], [aria-label*="close"], [title*="关闭"], img[src*="close"]';
      let closeBtn = null;
      try {
        closeBtn = Array.from(scope.querySelectorAll(closeSel)).find((el) => visible(el) && !(el.closest && el.closest('#jh51-host'))) || null;
      } catch (err) { closeBtn = null; }
      if (!closeBtn) {
        closeBtn = Array.from(scope.querySelectorAll('button, a, span, div, i')).find((el) => {
          if (!visible(el)) return false;
          const t = (el.innerText || el.textContent || '').trim();
          return /^(×|✕|✖|X|x|关闭|知道了|我知道了)$/.test(t);
        }) || null;
      }
      if (!closeBtn && dlg.getBoundingClientRect) {
        // 兜底：匹配弹窗右上角小尺寸关闭按钮（如白色圆形 × 图标）
        const dr = dlg.getBoundingClientRect();
        closeBtn = Array.from(scope.querySelectorAll('button, a, span, div, i, img, svg')).find((el) => {
          if (!visible(el) || el === dlg) return false;
          const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
          if (!r || r.width <= 0 || r.height <= 0 || r.width > 56 || r.height > 56) return false;
          return r.right >= dr.right - 48 && r.right <= dr.right + 64 && r.top <= dr.top + 48 && r.top >= dr.top - 48;
        }) || null;
      }
      if (closeBtn) {
        humanClick(closeBtn);
        await sleep(350);
        if (!findSuccessModal()) return;
      }
    }
    // 最后按 ESC 兜底关闭
    try {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    } catch (err) { /* ignore */ }
    await sleep(300);
  }

  async function applyOnCard(job, resumeName) {
    const btn = findCardApplyBtn(job.el);
    if (!btn) return { ok: false, already: false, used: '', reason: '卡片上未找到「投递」按钮' };

    const initText = (btn.innerText || btn.textContent || '').trim();
    if (/已投递|已申请/.test(initText) || isBtnDisabled(btn)) {
      return { ok: false, already: true, used: '', reason: `按钮已显示「${initText || '已投递'}」，自动跳过` };
    }

    const beforeHasApplied = /已投递|已申请/.test((job.el.innerText || job.el.textContent || ''));
    const preExistingToasts = new Set();
    try {
      document.querySelectorAll('.el-message, .el-notification, .van-toast, .ant-message, [role="alert"], [class*="toast"], [class*="el-message__content"]').forEach((el) => {
        if (visible(el)) preExistingToasts.add(el);
      });
    } catch (err) { /* ignore */ }
    const observedTexts = [];
    let observer = null;
    if (typeof MutationObserver === 'function' && document.body) {
      observer = new MutationObserver((muts) => {
        for (const m of muts) {
          for (const node of m.addedNodes || []) {
            if (!node || node.nodeType !== 1) continue;
            if (node.id === 'jh51-host' || (node.closest && node.closest('#jh51-host'))) continue;
            const txt = (node.innerText || node.textContent || '').trim();
            if (txt && txt.length < 300) observedTexts.push(txt);
          }
        }
      });
      try { observer.observe(document.body, { childList: true, subtree: true }); } catch (err) { /* ignore */ }
    }

    let used = resumeName || '默认简历';
    let modalHandled = false;
    let lastHint = '';

    try {
      humanClick(btn);

      let deadline = Date.now() + 6500;
      while (Date.now() < deadline) {
        await sleep(180);

        // 0) 优先检测 51job「投递成功」弹窗（带二维码与右上角 ×），停顿片刻模拟查看后自动关闭
        const okDlg = findSuccessModal();
        if (okDlg) {
          await sleep(rand(700, 1300));
          await closeSuccessModal(okDlg);
          return { ok: true, already: false, used, reason: `已投递 (${used})` };
        }

        // 1) 检查实时捕获的 Toast / 新增提示节点
        const toastPool = [...observedTexts, ...readVisibleToasts(preExistingToasts)];
        for (const msg of toastPool) {
          const kind = classifyFeedbackText(msg);
          if (kind === 'success') {
            const lateDlg = findSuccessModal();
            if (lateDlg) await closeSuccessModal(lateDlg);
            return { ok: true, already: false, used, reason: `已投递 (${used})` };
          }
          if (kind === 'already') return { ok: false, already: true, used: '', reason: `51job 提示「${msg.slice(0, 40)}」，自动跳过` };
          if (kind === 'need_login') return { ok: false, already: false, stopReason: 'need_login', used: '', reason: `51job 提示需登录：${msg.slice(0, 50)}` };
          if (kind === 'verify') return { ok: false, already: false, stopReason: 'verify', used: '', reason: `51job 触发验证：${msg.slice(0, 50)}` };
          if (kind === 'limit') return { ok: false, already: false, stopReason: 'limit', used: '', reason: `51job 提示上限/频繁：${msg.slice(0, 50)}` };
          if (msg && !lastHint) lastHint = msg.slice(0, 60);
        }

        // 2) 检查是否弹出「选择需要同步发送的附件简历」弹窗（class 无关精准识别）
        if (!modalHandled) {
          const attachModal = findAttachResumeModal();
          if (attachModal) {
            const rows = extractAttachResumeRows(attachModal);
            if (rows.length) {
              modalHandled = true;
              const resPick = pickResumeItem(rows, resumeName, '.resume-name, .attachment-name, .el-radio__label, .name');
              if (!resPick.picked) {
                close51Dialog(attachModal);
                const cand = resPick.available.length ? `（当前可选：${resPick.available.join(' / ')}）` : '';
                return { ok: false, already: false, stopReason: 'resume_mismatch', used: '', reason: `附件简历弹窗未找到匹配「${resumeName}」的简历${cand}，为防错发已暂停，请核对简历名关键词` };
              }
              used = resPick.title || used;
              if (resPick.fuzzy) {
                log('warn', `简历名「${resumeName}」存在个别字差异，已唯一容错匹配到「${used}」（建议顺手修正面板中的简历名关键词）`);
              }
              // 拟人停顿：先看一眼简历选项，再勾选，再点发送
              await sleep(rand(650, 1250));
              await selectResumeRow(resPick.picked);
              await sleep(rand(550, 1100));
              const submitBtn = findModalSubmitBtn(attachModal);
              if (!submitBtn) {
                close51Dialog(attachModal);
                return { ok: false, already: false, used: '', reason: `已选中简历「${used}」，但未找到「发送」按钮` };
              }
              humanClick(submitBtn);
              // 点击发送后延长等待窗口，等待「投递成功」弹窗或卡片状态变化
              deadline = Math.max(deadline, Date.now() + 7000);
              continue;
            }
          }

          // 兼容旧版多简历弹窗或单确认弹窗
          const modalItems = [];
          for (const sel of SEL.resumeModalItems) {
            let list = null;
            try { list = document.querySelectorAll(sel); } catch (err) { list = null; }
            if (list && list.length) {
              Array.from(list).filter((el) => visible(el) && !(el.closest && el.closest('#jh51-host'))).forEach((el) => modalItems.push(el));
              if (modalItems.length) break;
            }
          }
          if (modalItems.length) {
            modalHandled = true;
            const resPick = pickResumeItem(modalItems, resumeName, '.resume-name, .el-radio__label, .name');
            if (!resPick.picked) {
              close51Dialog();
              const cand = resPick.available.length ? `（当前可选：${resPick.available.join(' / ')}）` : '';
              return { ok: false, already: false, used: '', reason: `简历弹窗未找到匹配「${resumeName}」的简历${cand}，为防错发已取消` };
            }
            used = resPick.title || used;
            await selectResumeRow(resPick.picked);
            await sleep(rand(280, 550));
            const confirmBtn = findModalSubmitBtn(document) || findVisible(document, SEL.resumeModalConfirm);
            if (confirmBtn) humanClick(confirmBtn);
            deadline = Math.max(deadline, Date.now() + 6000);
            continue;
          }

          const dialogs = findVisibleDialogs();
          for (const dlg of dialogs) {
            const dTxt = (dlg.innerText || dlg.textContent || '').trim();
            const dKind = classifyFeedbackText(dTxt);
            if (dKind === 'success') {
              await closeSuccessModal(dlg);
              return { ok: true, already: false, used, reason: `已投递 (${used})` };
            }
            if (dKind === 'already') {
              close51Dialog(dlg);
              return { ok: false, already: true, used: '', reason: '弹窗提示已投递过该岗位，自动跳过' };
            }
            if (dKind === 'need_login') {
              return { ok: false, already: false, stopReason: 'need_login', used: '', reason: '51job 弹出登录框，请重新确认登录状态' };
            }
            if (dKind === 'verify') {
              return { ok: false, already: false, stopReason: 'verify', used: '', reason: '51job 弹出安全验证，请手动完成' };
            }
            const okBtn = findModalSubmitBtn(dlg);
            if (okBtn) {
              modalHandled = true;
              humanClick(okBtn);
              deadline = Math.max(deadline, Date.now() + 5000);
              break;
            }
            if (dTxt) lastHint = dTxt.replace(/\s+/g, ' ').slice(0, 60);
          }
        }

        // 3) 检查当前卡片按钮/文案是否已变为已投递（仅在无未处理的附件选择弹窗时判定）
        if (!findAttachResumeModal()) {
          const cardChanged = isCardAppliedState(job.el, btn, beforeHasApplied);
          if (cardChanged) {
            const lateDlg = findSuccessModal();
            if (lateDlg) await closeSuccessModal(lateDlg);
            return { ok: true, already: false, used, reason: `已投递 (${used})` };
          }
        }
      }

      const curBtn = findCardApplyBtn(job.el);
      const curBtnTxt = curBtn ? (curBtn.innerText || curBtn.textContent || '').trim() : '无';
      return {
        ok: false,
        already: false,
        used: '',
        reason: `点击「投递」后未检测到成功反馈（按钮当前:「${curBtnTxt}」${lastHint ? `｜页面提示:「${lastHint}」` : ''}）`,
      };
    } finally {
      if (observer) { try { observer.disconnect(); } catch (err) { /* ignore */ } }
    }
  }

  function detectCurrentPage() {
    for (const sel of SEL.activePage) {
      let el = null;
      try { el = document.querySelector(sel); } catch (err) { el = null; }
      if (el && visible(el)) {
        const m = (el.innerText || el.textContent || '').trim().match(/^\d+$/);
        if (m) return Number(m[0]);
      }
    }
    return null;
  }

  function findNextPageButton() {
    for (const sel of SEL.nextPage) {
      let list = null;
      try { list = document.querySelectorAll(sel); } catch (err) { list = null; }
      if (!list) continue;
      for (const el of list) {
        if (!visible(el) || isBtnDisabled(el)) continue;
        return el;
      }
    }
    return null;
  }

  function findPageNumberButton(targetPage) {
    const targetStr = String(targetPage);
    for (const boxSel of SEL.pagerContainer) {
      let box = null;
      try { box = document.querySelector(boxSel); } catch (err) { box = null; }
      if (!box || !visible(box)) continue;
      const items = box.querySelectorAll('li.number, li, a, button, span');
      for (const el of items) {
        if (!visible(el) || isBtnDisabled(el)) continue;
        if (/\b(active|is-active|on)\b/i.test(String(el.className || ''))) continue;
        if ((el.innerText || el.textContent || '').trim() === targetStr) return el;
      }
    }
    return null;
  }

  function pageCardSignature() {
    return findCards().slice(0, 3).map((c) => {
      const j = parseCard(c);
      return j ? (j.jobId || `${j.title}|${j.company}`) : (c.innerText || '').trim().slice(0, 40);
    }).join('||');
  }

  async function goNextPageInPlace(targetPage) {
    const prevPage = detectCurrentPage();
    const prevSig = pageCardSignature();

    const tryClickAndWait = async (btn, label) => {
      if (!btn) return false;
      humanClick(btn);
      const changed = await waitFor(() => {
        const nowPage = detectCurrentPage();
        if (nowPage && prevPage && nowPage !== prevPage) return true;
        const nowSig = pageCardSignature();
        if (nowSig && prevSig && nowSig !== prevSig) return true;
        return null;
      }, 5500, 250);
      if (changed) {
        log('dim', `SPA 原地翻页成功（通过${label}）`);
        return true;
      }
      return false;
    };

    const nextBtn = findNextPageButton();
    const numBtn = findPageNumberButton(targetPage);
    if (!nextBtn && !numBtn) {
      return { ok: false, newPage: prevPage || targetPage - 1, reason: '未找到可用的下一页或目标页码按钮（可能已到末页）' };
    }

    let ok = false;
    if (nextBtn) ok = await tryClickAndWait(nextBtn, '下一页按钮');
    if (!ok && numBtn) ok = await tryClickAndWait(numBtn, `页码 ${targetPage}`);
    if (!ok) {
      return { ok: false, newPage: prevPage || targetPage - 1, reason: `点击翻页后列表与页码未变化（目标第 ${targetPage} 页）` };
    }

    await sleep(650);
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { /* ignore */ }
    return { ok: true, newPage: detectCurrentPage() || targetPage, reason: 'ok' };
  }

  // ============================================================
  // 跨页续跑引擎
  // ============================================================

  function markSeen(job) {
    seen[fingerprint(job)] = Date.now();
    if (job.company) seen[`company::${job.company}`] = Date.now();
    store.set(K_SEEN, seen);
  }
  function bumpDaily() { const k = todayKey(); daily[k] = (daily[k] || 0) + 1; store.set(K_DAILY, daily); }
  function todayCount() { return daily[todayKey()] || 0; }
  function companyCooling(company, filter) {
    const days = Number(filter.sameCompanyDays || 0);
    if (days <= 0 || !company) return false;
    const last = seen[`company::${company}`];
    return Boolean(last) && Date.now() - last < days * 24 * 3600 * 1000;
  }

  function saveRunState(run) {
    run.updatedAt = Date.now();
    try { sessionStorage.setItem(S_RUN, JSON.stringify(run)); } catch (err) { /* ignore */ }
    store.set(K_RUN, run);
  }
  function loadRunState() {
    let run = null;
    try { const raw = sessionStorage.getItem(S_RUN); if (raw) run = JSON.parse(raw); } catch (err) { /* ignore */ }
    if (!run) run = store.get(K_RUN, null);
    if (run && Array.isArray(run.tasks) && run.tasks.length) {
      if (Date.now() - (run.updatedAt || run.startedAt || 0) < 30 * 60 * 1000) return run;
    }
    return null;
  }
  function clearRunState() {
    try { sessionStorage.removeItem(S_RUN); } catch (err) { /* ignore */ }
    store.set(K_RUN, null);
  }

  function searchUrl(keyword, city, page) {
    const origin = location.hostname.includes('51job.com') ? 'https://we.51job.com' : location.origin;
    const area = CITY_CODES[city] || CITY_CODES['全国'];
    const params = new URLSearchParams({
      jobArea: area,
      keyword: keyword || '',
      searchType: '2',
      pageNum: String(page || 1),
    });
    return `${origin}/pc/search?${params.toString()}`;
  }

  function currentKeyword() {
    try { return (new URLSearchParams(location.search).get('keyword') || '').trim(); } catch (err) { return ''; }
  }
  function currentArea() {
    try { return (new URLSearchParams(location.search).get('jobArea') || '').trim(); } catch (err) { return ''; }
  }
  function isOnTargetSearch(task) {
    if (!isSearchPage()) return false;
    if (!task.keyword) return true;
    const sameKw = currentKeyword().toLowerCase() === task.keyword.trim().toLowerCase();
    const wantArea = CITY_CODES[task.city] || '';
    const curArea = currentArea();
    return sameKw && (!wantArea || !curArea || wantArea === curArea);
  }

  function navigateForTask(run, targetUrl, reasonMsg) {
    state.navigating = true;
    state.endReason = 'paging';
    saveRunState(run);
    saveStats();
    setStatus('跨页续跑', 'running', reasonMsg);
    log('info', `${reasonMsg} → ${targetUrl}`, true);
    location.href = targetUrl;
  }

  function startRun() {
    if (state.running) { log('warn', '任务已在运行中。'); return; }
    if (isVerifyPage()) { setStatus('需人工验证', 'error', '请先手动完成登录或滑动验证'); log('err', '当前为验证/登录页，请手动处理后再启动。'); return; }
    persist(false);
    const tasks = buildTasks();
    if (!tasks.length) { log('err', '没有可执行的求职方向，请先启用方向。'); return; }

    state.stats = { scanned: 0, matched: 0, greeted: 0, resumed: 0, skipped: 0, failed: 0, dry: 0 };
    refreshStats();
    const run = { tasks, taskIndex: 0, page: 1, startedAt: Date.now(), updatedAt: Date.now() };
    saveRunState(run);
    const scopeLabel = cfg.delivery.runAllDirections ? '轮询全部已启用方向' : `仅当前方向【${currentDirObj().name}】`;
    log('ok', `51job 任务启动｜${scopeLabel}｜共 ${tasks.length} 组搜索｜模式=${cfg.delivery.dryRun ? '试运行预览' : '正式投递'}`, true);

    const first = tasks[0];
    if (!isSearchPage() || (first.keyword && !isOnTargetSearch(first))) {
      navigateForTask(run, searchUrl(first.keyword, first.city, 1), `跳转到第 1 组搜索「${first.keyword || '默认'} · ${first.city || '全国'}」`);
      return;
    }
    runLoop();
  }

  function reachedLimits() {
    const maxRun = Number(cfg.behavior.maxPerRun || 20);
    const maxDay = Number(cfg.behavior.maxPerDay || 40);
    if (state.stats.matched >= maxRun) { log('ok', `已达单次命中上限 ${maxRun}，停止。`); return true; }
    if (!cfg.delivery.dryRun && todayCount() >= maxDay) { log('ok', `已达每日投递上限 ${maxDay}，停止。`); return true; }
    return false;
  }

  async function runLoop() {
    const run = loadRunState();
    if (!run || !run.tasks || !run.tasks.length) return;
    state.running = true; state.stopFlag = false; state.paused = false; state.navigating = false; state.endReason = '';
    loadStats(); refreshStats();

    try {
      while (!state.stopFlag) {
        if (isVerifyPage()) {
          setStatus('需人工验证', 'error', '检测到登录或滑动验证，请手动处理后重新点击开始');
          log('err', '检测到 51job 验证页，已安全停止（不做绕过）。', true);
          state.endReason = 'verify'; break;
        }
        const task = run.tasks[run.taskIndex];
        if (!task) { state.endReason = 'done'; break; }
        const dir = cfg.directions[task.dirIndex] || cfg.directions[0];
        const filter = mergedFilter(dir);
        const taskTag = `[${run.taskIndex + 1}/${run.tasks.length} · ${dir.name}]`;

        if (task.keyword && !isOnTargetSearch(task)) {
          navigateForTask(run, searchUrl(task.keyword, task.city, run.page || 1), `${taskTag} 切换搜索「${task.keyword} · ${task.city || '全国'}」第 ${run.page} 页`);
          return;
        }

        const detectedPage = detectCurrentPage();
        if (detectedPage && detectedPage > 0) run.page = detectedPage;
        if (!run.pagesInTask) run.pagesInTask = 0;

        setStatus('运行中', 'running', `${taskTag} 等待第 ${run.page} 页岗位卡片...`, 10);
        log('info', `${taskTag} 开始扫描「${task.keyword || '当前页'}」｜城市 ${task.city || '全国'}｜第 ${run.page} 页`);
        const cards = await waitFor(() => (findCards().length ? findCards() : null), 18000, 500);
        if (!cards || !cards.length) {
          log('warn', `${taskTag} 未加载出岗位卡片：${diagnosePage()}`);
          run.taskIndex += 1; run.page = 1; run.pagesInTask = 0;
          const nextTask = run.tasks[run.taskIndex];
          if (nextTask && !state.stopFlag) {
            navigateForTask(run, searchUrl(nextTask.keyword, nextTask.city, 1), `当前词无卡片，切换下一组「${nextTask.keyword}」`);
            return;
          }
          state.endReason = 'nocard'; break;
        }

        await processCards(cards, dir, filter, taskTag);
        run.pagesInTask += 1;
        if (state.stopFlag) { if (!state.endReason) state.endReason = 'stop'; break; }
        if (reachedLimits()) { state.endReason = 'limit'; break; }

        const maxPages = Math.max(1, Number(cfg.behavior.maxPagesPerKeyword || 5));
        if (run.pagesInTask < maxPages) {
          const targetPage = (detectCurrentPage() || run.page || 1) + 1;
          setStatus('运行中', 'running', `${taskTag} 浏览完本页，停顿后翻到第 ${targetPage} 页...`, 95);
          await sleep(rand(1600, 3200));
          if (state.stopFlag) { state.endReason = 'stop'; break; }
          const pageRes = await goNextPageInPlace(targetPage);
          if (pageRes.ok) {
            run.page = pageRes.newPage;
            saveRunState(run);
            log('ok', `${taskTag} 已翻到第 ${run.page} 页（已扫描 ${run.pagesInTask}/${maxPages} 页）`);
            await sleep(rand(1400, 2600));
            continue;
          }
          log('info', `${taskTag} 停止翻页：${pageRes.reason}`);
        }

        run.taskIndex += 1; run.page = 1; run.pagesInTask = 0;
        const nextTask = run.tasks[run.taskIndex];
        if (nextTask) {
          navigateForTask(run, searchUrl(nextTask.keyword, nextTask.city, 1), `进入下一组搜索 [${run.taskIndex + 1}/${run.tasks.length}]「${nextTask.keyword} · ${nextTask.city || '全国'}」`);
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
        const label = state.endReason === 'done' ? '已完成' : state.endReason === 'limit' ? '已达上限' : state.endReason === 'verify' ? '需人工验证' : state.endReason === 'stop' ? '已停止' : '已结束';
        setStatus(label, state.endReason === 'verify' || state.endReason === 'error' ? 'error' : 'idle', `${label}：扫描 ${state.stats.scanned}｜命中 ${state.stats.matched}｜已投递 ${state.stats.resumed}｜跳过 ${state.stats.skipped}`, state.endReason === 'done' ? 100 : state.progressPct);
        log('ok', `本轮${label}｜扫描 ${state.stats.scanned}｜命中 ${state.stats.matched}｜已投递 ${state.stats.resumed}｜试运行 ${state.stats.dry}｜跳过 ${state.stats.skipped}｜失败 ${state.stats.failed}`, true);
      }
    }
  }

  async function processCards(cards, dir, filter, taskTag) {
    let wafHits = 0;
    for (let i = 0; i < cards.length; i += 1) {
      if (state.stopFlag || reachedLimits()) break;
      while (state.paused && !state.stopFlag) await sleep(400);
      if (state.stopFlag) break;

      const card = cards[i];
      const job = parseCard(card);
      if (!job) continue;

      state.stats.scanned += 1;
      const pct = Math.round(((i + 1) / cards.length) * 100);
      setStatus('运行中', 'running', `${taskTag} (${i + 1}/${cards.length}) 评估：${job.title} @ ${job.company}`, pct);
      refreshStats();

      const fp = fingerprint(job);
      if (filter.skipApplied && seen[fp]) { state.stats.skipped += 1; refreshStats(); await sleep(rand(120, 280)); continue; }
      if (companyCooling(job.company, filter)) { state.stats.skipped += 1; log('dim', `跳过（同司冷却）${job.title} @ ${job.company}`); refreshStats(); await sleep(rand(180, 380)); continue; }

      // 拟人浏览：逐张平滑滚入视野并短暂停留扫视标题/薪资
      highlightCard(card);
      await sleep(rand(380, 880));
      if (state.stopFlag) break;

      const skip = prefilter(job, filter);
      if (skip) { state.stats.skipped += 1; log('dim', `初筛淘汰（${skip}）${job.title} @ ${job.company}`); refreshStats(); continue; }

      const detail = await fetchDetail(job, filter);
      // 拟人阅读停顿（真实执行「阅读停留」区间配置）
      const readMin = Math.max(0, Number(cfg.behavior.readMin != null ? cfg.behavior.readMin : 2));
      const readMax = Math.max(readMin, Number(cfg.behavior.readMax != null ? cfg.behavior.readMax : 5));
      if (readMax > 0) {
        const readSec = rand(readMin, readMax);
        if (readSec > 0) {
          setStatus('运行中', 'running', `${taskTag} (${i + 1}/${cards.length}) 拟人阅读岗位 ${readSec}s：${job.title}`, pct);
          if (!(await interruptibleWait(readSec))) break;
        }
      }
      if (detail.waf) {
        wafHits += 1;
        log('warn', `详情页触发 51job 滑动验证（第 ${wafHits} 次），已跳过本次详情抓取；可在「公司与节律」勾选「仅列表页快速筛选直投」避免滑块。`);
        if (wafHits >= 3) {
          log('err', '连续 3 次详情请求遇到滑块，建议先手动打开任意一个 51job 岗位完成验证或开启「仅列表页快速筛选直投」。');
          state.endReason = 'verify';
          state.stopFlag = true;
          break;
        }
      }

      const minCap = filter.companyMinCapitalWan;
      const minYrs = filter.companyMinYears;
      if (minCap > 0 || minYrs > 0) {
        const missing = (minCap > 0 && detail.capitalWan == null) || (minYrs > 0 && detail.ageYears == null);
        if (missing && !filter.allowMissingCompanyInfo) { state.stats.skipped += 1; log('dim', `工商淘汰（信息缺失）${job.company}`); refreshStats(); continue; }
        if (minCap > 0 && detail.capitalWan != null && detail.capitalWan < minCap) { state.stats.skipped += 1; log('dim', `工商淘汰（资本 ${detail.capitalWan}万 < ${minCap}万）${job.company}`); refreshStats(); continue; }
        if (minYrs > 0 && detail.ageYears != null && detail.ageYears < minYrs) { state.stats.skipped += 1; log('dim', `工商淘汰（年限 ${detail.ageYears}年 < ${minYrs}年）${job.company}`); refreshStats(); continue; }
      }

      const score = scoreJob(job, detail.jd, filter);
      if (!score.pass) { state.stats.skipped += 1; log('dim', `JD 淘汰（${score.reason}）${job.title} @ ${job.company}`); refreshStats(); continue; }

      state.stats.matched += 1;
      refreshStats();

      const baseRec = {
        time: new Date().toLocaleString('zh-CN'),
        platform: PLATFORM,
        title: job.title,
        company: job.company,
        city: job.city,
        salary: job.salary,
        score: score.score,
        matched: score.matched.join('/'),
        direction: dir.name,
        resume: filter.resumeName || '',
        url: job.href,
      };

      if (cfg.delivery.dryRun) {
        state.stats.dry += 1;
        addRecord(Object.assign(baseRec, { status: '试运行命中' }));
        log('ok', `[试运行命中 ${score.score}分] ${job.title} @ ${job.company}｜${job.salary}｜命中词: ${score.matched.join('、') || '无'}`);
        refreshStats();
        await sleep(rand(300, 700));
        continue;
      }

      if (!filter.autoSendResume) {
        markSeen(job);
        addRecord(Object.assign(baseRec, { status: '仅匹配未投递' }));
        continue;
      }

      const res = await applyOnCard(job, filter.resumeName);
      if (res.already) {
        state.stats.skipped += 1; markSeen(job); log('dim', `跳过（${res.reason}）${job.title} @ ${job.company}`); refreshStats();
        await sleep(rand(1200, 2400));
        continue;
      }
      if (!res.ok) {
        state.stats.failed += 1; addRecord(Object.assign(baseRec, { status: `投递失败：${res.reason}` })); log('err', `投递失败：${job.title}｜${res.reason}`); refreshStats();
        if (res.stopReason === 'need_login' || res.stopReason === 'verify') {
          state.endReason = 'verify'; state.stopFlag = true; break;
        }
        if (res.stopReason === 'limit') {
          state.endReason = 'limit'; state.stopFlag = true; break;
        }
        if (res.stopReason === 'resume_mismatch') {
          state.endReason = 'stop'; state.stopFlag = true; break;
        }
        await sleep(rand(1800, 3400));
        continue;
      }

      state.stats.resumed += 1;
      bumpDaily();
      markSeen(job);
      addRecord(Object.assign(baseRec, { resume: res.used || filter.resumeName, status: res.reason }));
      log('ok', `已投递 [${score.score}分]：${job.title} @ ${job.company}｜${res.reason}`);
      refreshStats();

      const dSec = rand(Number(cfg.behavior.minDelay || 4), Math.max(Number(cfg.behavior.minDelay || 4), Number(cfg.behavior.maxDelay || 10)));
      setStatus('运行中', 'running', `${taskTag} 拟人间隔 ${dSec} 秒后继续...`, pct);
      if (!(await interruptibleWait(dSec))) break;

      const restEvery = Number(cfg.behavior.restEvery || 0);
      if (restEvery > 0 && state.stats.resumed > 0 && state.stats.resumed % restEvery === 0) {
        const rest = rand(Number(cfg.behavior.restMin || 40), Math.max(Number(cfg.behavior.restMin || 40), Number(cfg.behavior.restMax || 90)));
        setStatus('防风控休息', 'paused', `已投递 ${state.stats.resumed} 岗，长休 ${rest} 秒...`, pct);
        log('warn', `已投递 ${state.stats.resumed} 个岗位，拟人长休息 ${rest} 秒...`);
        if (!(await interruptibleWait(rest))) break;
      }
    }
  }

  function boot() {
    logEntries = normalizeLogEntries(store.get(K_LOG, []));
    buildPanel();
    loadStats();
    refreshStats();
    log('dim', `--- 页面就绪 ${location.pathname}${location.search.slice(0, 60)} ---`);
    log('ok', `JobHunter 前程无忧(51job) 油猴版 v${VERSION} 已加载`);

    window.__JH51__ = {
      version: VERSION,
      get cfg() { return cfg; },
      get state() { return state; },
      get records() { return records; },
      get logs() { return logEntries; },
      findCards, parseCard, scoreJob, buildTasks, mergedFilter, diagnosePage, loadRunState, pickResumeItem, applyOnCard, goNextPageInPlace, detectCurrentPage,
    };

    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('显示 / 重置 51job JobHunter 面板', () => {
        const host = document.getElementById('jh51-host');
        if (host) host.style.display = '';
        else buildPanel();
        uiState.collapsed = false;
        clampPanelPosition(Math.max(16, window.innerWidth - 464), 68);
        saveUiState();
        if (ui.body) ui.body.classList.remove('collapsed');
      });
    }

    const pendingRun = loadRunState();
    if (pendingRun && isSearchPage()) {
      const t = pendingRun.tasks[pendingRun.taskIndex];
      const lbl = t ? `「${t.keyword || '当前页'} · ${t.city || '全国'}」第 ${pendingRun.page} 页` : '后续任务';
      setStatus('跨页续跑', 'running', `检测到未完成任务，1.2 秒后自动续跑 ${lbl}...`, 5);
      log('ok', `检测到跨页续跑游标（任务 ${pendingRun.taskIndex + 1}/${pendingRun.tasks.length}：${lbl}），自动继续执行...`, true);
      setTimeout(() => { if (!state.running && !state.stopFlag && loadRunState()) runLoop(); }, 1200);
    }

    window.addEventListener('beforeunload', () => { flushLogsNow(); saveStats(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
