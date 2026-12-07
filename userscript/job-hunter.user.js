// ==UserScript==
// @name         JobHunter · BOSS直聘全功能版
// @namespace    https://github.com/GuiDI-666/job-hunter
// @version      2.3.0
// @description  在真实浏览器内完成 BOSS直聘求职方向独立配置、跨页自动续跑、左右分栏 JD 抓取与评分、工商核验、自动打招呼、按方向严选发简历、回复巡检与持久化诊断日志
// @author       GuiDi (https://github.com/GuiDI-666)
// @license      MIT
// @homepageURL  https://github.com/GuiDI-666/job-hunter
// @supportURL   https://github.com/GuiDI-666/job-hunter/issues
// @updateURL    https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter.user.js
// @downloadURL  https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter.user.js
// @match        https://www.zhipin.com/web/geek/*
// @match        https://www.zhipin.com/job_detail/*
// @match        https://www.zhipin.com/c*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  if (window.__JH_BOSS_LOADED__) return;
  window.__JH_BOSS_LOADED__ = true;

  // ============================================================
  // 常量与选择器配置
  // ============================================================

  const VERSION = '2.3.0';
  const K_CFG = 'jh2_cfg';
  const K_SEEN = 'jh2_seen';
  const K_DAILY = 'jh2_daily';
  const K_RECORDS = 'jh2_records';
  const K_LOG = 'jh2_log';
  const K_RUN = 'jh2_run_state';
  const K_UI = 'jh2_ui_state';
  const S_RUN = 'jh2_run';
  const S_STATS = 'jh2_stats';
  const K_PENDING_CHAT = 'jh2_pending_chat';

  const SEL = {
    // 岗位卡片（兼容新版左右分栏 .job-card-box 与旧版 li.job-card-wrapper）
    cards: [
      'li.job-card-wrapper',
      'li.job-card-box',
      '.rec-job-list li.job-card-box',
      '.job-list-box li.job-card-wrapper',
      '.job-card-box',
      '.search-job-result li.job-card-wrapper',
    ],
    title: [
      '.job-name',
      '.job-title .job-name',
      'a.job-card-left .job-name',
      '.job-title',
    ],
    link: [
      'a.job-name',
      'a.job-card-left',
      'a[href*="/job_detail/"]',
    ],
    salary: [
      '.job-salary',
      '.salary',
    ],
    company: [
      '.boss-name',
      '.company-name a',
      '.company-name',
      '.boss-name-company',
    ],
    city: [
      '.company-location',
      '.job-area',
      '.job-area-wrapper .job-area',
    ],
    tags: [
      '.tag-list li',
      '.job-info .tag-list li',
      '.job-card-footer .tag-list li',
    ],
    hr: [
      '.boss-info',
      '.info-public',
      '.boss-name',
    ],
    hrActive: [
      '.boss-online-tag',
      '.boss-active-time',
      '.online-tag',
      '.boss-info-attr',
    ],
    // 新版左右分栏右侧详情容器
    splitDetailRoot: [
      '.job-detail-box',
      '.job-detail-wrapper',
      '.job-detail-container',
    ],
    splitDetailTitle: [
      '.job-detail-box .job-name',
      '.job-detail-header .job-name',
      '.job-detail-box .name',
      '.job-detail-wrapper h1',
    ],
    splitDetailJd: [
      '.job-detail-box .desc',
      '.job-detail-body .desc',
      '.job-detail-box .job-sec-text',
      '.job-detail-section .job-sec-text',
    ],
    splitDetailCompany: [
      '.job-detail-box .boss-info-attr',
      '.job-detail-box .company-name',
      '.job-detail-box .sider-company',
    ],
    splitDetailCompanyLink: [
      '.job-detail-box a[href*="/gongsi/"]',
      '.sider-company a[href*="/gongsi/"]',
      '.company-info a[href*="/gongsi/"]',
    ],
    // 独立详情页 JD
    jd: [
      '.job-sec-text',
      '.job-detail-body .desc',
      '.job-detail-section .text',
      '.detail-content .job-sec-text',
      '.desc',
    ],
    detailCompanyLink: [
      '.sider-company a[href*="/gongsi/"]',
      '.company-info a[href*="/gongsi/"]',
      'a[href*="/gongsi/"]',
    ],
    // 立即沟通 / 弹窗 / 聊天输入
    chatBtn: [
      '.job-detail-box a.op-btn-chat',
      '.job-detail-box .op-btn-chat',
      '.job-detail-operate a.op-btn-chat',
      '.job-detail-operate a.btn-startchat',
      'a.op-btn-chat',
      'a.btn-startchat',
      'button.btn-startchat',
      '.op-btn-chat',
    ],
    greetDialog: [
      '.greet-boss-dialog',
      '.dialog-wrap.active',
      '.boss-dialog__wrapper',
    ],
    greetDialogStay: [
      '.greet-boss-dialog .cancel-btn',
      '.greet-boss-dialog a.cancel-btn',
      '.greet-boss-dialog .default-btn',
    ],
    greetDialogContinue: [
      '.greet-boss-dialog .sure-btn',
      '.greet-boss-dialog a.sure-btn',
      '.greet-boss-dialog .btn-sure',
    ],
    chatInput: [
      '#chat-input',
      '.chat-input',
      'div.chat-input[contenteditable="true"]',
      'div[contenteditable="true"].chat-input',
      'textarea.input-area',
      '.dialog-con textarea',
      '.message-controls textarea',
    ],
    sendBtn: [
      'button.btn-send:not(.disabled)',
      'button.btn-send',
      '.send-message',
      '.btn-send',
    ],
    resumeBtn: [
      '.btn-resume',
      'a.btn-resume',
      'span.btn-resume',
      'a[class*="resume"]',
    ],
    resumeItems: [
      '.resume-list li',
      '.attachment-resume-list li',
      '.dialog-container .resume-item',
      '.boss-popup__wrapper .resume-item',
      '.resume-item',
    ],
    resumeConfirm: [
      '.dialog-container button.btn-sure',
      '.dialog-container .btn-sure',
      '.boss-popup__wrapper button.btn-sure',
      '.boss-popup__wrapper .btn-sure',
      'button[class*="sure"]',
      'button[class*="confirm"]',
    ],
    nextPage: [
      '.options-pages a:has(.ui-icon-arrow-right):not(.disabled)',
      '.options-pages a.next:not(.disabled)',
      'a.next:not(.disabled)',
      'button.next:not([disabled])',
    ],
    listScrollBox: [
      '.rec-job-list',
      '.job-list-container',
      '.search-job-result',
    ],
    verify: [
      '.verify-slider',
      '.geetest_widget',
      '.geetest_panel',
      '.page-verify',
      '.verify-container',
      '.nc_wrapper',
    ],
    // 聊天中心巡检
    chatItems: ['.friend-content', '.geek-item', '.chat-user-list li'],
    chatItemHr: ['.name-text', '.friend-name'],
    chatItemCompany: ['.company-name', '.last-msg-company'],
    chatHeaderJob: ['.position-name', '.chat-position-content .job-name'],
    bossMsgs: ['.message-item.item-friend', '.item-friend .text'],
    sentResume: ['.msg-resume', '.message-item.item-myself .text'],
  };

  const CITY_CODES = {
    全国: '100010000', 北京: '101010100', 上海: '101020100', 广州: '101280100', 深圳: '101280600',
    杭州: '101210100', 成都: '101270100', 重庆: '101040100', 南京: '101190100', 武汉: '101200100',
    西安: '101110100', 苏州: '101190400', 天津: '101030100', 长沙: '101250100', 郑州: '101180100',
    厦门: '101230200', 青岛: '101120200', 合肥: '101220100', 宁波: '101210400', 无锡: '101190200',
    佛山: '101280800', 东莞: '101281600', 济南: '101120100', 福州: '101230100', 大连: '101070200',
    沈阳: '101070100', 珠海: '101280700',
  };

  const QUICK_CITIES = ['成都', '上海', '北京', '深圳', '杭州', '广州', '重庆', '南京', '武汉', '西安', '苏州', '全国'];
  const EXP_OPTIONS = ['经验不限', '在校/应届', '1年以内', '1-3年', '3-5年', '5-10年', '10年以上'];
  const EDU_OPTIONS = ['学历不限', '高中及以下', '中专/中技', '大专', '本科', '硕士', '博士'];

  const EDU_TOKENS = ['博士', '硕士', '本科', '大专', '中专', '中技', '高中', '学历不限', '专科'];
  const EXP_TOKENS = ['应届', '在校', '经验不限', '无需经验', '无经验', '1年以内', '1-3年', '3-5年', '5-10年', '10年以上'];

  function makeDefaultDirection(name) {
    return {
      name: name || '默认求职方向',
      enabled: true,
      searchKeywords: '前端工程师',
      splitSearch: true,
      cities: '全国',
      salaryMin: 8,
      salaryMax: 0,
      allowNegotiable: true,
      experienceLevels: '',
      educationLevels: '',
      activeOnly: false,
      activeKeywords: '在线, 刚刚活跃, 今日活跃, 3日内活跃, 本周活跃',
      skipApplied: true,
      sameCompanyDays: 7,
      titleInclude: '',
      titleExclude: '外包, 驻场, 实习, 培训',
      jdKeywords: '',
      jdExclude: '外派, 驻场, 劳务派遣',
      minScore: 60,
      autoGreet: true,
      greeting: '您好，看到贵司在招聘{job_title}岗位，我的业务经验较为契合，希望能进一步沟通，方便的话我可以发一份简历给您参考。',
      autoSendResume: false,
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
      maxPerDay: 40,
      maxPagesPerKeyword: 5,
      minDelay: 5,
      maxDelay: 12,
      readMin: 2,
      readMax: 5,
      restEvery: 10,
      restMin: 45,
      restMax: 120,
    },
    followup: {
      onlyWhenReplied: true,
      maxSendPerCheck: 5,
      fallbackResumeName: '',
      sendNote: '',
    },
  };

  // ============================================================
  // 存储、配置迁移与全局状态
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
      } catch (err) {
        /* 忽略存储受限异常 */
      }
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
    const seenSet = new Set();
    lists.forEach((raw) => {
      splitWords(raw).forEach((w) => {
        const key = w.toLowerCase();
        if (!seenSet.has(key)) {
          seenSet.add(key);
          out.push(w);
        }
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

  function migrateConfig(rawCfg) {
    const saved = rawCfg && typeof rawCfg === 'object' ? rawCfg : {};
    const merged = deepMerge(JSON.parse(JSON.stringify(DEFAULT_CFG)), saved);
    const oldF = saved.filters || {};
    const oldD = saved.delivery || {};

    if (!Array.isArray(merged.directions) || !merged.directions.length) {
      merged.directions = [makeDefaultDirection('默认求职方向')];
    }

    // 平滑迁移 v2.0.x 全局筛选和旧版三段 JD 字段到每个具体方向，确保旧设置零丢失
    merged.directions = merged.directions.map((dir, idx) => {
      const d = Object.assign(makeDefaultDirection(dir && dir.name ? dir.name : `方向${idx + 1}`), dir || {});
      if (saved.schemaVersion !== 2) {
        if (!String(d.searchKeywords || '').trim() && oldF.searchKeywords) d.searchKeywords = oldF.searchKeywords;
        if (!String(d.cities || '').trim() && oldF.cities) d.cities = oldF.cities;
        if (!(Number(d.salaryMin) > 0) && Number(oldF.salaryMin) > 0) d.salaryMin = Number(oldF.salaryMin);
        if (!(Number(d.salaryMax) > 0) && Number(oldF.salaryMax) > 0) d.salaryMax = Number(oldF.salaryMax);
        if (dir && dir.allowNegotiable === undefined && oldF.allowNegotiable !== undefined) d.allowNegotiable = Boolean(oldF.allowNegotiable);
        if (!String(d.experienceLevels || '').trim() && oldF.experienceLevels) d.experienceLevels = oldF.experienceLevels;
        if (!String(d.educationLevels || '').trim() && oldF.educationLevels) d.educationLevels = oldF.educationLevels;
        if (dir && dir.activeOnly === undefined && oldF.activeOnly !== undefined) d.activeOnly = Boolean(oldF.activeOnly);
        if (oldF.activeKeywords && (!dir || !dir.activeKeywords)) d.activeKeywords = oldF.activeKeywords;
        if (dir && dir.skipApplied === undefined && oldF.skipApplied !== undefined) d.skipApplied = Boolean(oldF.skipApplied);
        if (dir && dir.sameCompanyDays === undefined && oldF.sameCompanyDays !== undefined) d.sameCompanyDays = Number(oldF.sameCompanyDays) || 0;
        if (!String(d.titleInclude || '').trim() && oldF.titleInclude) d.titleInclude = oldF.titleInclude;
        if (!String(d.titleExclude || '').trim() && oldF.titleExclude) d.titleExclude = oldF.titleExclude;
        if (!String(d.jdExclude || '').trim() && oldF.jdExclude) d.jdExclude = oldF.jdExclude;
        if (!(Number(d.minScore) > 0) && Number(oldF.minScore) > 0) d.minScore = Number(oldF.minScore);
        if (!String(d.greeting || '').trim() && oldD.defaultGreeting) d.greeting = oldD.defaultGreeting;
        if (!String(d.resumeName || '').trim() && oldD.defaultResumeName) d.resumeName = oldD.defaultResumeName;
      }

      // 合并旧版 jdMust / jdAny / jdBonus 到单一 jdKeywords
      if (!String(d.jdKeywords || '').trim()) {
        d.jdKeywords = uniqueJoin([d.jdMust, d.jdAny, d.jdBonus, oldF.jdMust, oldF.jdAny, oldF.jdBonus]);
      }
      if (d.splitSearch === undefined) d.splitSearch = true;
      return d;
    });

    merged.schemaVersion = 2;
    return merged;
  }

  let cfg = migrateConfig(store.get(K_CFG, null));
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
    progressText: '就绪：点击「开始运行」自动搜索、筛选并执行方向策略',
    progressPct: 0,
    stats: { scanned: 0, matched: 0, greeted: 0, resumed: 0, skipped: 0, failed: 0, dry: 0 },
  };

  // ============================================================
  // 通用工具函数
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
    for (const sel of sels) {
      let list = null;
      try { list = root.querySelectorAll(sel); } catch (err) { list = null; }
      if (list && list.length) {
        const out = Array.from(list)
          .map((el) => (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' '))
          .filter(Boolean);
        if (out.length) return out;
      }
    }
    return [];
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
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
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
      if (!txt || txt.length > 20) continue;
      if (texts.some((t) => txt === t || txt.includes(t)) && visible(node)) return node;
    }
    return null;
  }

  function waitFor(fn, timeoutMs, interval) {
    const step = interval || 280;
    return new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        if (state.stopFlag) {
          resolve(null);
          return;
        }
        let value = null;
        try { value = fn(); } catch (err) { value = null; }
        if (value) {
          resolve(value);
          return;
        }
        if (Date.now() - start >= timeoutMs) {
          resolve(null);
          return;
        }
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

  // ============================================================
  // 业务解析与匹配评分
  // ============================================================

  function parseSalaryK(text) {
    const raw = String(text || '').replace(/\s/g, '');
    if (!raw || /面议|议薪/.test(raw)) return { min: 0, max: 0, negotiable: true };

    let m = raw.match(/(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)万\/年/);
    if (m) {
      return {
        min: Math.round((parseFloat(m[1]) * 10000) / 12 / 1000),
        max: Math.round((parseFloat(m[2]) * 10000) / 12 / 1000),
        negotiable: false,
      };
    }
    m = raw.match(/(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)万/);
    if (m) return { min: parseFloat(m[1]) * 10, max: parseFloat(m[2]) * 10, negotiable: false };
    m = raw.match(/(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)[kK]/);
    if (m) return { min: parseFloat(m[1]), max: parseFloat(m[2]), negotiable: false };
    m = raw.match(/(\d+(?:\.\d+)?)[kK]以上/);
    if (m) return { min: parseFloat(m[1]), max: 999, negotiable: false };
    m = raw.match(/(\d+)-(\d+)元\/天/);
    if (m) {
      return {
        min: Math.round((parseFloat(m[1]) * 22) / 1000),
        max: Math.round((parseFloat(m[2]) * 22) / 1000),
        negotiable: false,
      };
    }
    m = raw.match(/(\d+)-(\d+)元/);
    if (m) {
      return {
        min: Math.round((parseFloat(m[1]) / 1000) * 10) / 10,
        max: Math.round((parseFloat(m[2]) / 1000) * 10) / 10,
        negotiable: false,
      };
    }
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
    if (m) {
      y = parseInt(m[1], 10); mo = parseInt(m[2], 10); d = parseInt(m[3], 10);
    } else {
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

  function parseExpEdu(tags) {
    let exp = '';
    let edu = '';
    for (const tag of tags || []) {
      if (!edu && EDU_TOKENS.some((t) => tag.includes(t))) edu = tag;
      else if (!exp && (EXP_TOKENS.some((t) => tag.includes(t)) || /\d+-\d+年|\d+年以上/.test(tag))) exp = tag;
    }
    return { exp, edu };
  }

  function matchExpOption(jobExp, wantList) {
    if (!wantList.length || !jobExp) return true;
    const raw = jobExp.replace(/\s+/g, '');
    return wantList.some((opt) => {
      if (raw.includes(opt) || opt.includes(raw)) return true;
      if (opt === '经验不限' && /不限|无需经验|无经验/.test(raw)) return true;
      if (opt === '在校/应届' && /在校|应届|实习/.test(raw)) return true;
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
    const idPart = job.jobId ? `id:${job.jobId}` : `${job.company || ''}::${job.title || ''}`;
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
    if (/verify-slider|safe\/verify|security-check|verify\.html|\/web\/user\//i.test(location.pathname + location.search)) {
      return true;
    }
    for (const sel of SEL.verify) {
      if (findVisible(document, [sel])) return true;
    }
    const body = document.body ? (document.body.innerText || '').slice(0, 1200) : '';
    return /请完成安全验证|拖动滑块完成拼图|验证您的身份|您的账号存在异常/.test(body);
  }

  function isJobListPage() {
    return /\/web\/geek\/jobs?\b|\/web\/geek\/job-recommend|\/c\d+/i.test(location.pathname);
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
      activeKeywords: String(d.activeKeywords || '在线, 刚刚活跃, 今日活跃, 3日内活跃, 本周活跃'),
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
      autoSendResume: Boolean(d.autoSendResume),
      companyExclude: String(shared.companyExclude || '').trim(),
      companyMinCapitalWan: Number(shared.companyMinCapitalWan) || 0,
      companyMinYears: Number(shared.companyMinYears) || 0,
      allowMissingCompanyInfo: shared.allowMissingCompanyInfo !== false,
      visitCompanyDetailIfMissing: shared.visitCompanyDetailIfMissing !== false,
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
      // 默认仅运行下拉框当前选中的求职方向，切换方向后立即生效
      indices.push(curIdx);
    } else {
      // 轮询模式：当前方向已启用时优先执行，再依次执行其余已启用方向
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
  // 持久化日志系统（跳转前同步落盘，加载时完整恢复渲染）
  // ============================================================

  let logEntries = [];
  let logFlushTimer = null;

  function normalizeLogEntries(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.slice(-250).map((item) => {
      if (item && typeof item === 'object' && 'msg' in item) return item;
      return { ts: '', level: 'dim', msg: String(item || '') };
    });
  }

  function flushLogsNow() {
    if (logFlushTimer) {
      clearTimeout(logFlushTimer);
      logFlushTimer = null;
    }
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
    const prefix = entry.ts ? `[${entry.ts}] ` : '';
    return `${prefix}${entry.msg}`;
  }

  function renderLogDom() {
    if (!ui.log) return;
    const filter = uiState.logFilter || 'all';
    const frag = document.createDocumentFragment();
    const visibleItems = logEntries.filter((e) => matchesLogFilter(e, filter)).slice(-200);
    if (!visibleItems.length) {
      const empty = document.createElement('div');
      empty.className = 'dim';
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

    // 同步底部迷你日志条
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
  // 悬浮面板 UI（Shadow DOM + 现代交互与无障碍规范）
  // ============================================================

  const ui = { host: null, root: null, panel: null, body: null, log: null, miniLog: null, head: null };
  let autoSaveTimer = null;

  const PANEL_HTML = `
<style>
  :host {
    all: initial;
    color-scheme: light;
    --jh-brand: #0f766e;
    --jh-brand-dark: #115e59;
    --jh-brand-soft: #f0fdfa;
    --jh-bg: #ffffff;
    --jh-surface: #f8fafc;
    --jh-border: #e2e8f0;
    --jh-text: #0f172a;
    --jh-muted: #475569;
    --jh-ok: #15803d;
    --jh-warn: #b45309;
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
    background: linear-gradient(135deg, #0f766e, #0d9488); color: #fff;
  }
  .drag-handle {
    display: flex; align-items: center; gap: 7px; flex: 1; min-width: 0;
    border: 0; background: transparent; color: #fff; padding: 0; text-align: left;
    cursor: grab; touch-action: none; -webkit-user-select: none; user-select: none;
  }
  .drag-handle.dragging { cursor: grabbing; }
  .drag-handle:focus-visible { outline: 2px solid #fff; outline-offset: 2px; border-radius: 4px; }
  .title { font-weight: 700; font-size: 13px; white-space: nowrap; }
  .ver { font-size: 10px; padding: 1px 6px; border-radius: 999px; background: rgba(255,255,255,.2); font-weight: 600; }
  .status-pill {
    font-size: 11px; padding: 2px 8px; border-radius: 999px; font-weight: 600; white-space: nowrap;
    background: rgba(255,255,255,.2); color: #fff;
  }
  .status-pill[data-tone="running"] { background: #dcfce7; color: #14532d; }
  .status-pill[data-tone="paused"] { background: #fef3c7; color: #78350f; }
  .status-pill[data-tone="error"] { background: #fee2e2; color: #7f1d1d; }
  .head-btn {
    border: 0; background: rgba(255,255,255,.18); color: #fff; cursor: pointer;
    border-radius: 6px; padding: 4px 8px; font-size: 11px; font-weight: 600;
  }
  .head-btn:hover { background: rgba(255,255,255,.3); }

  /* 顶部常驻运行控制区 */
  .control-strip {
    padding: 8px 12px; background: var(--jh-surface); border-bottom: 1px solid var(--jh-border);
    display: flex; flex-direction: column; gap: 7px;
  }
  .mode-bar {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 6px 9px; border-radius: 8px; border: 1px solid #fde68a; background: #fffbeb; color: #92400e;
    font-size: 11px; font-weight: 600;
  }
  .mode-bar.live { border-color: #bbf7d0; background: #f0fdf4; color: #166534; }
  .mode-toggle { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; accent-color: var(--jh-brand); }
  .saved-badge { font-size: 10px; color: var(--jh-muted); font-weight: 500; }

  .progress-box {
    display: flex; flex-direction: column; gap: 4px;
    padding: 6px 9px; border-radius: 8px; background: #fff; border: 1px solid var(--jh-border);
  }
  .progress-text { font-size: 11px; color: var(--jh-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .progress-track { height: 4px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .progress-fill { height: 100%; width: 0%; background: var(--jh-brand); transition: width .25s ease; }

  .btns { display: flex; gap: 6px; }
  button.act {
    flex: 1; border: 0; border-radius: 8px; padding: 7px 10px; cursor: pointer;
    font-weight: 600; font-size: 12px; color: #fff; background: var(--jh-brand);
    transition: background .15s ease, opacity .15s ease;
  }
  button.act:hover { background: var(--jh-brand-dark); }
  button.act:disabled { opacity: .45; cursor: not-allowed; }
  button.act.ghost { background: #e2e8f0; color: #1e293b; }
  button.act.ghost:hover { background: #cbd5e1; }
  button.act.warn { background: #dc2626; }
  button.act.warn:hover { background: #b91c1c; }
  button.act.amber { background: #d97706; }
  button.act.amber:hover { background: #b45309; }
  button.act.sm { padding: 4px 8px; font-size: 11px; flex: 0 0 auto; }

  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
  .stat-card {
    background: #fff; border: 1px solid var(--jh-border); border-radius: 7px; padding: 4px 6px;
    display: flex; align-items: baseline; justify-content: space-between; font-size: 11px; color: var(--jh-muted);
  }
  .stat-card b { color: var(--jh-brand); font-size: 13px; }
  .stat-card.ok b { color: var(--jh-ok); }
  .stat-card.err b { color: var(--jh-err); }

  /* 标签栏 */
  .tabs { display: flex; background: #f1f5f9; border-bottom: 1px solid var(--jh-border); }
  .tabs button {
    flex: 1; border: 0; background: transparent; padding: 8px 2px; cursor: pointer;
    color: var(--jh-muted); font-size: 12px; font-weight: 600; border-bottom: 2px solid transparent;
  }
  .tabs button:hover { color: var(--jh-text); }
  .tabs button.active { color: var(--jh-brand); border-bottom-color: var(--jh-brand); background: #fff; }

  /* 主体滚动区域 */
  .body { display: flex; flex-direction: column; min-height: 0; flex: 1; }
  .body.collapsed { display: none; }
  .tab-scroll {
    padding: 10px 12px; overflow-y: auto; flex: 1; min-height: 180px;
    scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
  }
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
  input[type=text]:focus, input[type=number]:focus, textarea:focus, select:focus {
    outline: 2px solid rgba(15, 118, 110, 0.25); border-color: var(--jh-brand);
  }
  textarea { resize: vertical; min-height: 46px; line-height: 1.45; }
  .row2 { display: flex; gap: 6px; align-items: center; margin: 4px 0; min-width: 0; }
  .row2 > label { display: flex; align-items: center; gap: 4px; flex: 1; min-width: 0; font-size: 11px; color: var(--jh-muted); white-space: nowrap; }
  .row2 input[type=number] { flex: 1; min-width: 44px; width: 44px; padding: 4px 6px; }
  .inline-chk { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; font-size: 11px; color: var(--jh-text); accent-color: var(--jh-brand); white-space: nowrap; }

  /* 可勾选芯片组（城市 / 经验 / 学历） */
  .chip-group { display: flex; flex-wrap: wrap; gap: 4px; flex: 1; }
  .chip {
    display: inline-flex; align-items: center; gap: 3px; padding: 2px 7px; border-radius: 999px;
    border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; font-size: 11px; cursor: pointer;
    -webkit-user-select: none; user-select: none;
  }
  .chip input { position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none; }
  .chip:has(:checked) { background: var(--jh-brand-soft); border-color: var(--jh-brand); color: var(--jh-brand-dark); font-weight: 600; }

  .dirbar { display: flex; gap: 5px; align-items: center; margin-bottom: 6px; }
  .dirbar select { flex: 1; font-weight: 600; }

  /* 日志终端 */
  .log-tools { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
  .filter-pill {
    border: 1px solid var(--jh-border); background: #fff; color: var(--jh-muted);
    border-radius: 999px; padding: 3px 9px; font-size: 11px; cursor: pointer; font-weight: 600;
  }
  .filter-pill.active { background: var(--jh-brand); border-color: var(--jh-brand); color: #fff; }
  .log {
    height: 280px; overflow-y: auto; background: #0f172a; color: #e2e8f0; border-radius: 9px;
    padding: 8px 10px; font-family: Consolas, "Cascadia Mono", monospace; font-size: 11px;
    line-height: 1.55; white-space: pre-wrap; word-break: break-word;
    scrollbar-color: #475569 #1e293b;
  }
  .log-line.ok { color: #4ade80; }
  .log-line.warn { color: #fbbf24; }
  .log-line.err { color: #f87171; }
  .log-line.dim { color: #94a3b8; }
  .log-line.info { color: #e2e8f0; }

  /* 底部单行实时状态日志条 */
  .footer-bar {
    padding: 6px 12px; background: #0f172a; color: #cbd5e1; border-top: 1px solid #1e293b;
    display: flex; align-items: center; gap: 8px;
  }
  .mini-log {
    flex: 1; font-family: Consolas, monospace; font-size: 11px; white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis; cursor: pointer;
  }
  .mini-log.ok { color: #4ade80; }
  .mini-log.warn { color: #fbbf24; }
  .mini-log.err { color: #f87171; }
  .mini-log.dim { color: #94a3b8; }

  /* 记录表格 */
  .scroll { max-height: 260px; overflow: auto; border: 1px solid var(--jh-border); border-radius: 8px; scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track); }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border-bottom: 1px solid #eef2f7; padding: 5px 6px; text-align: left; vertical-align: top; }
  th { position: sticky; top: 0; background: #f8fafc; color: var(--jh-muted); font-weight: 700; }
  tr:hover td { background: #f8fafc; }
  .badge { display: inline-block; padding: 1px 6px; border-radius: 999px; font-size: 10px; font-weight: 600; background: #e2e8f0; color: #334155; }
  .badge.ok { background: #dcfce7; color: #166534; }
  .badge.dry { background: #fef3c7; color: #92400e; }
  .badge.err { background: #fee2e2; color: #991b1b; }

  .hint { color: var(--jh-muted); font-size: 11px; line-height: 1.45; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }
</style>
<div class="panel" id="jh-panel">
  <div class="head" id="jh-head">
    <button type="button" class="drag-handle" id="jh-drag" aria-label="拖动 JobHunter 面板，可使用方向键移动">
      <span class="title">JobHunter · BOSS直聘</span>
      <span class="ver">v${VERSION}</span>
    </button>
    <span class="status-pill" id="jh-status-pill" data-tone="idle">空闲待命</span>
    <button type="button" class="head-btn" id="jh-dock" title="停靠左侧/右侧">停靠</button>
    <button type="button" class="head-btn" id="jh-collapse">收起</button>
  </div>
  <div class="sr-only" id="jh-live" aria-live="polite"></div>

  <div class="body" id="jh-body">
    <div class="control-strip">
      <div class="mode-bar" id="jh-mode-bar">
        <label class="mode-toggle">
          <input type="checkbox" id="g-dry">
          <span id="jh-mode-label">试运行预览（仅筛选记录，不发消息/不投简历）</span>
        </label>
        <span class="saved-badge" id="jh-saved-badge">已自动记忆</span>
      </div>

      <div class="progress-box">
        <div class="progress-text" id="jh-progress-text">就绪：点击「开始运行」自动搜索并筛选岗位</div>
        <div class="progress-track"><div class="progress-fill" id="jh-progress-fill"></div></div>
      </div>

      <div class="btns">
        <button type="button" class="act" id="jh-start">开始运行</button>
        <button type="button" class="act amber" id="jh-pause" disabled>暂停</button>
        <button type="button" class="act warn" id="jh-stop" disabled>停止</button>
        <button type="button" class="act ghost sm" id="jh-diag" title="检查当前页面岗位识别状态">页面自检</button>
      </div>

      <div class="stats">
        <div class="stat-card"><span>扫描</span><b id="st-scan">0</b></div>
        <div class="stat-card ok"><span>命中</span><b id="st-match">0</b></div>
        <div class="stat-card ok"><span>打招呼</span><b id="st-greet">0</b></div>
        <div class="stat-card ok"><span>发简历</span><b id="st-resume">0</b></div>
        <div class="stat-card"><span>跳过</span><b id="st-skip">0</b></div>
        <div class="stat-card err"><span>失败</span><b id="st-fail">0</b></div>
        <div class="stat-card"><span>试运行</span><b id="st-dry">0</b></div>
        <div class="stat-card"><span>今日</span><b id="st-today">0</b></div>
      </div>
    </div>

    <div class="tabs" id="jh-tabs" role="tablist">
      <button type="button" role="tab" data-tab="dir" class="active">方向与筛选</button>
      <button type="button" role="tab" data-tab="company">公司与节律</button>
      <button type="button" role="tab" data-tab="followup">回复巡检</button>
      <button type="button" role="tab" data-tab="records">投递记录</button>
      <button type="button" role="tab" data-tab="logs">实时日志</button>
    </div>

    <div class="tab-scroll">
      <!-- Tab 1: 求职方向与全部岗位筛选（1对1绑定） -->
      <div class="tabpane active" data-pane="dir">
        <fieldset>
          <legend>① 选择或管理求职方向（各方向独立筛选与投递）</legend>
          <div class="dirbar">
            <select id="d-select" aria-label="选择求职方向"></select>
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
          <div class="field"><span class="lb">方向名称</span><input type="text" id="d-name" placeholder="如 前端开发工程师"></div>
          <div class="field top"><span class="lb">方向搜索词</span><textarea id="d-search" placeholder="多个词用逗号或顿号分隔，如：前端工程师、Vue开发、React开发"></textarea></div>
          <div class="field top">
            <span class="lb">期望城市</span>
            <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
              <div class="chip-group" id="d-city-chips"></div>
              <input type="text" id="d-cities" placeholder="勾选上方快捷城市，也可手动补充其它城市">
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
            <label class="inline-chk"><input type="checkbox" id="d-skip-applied"> 跳过历史已沟通</label>
          </div>
          <div class="row2">
            <label>最低匹配分<input type="number" id="d-min-score" min="0" max="100"></label>
            <label>同司冷却(天)<input type="number" id="d-cooldown" min="0" max="365"></label>
          </div>
          <div class="field"><span class="lb">标题必含词</span><input type="text" id="d-title-inc" placeholder="标题含任一词即可，留空不限"></div>
          <div class="field"><span class="lb">标题排除词</span><input type="text" id="d-title-exc" placeholder="如：外包, 驻场, 实习, 培训"></div>
          <div class="field top"><span class="lb">JD 匹配词</span><textarea id="d-jd-kw" placeholder="命中任一关键词即通过（命中越多得分越高），留空不限"></textarea></div>
          <div class="field"><span class="lb">JD 排除词</span><input type="text" id="d-jd-exc" placeholder="命中即淘汰，如：外派, 大小周"></div>
        </fieldset>

        <fieldset>
          <legend>② 本方向专属话术与附件简历（严格一一对应）</legend>
          <div class="row2">
            <label class="inline-chk"><input type="checkbox" id="d-auto-greet"> 自动打招呼</label>
            <label class="inline-chk"><input type="checkbox" id="d-auto-resume"> 打招呼后自动发附件简历</label>
          </div>
          <div class="field"><span class="lb">附件简历名</span><input type="text" id="d-resume" placeholder="简历名称关键词，如：前端工程师简历（精准匹配防错发）"></div>
          <div class="field top"><span class="lb">专属话术</span><textarea id="d-greeting" style="min-height:64px" placeholder="支持变量：{job_title} {company} {hr_name} {salary} {matched_keywords}"></textarea></div>
        </fieldset>
      </div>

      <!-- Tab 2: 公司工商底线、黑名单与节律限额 -->
      <div class="tabpane" data-pane="company">
        <fieldset>
          <legend>公司工商门槛与黑名单（所有求职方向共享）</legend>
          <div class="row2">
            <label>最低注册资本(万)<input type="number" id="f-capital" min="0"></label>
            <label>最低成立年限(年)<input type="number" id="f-years" min="0"></label>
          </div>
          <div class="row2">
            <label class="inline-chk"><input type="checkbox" id="f-allow-missing"> 工商信息缺失时放行</label>
            <label class="inline-chk"><input type="checkbox" id="f-visit-company"> 缺失时补查公司页</label>
          </div>
          <div class="field top"><span class="lb">公司黑名单</span><textarea id="f-company-exc" placeholder="输入需屏蔽的公司关键词，逗号/顿号或换行分隔"></textarea></div>
        </fieldset>

        <fieldset>
          <legend>拟人节律与安全限额</legend>
          <div class="row2">
            <label>单次上限<input type="number" id="b-max-run" min="1" max="500"></label>
            <label>每日上限<input type="number" id="b-max-day" min="1" max="500"></label>
            <label>每词最多页数<input type="number" id="b-max-pages" min="1" max="30"></label>
          </div>
          <div class="row2">
            <label>岗位间隔(秒)<input type="number" id="b-delay-min" min="1"></label>
            <label>~<input type="number" id="b-delay-max" min="1"></label>
          </div>
          <div class="row2">
            <label>阅读 JD(秒)<input type="number" id="b-read-min" min="0"></label>
            <label>~<input type="number" id="b-read-max" min="0"></label>
          </div>
          <div class="row2">
            <label>每 N 岗长休<input type="number" id="b-rest-every" min="0"></label>
            <label>休息(秒)<input type="number" id="b-rest-min" min="0"></label>
            <label>~<input type="number" id="b-rest-max" min="0"></label>
          </div>
          <div class="field top"><span class="lb">兜底话术</span><textarea id="g-greeting" style="min-height:48px"></textarea></div>
          <div class="field"><span class="lb">兜底简历名</span><input type="text" id="g-resume" placeholder="方向未填简历名时兜底"></div>
          <div class="btns" style="margin-top:6px;">
            <button type="button" class="act ghost sm" id="cfg-export">导出配置 JSON</button>
            <button type="button" class="act ghost sm" id="cfg-import">导入配置 JSON</button>
          </div>
          <div class="hint" style="margin-top:4px;">支持与 前程无忧(51job) / 智联招聘 油猴脚本一键互通求职方向与筛选配置。</div>
        </fieldset>
      </div>

      <!-- Tab 3: 回复巡检补发 -->
      <div class="tabpane" data-pane="followup">
        <fieldset>
          <legend>BOSS 聊天中心回复巡检与按方向补发简历</legend>
          <div class="row2">
            <label class="inline-chk"><input type="checkbox" id="u-only-replied"> 仅在 BOSS 已回复时补发</label>
            <label>单次最多补发<input type="number" id="u-max-send" min="1" max="50"></label>
          </div>
          <div class="field"><span class="lb">兜底简历名</span><input type="text" id="u-fallback" placeholder="历史未匹配到方向时使用，留空则跳过防错发"></div>
          <div class="field"><span class="lb">发送附言</span><input type="text" id="u-note" placeholder="发完简历后自动补一句，可留空"></div>
          <div class="btns" style="margin-top:6px;">
            <button type="button" class="act" id="u-check">立即巡检当前聊天页</button>
            <button type="button" class="act ghost sm" id="u-goto-chat">打开聊天中心</button>
          </div>
          <div class="hint" style="margin-top:6px;">逐条检查聊天列表：识别对方已回复且尚未发送附件简历的会话，根据历史打招呼记录自动匹配对应求职方向的简历名并严格匹配补发。</div>
        </fieldset>
      </div>

      <!-- Tab 4: 投递记录 -->
      <div class="tabpane" data-pane="records">
        <div class="row2">
          <input type="text" id="r-search" placeholder="筛选岗位 / 公司 / 方向...">
          <select id="r-status" style="flex:0 0 108px">
            <option value="all">全部状态</option>
            <option value="greeted">已打招呼/投递</option>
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

      <!-- Tab 5: 持久化诊断日志 -->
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
        <div class="hint">日志已自动持久化，跨页跳转后保留完整上下文；遇到滑块或安全验证会自动暂停，不做绕过。</div>
      </div>
    </div>

    <div class="footer-bar">
      <span class="mini-log dim" id="jh-mini-log" title="点击切换到实时日志页">JobHunter 就绪</span>
    </div>
  </div>
</div>`;

  function saveUiState() {
    store.set(K_UI, uiState);
  }

  function persist(showSaved) {
    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }
    store.set(K_CFG, cfg);
    if (showSaved !== false && ui.root) {
      const badge = ui.root.getElementById('jh-saved-badge');
      if (badge) badge.textContent = `已保存 ${nowTime()}`;
    }
  }

  function refreshReadySummary() {
    if (state.running) return;
    const tasks = buildTasks();
    const runAll = Boolean(cfg.delivery && cfg.delivery.runAllDirections);
    if (!tasks.length) {
      state.progressText = '就绪：当前没有可执行的求职方向，请检查方向配置';
    } else if (!runAll) {
      const dir = currentDirObj();
      const mode = dir.splitSearch !== false ? '分搜' : '合搜';
      state.progressText = `就绪：当前方向【${dir.name || '未命名方向'}】｜${tasks.length} 组搜索（${mode}）`;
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

  function updateStatusUI() {
    if (!ui.root) return;
    const pill = ui.root.getElementById('jh-status-pill');
    if (pill) {
      pill.textContent = state.statusText;
      pill.setAttribute('data-tone', state.statusTone || 'idle');
    }
    const pText = ui.root.getElementById('jh-progress-text');
    if (pText) pText.textContent = state.progressText;
    const pFill = ui.root.getElementById('jh-progress-fill');
    if (pFill) pFill.style.width = `${Math.max(0, Math.min(100, state.progressPct || 0))}%`;

    const btnStart = ui.root.getElementById('jh-start');
    const btnPause = ui.root.getElementById('jh-pause');
    const btnStop = ui.root.getElementById('jh-stop');
    if (btnStart) {
      btnStart.disabled = state.running;
      btnStart.textContent = cfg.delivery.dryRun ? '开始试运行' : '开始正式运行';
    }
    if (btnPause) {
      btnPause.disabled = !state.running;
      btnPause.textContent = state.paused ? '继续' : '暂停';
    }
    if (btnStop) btnStop.disabled = !state.running;

    const modeBar = ui.root.getElementById('jh-mode-bar');
    const modeLabel = ui.root.getElementById('jh-mode-label');
    if (modeBar && modeLabel) {
      const live = !cfg.delivery.dryRun;
      modeBar.classList.toggle('live', live);
      modeLabel.textContent = live
        ? '正式执行模式（匹配后将真实打招呼 / 发简历）'
        : '试运行预览模式（仅筛选记录，不发消息/不投简历）';
    }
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
    ui.root.querySelectorAll('#jh-tabs button').forEach((b) => {
      const active = b.getAttribute('data-tab') === tabName;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    ui.root.querySelectorAll('.tabpane').forEach((p) => {
      p.classList.toggle('active', p.getAttribute('data-pane') === tabName);
    });
    if (tabName === 'records') renderRecords();
    if (tabName === 'logs') renderLogDom();
  }

  function buildChips(container, options, onChange) {
    if (!container) return;
    container.innerHTML = options
      .map((opt) => `<label class="chip"><input type="checkbox" value="${escapeHtml(opt)}"><span>${escapeHtml(opt)}</span></label>`)
      .join('');
    container.addEventListener('change', onChange);
  }

  function syncChipsFromString(container, rawStr) {
    if (!container) return;
    const set = new Set(splitWords(rawStr));
    container.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.checked = set.has(cb.value);
    });
  }

  function readChipsAsList(container) {
    if (!container) return [];
    return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map((cb) => cb.value);
  }

  function clampPanelPosition(left, top) {
    if (!ui.host || !ui.panel) return;
    const w = ui.panel.offsetWidth || 448;
    const h = ui.panel.offsetHeight || 120;
    const maxLeft = Math.max(8, window.innerWidth - w - 8);
    const maxTop = Math.max(8, window.innerHeight - Math.min(h, 140) - 8);
    const clampedLeft = Math.max(8, Math.min(left, maxLeft));
    const clampedTop = Math.max(8, Math.min(top, maxTop));
    ui.host.style.right = 'auto';
    ui.host.style.left = `${clampedLeft}px`;
    ui.host.style.top = `${clampedTop}px`;
    uiState.left = clampedLeft;
    uiState.top = clampedTop;
  }

  function announceMove(msg) {
    const live = ui.root && ui.root.getElementById('jh-live');
    if (!live) return;
    live.textContent = msg;
    setTimeout(() => { if (live.textContent === msg) live.textContent = ''; }, 1000);
  }

  function setupDragging(dragHandle) {
    let offsetX = 0;
    let offsetY = 0;
    let moved = false;

    dragHandle.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const rect = ui.host.getBoundingClientRect();
      offsetX = ev.clientX - rect.left;
      offsetY = ev.clientY - rect.top;
      moved = false;
      try { dragHandle.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    });

    dragHandle.addEventListener('pointermove', (ev) => {
      if (!dragHandle.hasPointerCapture || !dragHandle.hasPointerCapture(ev.pointerId)) return;
      dragHandle.classList.add('dragging');
      moved = true;
      clampPanelPosition(ev.clientX - offsetX, ev.clientY - offsetY);
    });

    dragHandle.addEventListener('lostpointercapture', () => {
      dragHandle.classList.remove('dragging');
      if (moved) saveUiState();
    });

    dragHandle.addEventListener('keydown', (ev) => {
      const step = 18;
      const rect = ui.host.getBoundingClientRect();
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); clampPanelPosition(rect.left - step, rect.top); saveUiState(); announceMove('面板左移'); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); clampPanelPosition(rect.left + step, rect.top); saveUiState(); announceMove('面板右移'); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); clampPanelPosition(rect.left, rect.top - step); saveUiState(); announceMove('面板上移'); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); clampPanelPosition(rect.left, rect.top + step); saveUiState(); announceMove('面板下移'); }
    });

    window.addEventListener('resize', () => {
      if (uiState.left != null && uiState.top != null) {
        clampPanelPosition(uiState.left, uiState.top);
      }
    });
  }

  function buildPanel() {
    if (document.getElementById('jh2-host')) return;
    const host = document.createElement('div');
    host.id = 'jh2-host';
    host.style.cssText = 'position:fixed;z-index:2147483647;top:68px;right:16px;';
    document.documentElement.appendChild(host);

    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = PANEL_HTML;

    ui.host = host;
    ui.root = root;
    ui.panel = root.getElementById('jh-panel');
    ui.body = root.getElementById('jh-body');
    ui.log = root.getElementById('jh-log');
    ui.miniLog = root.getElementById('jh-mini-log');
    ui.head = root.getElementById('jh-head');

    // 恢复上次拖动位置与收起状态
    if (uiState.left != null && uiState.top != null) {
      clampPanelPosition(uiState.left, uiState.top);
    }
    if (uiState.collapsed) {
      ui.body.classList.add('collapsed');
      root.getElementById('jh-collapse').textContent = '展开';
    }

    root.getElementById('jh-collapse').addEventListener('click', (ev) => {
      const collapsed = ui.body.classList.toggle('collapsed');
      ev.target.textContent = collapsed ? '展开' : '收起';
      uiState.collapsed = collapsed;
      saveUiState();
    });

    root.getElementById('jh-dock').addEventListener('click', () => {
      const rect = host.getBoundingClientRect();
      const dockLeft = rect.left > window.innerWidth / 2;
      clampPanelPosition(dockLeft ? 16 : window.innerWidth - (ui.panel.offsetWidth || 448) - 16, Math.max(64, rect.top));
      saveUiState();
      announceMove(dockLeft ? '面板已停靠左侧' : '面板已停靠右侧');
    });

    setupDragging(root.getElementById('jh-drag'));

    root.getElementById('jh-tabs').addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-tab]');
      if (!btn) return;
      switchTab(btn.getAttribute('data-tab'));
    });

    ui.miniLog.addEventListener('click', () => switchTab('logs'));

    // 构建可勾选芯片（城市 / 经验 / 学历）
    buildChips(root.getElementById('d-city-chips'), QUICK_CITIES, () => {
      const dir = currentDirObj();
      if (!dir) return;
      const custom = splitWords(dir.cities).filter((c) => !QUICK_CITIES.includes(c));
      const picked = readChipsAsList(root.getElementById('d-city-chips'));
      dir.cities = uniqueJoin([picked.join(','), custom.join(',')]);
      root.getElementById('d-cities').value = dir.cities;
      persist();
    });

    buildChips(root.getElementById('d-exp-chips'), EXP_OPTIONS, () => {
      const dir = currentDirObj();
      if (!dir) return;
      dir.experienceLevels = readChipsAsList(root.getElementById('d-exp-chips')).join(', ');
      persist();
    });

    buildChips(root.getElementById('d-edu-chips'), EDU_OPTIONS, () => {
      const dir = currentDirObj();
      if (!dir) return;
      dir.educationLevels = readChipsAsList(root.getElementById('d-edu-chips')).join(', ');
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

  function currentDirObj() {
    if (!cfg.directions.length) cfg.directions.push(makeDefaultDirection('默认求职方向'));
    if (uiState.currentDir >= cfg.directions.length || uiState.currentDir < 0) uiState.currentDir = 0;
    return cfg.directions[uiState.currentDir];
  }

  const GLOBAL_FIELDS = {
    'f-company-exc': ['filters', 'companyExclude', 'text'],
    'f-capital': ['filters', 'companyMinCapitalWan', 'number'],
    'f-years': ['filters', 'companyMinYears', 'number'],
    'g-greeting': ['delivery', 'defaultGreeting', 'text'],
    'g-resume': ['delivery', 'defaultResumeName', 'text'],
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
    'u-max-send': ['followup', 'maxSendPerCheck', 'number'],
    'u-fallback': ['followup', 'fallbackResumeName', 'text'],
    'u-note': ['followup', 'sendNote', 'text'],
  };

  const GLOBAL_CHECKS = {
    'f-allow-missing': ['filters', 'allowMissingCompanyInfo'],
    'f-visit-company': ['filters', 'visitCompanyDetailIfMissing'],
    'g-dry': ['delivery', 'dryRun'],
    'd-run-all': ['delivery', 'runAllDirections'],
    'u-only-replied': ['followup', 'onlyWhenReplied'],
  };

  let clearConfirmTimer = null;
  let resetSeenConfirmTimer = null;

  function bindAll() {
    const r = ui.root;

    Object.entries(GLOBAL_FIELDS).forEach(([id, [group, key, type]]) => {
      const el = r.getElementById(id);
      if (!el) return;
      const sync = (immediate) => {
        cfg[group][key] = type === 'number' ? Number(el.value) || 0 : el.value;
        if (immediate) persist();
        else schedulePersist();
      };
      el.addEventListener('input', () => sync(false));
      el.addEventListener('change', () => sync(true));
    });

    Object.entries(GLOBAL_CHECKS).forEach(([id, [group, key]]) => {
      const el = r.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        cfg[group][key] = el.checked;
        persist();
        if (id === 'g-dry') updateStatusUI();
        if (id === 'd-run-all') refreshReadySummary();
      });
    });

    // 方向编辑字段（input + change 双绑定，避免输入未失焦直接点开始丢数据）
    const dirTextMap = {
      'd-name': 'name',
      'd-search': 'searchKeywords',
      'd-cities': 'cities',
      'd-title-inc': 'titleInclude',
      'd-title-exc': 'titleExclude',
      'd-jd-kw': 'jdKeywords',
      'd-jd-exc': 'jdExclude',
      'd-greeting': 'greeting',
      'd-resume': 'resumeName',
    };
    Object.entries(dirTextMap).forEach(([id, key]) => {
      const el = r.getElementById(id);
      if (!el) return;
      const sync = (immediate) => {
        const dir = currentDirObj();
        dir[key] = el.value;
        if (key === 'cities') syncChipsFromString(r.getElementById('d-city-chips'), dir.cities);
        if (immediate) {
          persist();
          if (key === 'name' || key === 'searchKeywords') renderDirections();
          if (key === 'cities') refreshReadySummary();
        } else {
          schedulePersist();
          if (key === 'name' || key === 'searchKeywords' || key === 'cities') refreshReadySummary();
        }
      };
      el.addEventListener('input', () => sync(false));
      el.addEventListener('change', () => sync(true));
    });

    const dirNumMap = { 'd-sal-min': 'salaryMin', 'd-sal-max': 'salaryMax', 'd-min-score': 'minScore', 'd-cooldown': 'sameCompanyDays' };
    Object.entries(dirNumMap).forEach(([id, key]) => {
      const el = r.getElementById(id);
      if (!el) return;
      const sync = (immediate) => {
        currentDirObj()[key] = Number(el.value) || 0;
        if (immediate) persist();
        else schedulePersist();
      };
      el.addEventListener('input', () => sync(false));
      el.addEventListener('change', () => sync(true));
    });

    const dirCheckMap = {
      'd-enabled': 'enabled',
      'd-split-search': 'splitSearch',
      'd-negotiable': 'allowNegotiable',
      'd-active': 'activeOnly',
      'd-skip-applied': 'skipApplied',
      'd-auto-greet': 'autoGreet',
      'd-auto-resume': 'autoSendResume',
    };
    Object.entries(dirCheckMap).forEach(([id, key]) => {
      const el = r.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        currentDirObj()[key] = el.checked;
        persist();
        if (key === 'enabled' || key === 'splitSearch') renderDirections();
      });
    });

    // 方向增删复制切换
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
    r.getElementById('d-add').addEventListener('click', () => {
      cfg.directions.push(makeDefaultDirection(`求职方向${cfg.directions.length + 1}`));
      uiState.currentDir = cfg.directions.length - 1;
      persist();
      saveUiState();
      renderDirections();
      log('ok', `已新增求职方向：${currentDirObj().name}`);
    });
    r.getElementById('d-dup').addEventListener('click', () => {
      const copy = JSON.parse(JSON.stringify(currentDirObj()));
      copy.name = `${copy.name} (副本)`;
      cfg.directions.push(copy);
      uiState.currentDir = cfg.directions.length - 1;
      persist();
      saveUiState();
      renderDirections();
      log('ok', `已复制求职方向：${copy.name}`);
    });
    r.getElementById('d-del').addEventListener('click', () => {
      if (cfg.directions.length <= 1) {
        log('warn', '至少保留一个求职方向。');
        return;
      }
      const removed = currentDirObj().name;
      cfg.directions.splice(uiState.currentDir, 1);
      uiState.currentDir = 0;
      persist();
      saveUiState();
      renderDirections();
      log('warn', `已删除求职方向：${removed}`);
    });

    // 控制按钮
    r.getElementById('jh-start').addEventListener('click', startRun);
    r.getElementById('jh-pause').addEventListener('click', () => {
      if (!state.running) return;
      state.paused = !state.paused;
      setStatus(state.paused ? '已暂停' : '运行中', state.paused ? 'paused' : 'running');
      log('warn', state.paused ? '任务已暂停，再次点击「继续」恢复执行' : '任务已恢复继续执行');
    });
    r.getElementById('jh-stop').addEventListener('click', () => {
      state.stopFlag = true;
      state.paused = false;
      state.navigating = false;
      clearRunState();
      setStatus('正在停止', 'paused', '已发送停止指令，正在安全退出...');
      log('warn', '已手动停止任务，并清除跨页续跑游标。', true);
    });
    r.getElementById('jh-diag').addEventListener('click', runDiagnostics);

    // 跨平台配置 JSON 一键导出 / 导入（与 51job / 智联油猴脚本互通）
    r.getElementById('cfg-export').addEventListener('click', async () => {
      const payload = JSON.stringify({ directions: cfg.directions, filters: cfg.filters, behavior: cfg.behavior, delivery: cfg.delivery }, null, 2);
      try {
        await navigator.clipboard.writeText(payload);
        log('ok', '配置 JSON 已复制到剪贴板，可直接粘贴导入到 51job / 智联脚本！');
      } catch (err) {
        window.prompt('复制以下配置 JSON：', payload);
      }
    });
    r.getElementById('cfg-import').addEventListener('click', () => {
      const raw = window.prompt('请粘贴从 BOSS / 51job / 智联导出的配置 JSON：');
      if (!raw || !raw.trim()) return;
      try {
        cfg = migrateConfig(deepMerge(cfg, JSON.parse(raw)));
        persist();
        loadGlobalForm();
        renderDirections();
        updateStatusUI();
        log('ok', `已成功导入配置（共 ${cfg.directions.length} 个求职方向）！`);
      } catch (err) {
        log('err', `配置 JSON 格式无效：${err && err.message ? err.message : err}`);
      }
    });

    // 回复巡检
    r.getElementById('u-check').addEventListener('click', runFollowup);
    r.getElementById('u-goto-chat').addEventListener('click', () => {
      location.href = 'https://www.zhipin.com/web/geek/chat';
    });

    // 记录筛选与清理（二次点击确认，无打断 alert）
    const rSearch = r.getElementById('r-search');
    const rStatus = r.getElementById('r-status');
    rSearch.value = uiState.recSearch || '';
    rStatus.value = uiState.recStatus || 'all';
    rSearch.addEventListener('input', () => { uiState.recSearch = rSearch.value; saveUiState(); renderRecords(); });
    rStatus.addEventListener('change', () => { uiState.recStatus = rStatus.value; saveUiState(); renderRecords(); });
    r.getElementById('r-export').addEventListener('click', exportCsv);

    const btnClearRec = r.getElementById('r-clear');
    btnClearRec.addEventListener('click', () => {
      if (btnClearRec.dataset.armed !== '1') {
        btnClearRec.dataset.armed = '1';
        btnClearRec.textContent = '确认清空?';
        clearConfirmTimer = setTimeout(() => { btnClearRec.dataset.armed = ''; btnClearRec.textContent = '清空记录'; }, 3500);
        return;
      }
      clearTimeout(clearConfirmTimer);
      btnClearRec.dataset.armed = '';
      btnClearRec.textContent = '清空记录';
      records = [];
      store.set(K_RECORDS, records);
      renderRecords();
      log('ok', '已清空全部投递记录。');
    });

    const btnResetSeen = r.getElementById('r-reset-seen');
    btnResetSeen.addEventListener('click', () => {
      if (btnResetSeen.dataset.armed !== '1') {
        btnResetSeen.dataset.armed = '1';
        btnResetSeen.textContent = '确认重置?';
        resetSeenConfirmTimer = setTimeout(() => { btnResetSeen.dataset.armed = ''; btnResetSeen.textContent = '清空去重'; }, 3500);
        return;
      }
      clearTimeout(resetSeenConfirmTimer);
      btnResetSeen.dataset.armed = '';
      btnResetSeen.textContent = '清空去重';
      seen = {};
      store.set(K_SEEN, seen);
      log('ok', '已重置岗位与公司冷却去重记录。');
    });

    // 日志过滤、复制、清空
    r.querySelectorAll('[data-log-filter]').forEach((btn) => {
      const val = btn.getAttribute('data-log-filter');
      btn.classList.toggle('active', val === (uiState.logFilter || 'all'));
      btn.addEventListener('click', () => {
        uiState.logFilter = val;
        saveUiState();
        r.querySelectorAll('[data-log-filter]').forEach((b) => b.classList.toggle('active', b === btn));
        renderLogDom();
      });
    });

    r.getElementById('log-copy').addEventListener('click', async () => {
      const dump = [
        `=== JobHunter v${VERSION} 诊断日志 ===`,
        `页面：${location.href}`,
        `自检：${diagnosePage()}`,
        ...logEntries.map(formatLogLine),
      ].join('\n');
      try {
        await navigator.clipboard.writeText(dump);
        log('ok', `已复制 ${logEntries.length} 条日志与页面诊断到剪贴板。`);
      } catch (err) {
        log('warn', '剪贴板复制受限，请直接选中日志框内容复制。');
      }
    });

    r.getElementById('log-clear').addEventListener('click', () => {
      logEntries = [];
      flushLogsNow();
      renderLogDom();
      log('dim', '已清空日志。');
    });
  }

  function loadGlobalForm() {
    const r = ui.root;
    Object.entries(GLOBAL_FIELDS).forEach(([id, [group, key]]) => {
      const el = r.getElementById(id);
      if (el) el.value = cfg[group][key] == null ? '' : cfg[group][key];
    });
    Object.entries(GLOBAL_CHECKS).forEach(([id, [group, key]]) => {
      const el = r.getElementById(id);
      if (el) el.checked = Boolean(cfg[group][key]);
    });
  }

  function renderDirections() {
    const sel = ui.root && ui.root.getElementById('d-select');
    if (!sel) return;
    sel.innerHTML = cfg.directions
      .map((d, i) => {
        const kwCnt = splitWords(d.searchKeywords).length;
        const mode = d.splitSearch !== false ? '分搜' : '合搜';
        return `<option value="${i}">${d.enabled ? '● ' : '○ '}${escapeHtml(d.name || `方向${i + 1}`)} [${kwCnt}词·${mode}]</option>`;
      })
      .join('');
    if (uiState.currentDir >= cfg.directions.length) uiState.currentDir = 0;
    sel.value = String(uiState.currentDir || 0);
    loadDirectionForm();
    refreshReadySummary();
  }

  function loadDirectionForm() {
    const dir = currentDirObj();
    const r = ui.root;
    if (!r || !dir) return;
    const setVal = (id, val) => { const el = r.getElementById(id); if (el) el.value = val == null ? '' : val; };
    const setChk = (id, val) => { const el = r.getElementById(id); if (el) el.checked = Boolean(val); };
    setVal('d-name', dir.name);
    setVal('d-search', dir.searchKeywords);
    setVal('d-cities', dir.cities);
    setVal('d-sal-min', dir.salaryMin);
    setVal('d-sal-max', dir.salaryMax);
    setVal('d-min-score', dir.minScore);
    setVal('d-cooldown', dir.sameCompanyDays);
    setVal('d-title-inc', dir.titleInclude);
    setVal('d-title-exc', dir.titleExclude);
    setVal('d-jd-kw', dir.jdKeywords);
    setVal('d-jd-exc', dir.jdExclude);
    setVal('d-greeting', dir.greeting);
    setVal('d-resume', dir.resumeName);
    setChk('d-enabled', dir.enabled);
    setChk('d-split-search', dir.splitSearch !== false);
    setChk('d-negotiable', dir.allowNegotiable !== false);
    setChk('d-active', dir.activeOnly);
    setChk('d-skip-applied', dir.skipApplied !== false);
    setChk('d-auto-greet', dir.autoGreet !== false);
    setChk('d-auto-resume', dir.autoSendResume);

    syncChipsFromString(r.getElementById('d-city-chips'), dir.cities);
    syncChipsFromString(r.getElementById('d-exp-chips'), dir.experienceLevels);
    syncChipsFromString(r.getElementById('d-edu-chips'), dir.educationLevels);
  }

  function refreshStats() {
    if (!ui.root) return;
    const s = state.stats;
    const set = (id, val) => { const el = ui.root.getElementById(id); if (el) el.textContent = String(val); };
    set('st-scan', s.scanned);
    set('st-match', s.matched);
    set('st-greet', s.greeted);
    set('st-resume', s.resumed);
    set('st-skip', s.skipped);
    set('st-fail', s.failed);
    set('st-dry', s.dry);
    set('st-today', todayCount());
    saveStats();
  }

  function saveStats() {
    try { sessionStorage.setItem(S_STATS, JSON.stringify(state.stats)); } catch (err) { /* ignore */ }
    store.set('jh2_stats_persist', state.stats);
  }

  function loadStats() {
    try {
      const raw = sessionStorage.getItem(S_STATS);
      if (raw) { state.stats = Object.assign(state.stats, JSON.parse(raw)); return; }
    } catch (err) { /* ignore */ }
    const persisted = store.get('jh2_stats_persist', null);
    if (persisted && typeof persisted === 'object') {
      state.stats = Object.assign(state.stats, persisted);
    }
  }

  // ============================================================
  // 记录与 CSV 导出
  // ============================================================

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
      if (st === 'greeted' && !/已打招呼|已补发/.test(r.status || '')) return false;
      if (st === 'dry' && !/试运行/.test(r.status || '')) return false;
      if (st === 'failed' && !/失败/.test(r.status || '')) return false;
      if (q) {
        const hay = `${r.title || ''} ${r.company || ''} ${r.direction || ''} ${r.status || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const rows = filtered.slice(-200).reverse();
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:14px;">暂无匹配的记录</td></tr>';
    } else {
      tbody.innerHTML = rows.map((r) => {
        const statusStr = r.status || '';
        const badgeCls = /失败/.test(statusStr) ? 'err' : /试运行/.test(statusStr) ? 'dry' : /已打招呼|已补发/.test(statusStr) ? 'ok' : '';
        const titleCell = r.url
          ? `<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener" style="color:#0f766e;text-decoration:none;font-weight:600">${escapeHtml(r.title || '')}</a>`
          : `<b>${escapeHtml(r.title || '')}</b>`;
        const tip = escapeHtml(`薪资: ${r.salary || '未知'}\n命中词: ${r.matched || '无'}\n简历: ${r.resume || '默认'}\n话术: ${r.greeting || ''}`);
        return `<tr title="${tip}">
          <td style="white-space:nowrap;color:#64748b">${escapeHtml((r.time || '').slice(5, 16))}</td>
          <td>${titleCell}<div style="color:#64748b;font-size:10px">${escapeHtml(r.company || '')}</div></td>
          <td>${escapeHtml(r.direction || '')}</td>
          <td><b>${r.score == null ? '' : r.score}</b></td>
          <td><span class="badge ${badgeCls}">${escapeHtml(statusStr)}</span></td>
        </tr>`;
      }).join('');
    }
    const cnt = ui.root.getElementById('r-count');
    if (cnt) cnt.textContent = `显示 ${rows.length} 条 / 符合 ${filtered.length} 条 / 总计 ${records.length} 条`;
  }

  function exportCsv() {
    if (!records.length) {
      log('warn', '暂无记录可导出。');
      return;
    }
    const headers = ['时间', '平台', '岗位', '公司', '城市', '薪资', '匹配分', '命中词', '求职方向', '状态', '话术', '简历', '链接'];
    const rows = records.map((r) => [
      r.time, r.platform || 'boss', r.title, r.company, r.city, r.salary,
      r.score, r.matched, r.direction, r.status, r.greeting, r.resume, r.url,
    ]);
    const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map((row) => row.map(esc).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `job-hunter-boss-${todayKey()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 3000);
    log('ok', `已导出 ${records.length} 条记录到 CSV。`);
  }

  // ============================================================
  // 岗位卡片解析、高亮与左右分栏/详情页抓取
  // ============================================================

  function findCards() {
    for (const sel of SEL.cards) {
      const list = document.querySelectorAll(sel);
      if (list && list.length) {
        const visibleCards = Array.from(list).filter((el) => visible(el));
        if (visibleCards.length) return visibleCards;
      }
    }
    // 兜底：通过职位详情链接反推卡片容器
    const links = Array.from(document.querySelectorAll('a[href*="/job_detail/"]'));
    const found = new Set();
    for (const link of links) {
      if (!visible(link)) continue;
      let node = link;
      for (let depth = 0; depth < 6 && node; depth += 1) {
        const cls = typeof node.className === 'string' ? node.className : '';
        if (node.tagName === 'LI' || /job-card|job-item|card-wrapper|job-list-item/i.test(cls)) {
          found.add(node);
          break;
        }
        node = node.parentElement;
      }
    }
    return Array.from(found);
  }

  function diagnosePage() {
    const cards = findCards().length;
    const links = document.querySelectorAll('a[href*="/job_detail/"]').length;
    const splitRoot = Boolean(findVisible(document, SEL.splitDetailRoot));
    const chatBtn = findVisible(document, SEL.chatBtn);
    const isLogin = location.pathname.includes('/web/user/') ||
      Boolean(document.querySelector('.login-dialog-wrapper, .boss-login-dialog'));
    const run = loadRunState();
    const runInfo = run ? `续跑游标=任务${run.taskIndex + 1}/${run.tasks.length}第${run.page}页` : '无续跑游标';
    return `路径=${location.pathname}${location.search.slice(0, 40)}｜卡片=${cards}｜详情链=${links}｜分栏=${splitRoot ? '是' : '否'}｜沟通按钮=${chatBtn ? (chatBtn.innerText || '').trim() : '无'}｜登录弹窗=${isLogin ? '有' : '无'}｜${runInfo}`;
  }

  function runDiagnostics() {
    switchTab('logs');
    log('info', `页面自检：${diagnosePage()}`);
    const cards = findCards();
    if (cards.length) {
      const job = parseCard(cards[0]);
      log('ok', `首卡解析：${job ? `${job.title} @ ${job.company || '未知公司'}｜${job.salary || '薪资未知'}｜${job.city || '城市未知'}｜经验:${job.exp || '-'}｜学历:${job.edu || '-'}` : '解析失败'}`);
    } else {
      log('warn', '当前页面未识别到任何岗位卡片，请确认已登录 BOSS直聘 并停留在职位搜索/推荐页。');
    }
  }

  function parseCard(card) {
    if (!card) return null;
    let title = textOf(card, SEL.title);
    let company = textOf(card, SEL.company);
    let href = attrOf(card, SEL.link, 'href');

    if (!title || !href) {
      const link = card.querySelector('a[href*="/job_detail/"]') || card.closest('a[href*="/job_detail/"]');
      if (link) {
        if (!href) href = link.getAttribute('href') || '';
        if (!title) title = (link.innerText || link.textContent || '').trim().split('\n')[0].trim();
      }
    }
    if (!company) {
      const el = card.querySelector('[class*="company"], .boss-name, .company-name');
      if (el) company = (el.innerText || '').trim().split('\n')[0].trim();
    }
    if (!title) return null;

    const tags = allTexts(card, SEL.tags);
    const expEdu = parseExpEdu(tags);
    let absHref = '';
    try {
      absHref = href ? new URL(href, location.origin || location.href).href : '';
    } catch (err) {
      absHref = href || '';
    }

    let jobId = '';
    const idMatch = absHref.match(/\/job_detail\/([^.?/]+)\.html/i);
    if (idMatch) jobId = idMatch[1];
    if (!jobId) jobId = card.getAttribute('data-jobid') || card.getAttribute('ka') || '';

    return {
      jobId,
      title,
      company,
      href: absHref,
      salary: textOf(card, SEL.salary),
      city: textOf(card, SEL.city),
      tags,
      exp: expEdu.exp,
      edu: expEdu.edu,
      hr: textOf(card, SEL.hr),
      hrActive: textOf(card, SEL.hrActive),
      el: card,
    };
  }

  let highlightedCard = null;
  function highlightCard(card) {
    if (highlightedCard && highlightedCard !== card) {
      highlightedCard.style.outline = '';
      highlightedCard.style.outlineOffset = '';
    }
    highlightedCard = card || null;
    if (card) {
      card.style.outline = '2px solid #0f766e';
      card.style.outlineOffset = '2px';
      try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) { /* ignore */ }
    }
  }

  async function fetchHtml(url) {
    try {
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) return null;
      const html = await res.text();
      if (/请完成安全验证|verify-slider|security-check/i.test(html.slice(0, 3000))) return null;
      return new DOMParser().parseFromString(html, 'text/html');
    } catch (err) {
      return null;
    }
  }

  function extractBusinessFromText(text) {
    let capitalWan = null;
    let ageYears = null;
    const capMatch = String(text || '').match(/注册资[本金][\s:：]*([^\n]{0,40})/);
    if (capMatch) capitalWan = parseCapitalWan(capMatch[1]);
    const estMatch = String(text || '').match(/(?:成立时间|成立日期|创立时间)[\s:：]*([^\n]{0,30})/);
    if (estMatch) ageYears = parseAgeYears(estMatch[1]);
    return { capitalWan, ageYears };
  }

  async function loadSplitViewDetail(job) {
    const splitRoot = findVisible(document, SEL.splitDetailRoot);
    if (!splitRoot) return null;

    // 优先点击卡片标题区域（避免误点公司链接导致跳转）
    const clickTarget =
      job.el.querySelector('.job-title, .job-card-left, .job-info') || job.el;
    // 阻止 <a> 默认新标签跳转仅在分栏页本身由 Vue 接管点击时不需要额外拦截，优先点容器本身
    const safeTarget = clickTarget.tagName === 'A' ? job.el : clickTarget;
    safeTarget.click();

    const normTitle = (job.title || '').trim().slice(0, 10);
    await waitFor(() => {
      const curTitle = textOf(document, SEL.splitDetailTitle);
      const curJd = textOf(document, SEL.splitDetailJd);
      return (curTitle && normTitle && curTitle.includes(normTitle) && curJd) ? true : null;
    }, 4500, 220);
    await sleep(rand(300, 600));

    const jd = textOf(document, SEL.splitDetailJd);
    const active = textOf(splitRoot, SEL.hrActive);
    if (active) job.hrActive = active;
    const detailHr = textOf(splitRoot, ['.boss-info-attr', '.name', '.job-boss-info .name']);
    if (detailHr && !job.hr) job.hr = detailHr;
    if (!job.company) {
      const compTxt = textOf(document, SEL.splitDetailCompany);
      if (compTxt) job.company = compTxt.split(/[·\s]/)[0].trim();
    }
    const bus = extractBusinessFromText(splitRoot.innerText || '');
    const companyLink = attrOf(document, SEL.splitDetailCompanyLink, 'href');
    return { jd, capitalWan: bus.capitalWan, ageYears: bus.ageYears, companyLink, fromSplit: true };
  }

  async function fetchDetail(job, filter) {
    // 1. 优先通过 BOSS 左右分栏点击自然加载 JD（不触发额外 fetch 风控）
    let detail = await loadSplitViewDetail(job);
    let jd = detail ? detail.jd : '';
    let capitalWan = detail ? detail.capitalWan : null;
    let ageYears = detail ? detail.ageYears : null;
    let companyLink = detail ? detail.companyLink : '';

    // 2. 若无分栏或 JD 为空，且有详情链接，回退到 fetchHtml 抓取
    if (!jd && job.href) {
      const doc = await fetchHtml(job.href);
      if (doc) {
        for (const sel of SEL.jd) {
          const el = doc.querySelector(sel);
          if (el && el.textContent && el.textContent.trim()) {
            jd = el.textContent.trim();
            break;
          }
        }
        const bus = extractBusinessFromText(doc.body ? doc.body.textContent || '' : '');
        if (capitalWan == null) capitalWan = bus.capitalWan;
        if (ageYears == null) ageYears = bus.ageYears;
        if (!companyLink) companyLink = attrOf(doc, SEL.detailCompanyLink, 'href');
      }
    }

    // 3. 仅当配置了工商门槛且工商字段缺失时，才请求公司页补全
    const needBusiness = filter.companyMinCapitalWan > 0 || filter.companyMinYears > 0;
    if (needBusiness && (capitalWan == null || ageYears == null) && filter.visitCompanyDetailIfMissing && companyLink) {
      let companyUrl = companyLink;
      try { companyUrl = new URL(companyLink, location.origin || location.href).href; } catch (err) { /* keep */ }
      const companyDoc = await fetchHtml(companyUrl);
      if (companyDoc && companyDoc.body) {
        const bus = extractBusinessFromText(companyDoc.body.textContent || '');
        if (capitalWan == null) capitalWan = bus.capitalWan;
        if (ageYears == null) ageYears = bus.ageYears;
      }
    }

    return { jd, capitalWan, ageYears };
  }

  // ============================================================
  // 初筛与 JD 评分（简化单一 JD 匹配词：命中任一即通过，越多分越高）
  // ============================================================

  function prefilter(job, filter) {
    const title = job.title || '';
    const titleLower = title.toLowerCase();

    const titleInc = splitWords(filter.titleInclude);
    if (titleInc.length && !titleInc.some((w) => titleLower.includes(w.toLowerCase()))) {
      return `标题未命中必含词（${titleInc.join('/')}）`;
    }
    for (const word of splitWords(filter.titleExclude)) {
      if (titleLower.includes(word.toLowerCase())) return `标题含排除词「${word}」`;
    }
    for (const word of splitWords(filter.companyExclude)) {
      if ((job.company || '').toLowerCase().includes(word.toLowerCase())) return `公司命中黑名单「${word}」`;
    }

    const wantCities = splitWords(filter.cities).filter((c) => c !== '全国');
    if (wantCities.length && job.city && !wantCities.some((c) => job.city.includes(c))) {
      return `城市 ${job.city} 不在期望列表`;
    }

    const salary = parseSalaryK(job.salary);
    if (salary.negotiable) {
      if (!filter.allowNegotiable) return '薪资面议且未允许';
    } else {
      if (filter.salaryMax > 0 && salary.min > filter.salaryMax) return `薪资 ${job.salary} 高于上限 ${filter.salaryMax}K`;
      if (filter.salaryMin > 0 && salary.max < filter.salaryMin) return `薪资 ${job.salary} 低于下限 ${filter.salaryMin}K`;
    }

    const wantExp = splitWords(filter.experienceLevels);
    if (!matchExpOption(job.exp, wantExp)) return `经验「${job.exp}」不匹配`;

    const wantEdu = splitWords(filter.educationLevels);
    if (!matchEduOption(job.edu, wantEdu)) return `学历「${job.edu}」不匹配`;

    if (filter.activeOnly) {
      const words = splitWords(filter.activeKeywords);
      const explicitStatus = job.hrActive || '';
      const hasSplitDetail = Boolean(findVisible(document, SEL.splitDetailRoot));
      // 新版左右分栏卡片常不显示 HR 活跃标签，留到点击卡片展开右侧详情后再精确判断，避免误杀
      if (words.length && (explicitStatus || !hasSplitDetail)) {
        const hay = `${explicitStatus} ${job.hr || ''} ${(job.tags || []).join(' ')}`;
        if (!words.some((w) => hay.includes(w))) return 'HR 非活跃状态';
      }
    }

    return '';
  }

  function scoreJob(job, jd, filter) {
    const keywords = splitWords(filter.jdKeywords);
    const neg = splitWords(filter.jdExclude);
    const haystack = `${job.title || ''}\n${(job.tags || []).join(' ')}\n${jd || ''}`.toLowerCase();

    for (const word of neg) {
      if (haystack.includes(word.toLowerCase())) {
        return { pass: false, score: 0, matched: [], reason: `JD 命中排除词「${word}」` };
      }
    }

    const matched = [];
    for (const word of keywords) {
      if (haystack.includes(word.toLowerCase())) matched.push(word);
    }

    if (keywords.length && matched.length === 0) {
      return { pass: false, score: 0, matched: [], reason: 'JD 未命中任何匹配关键词' };
    }

    let score = 60;
    if (keywords.length) {
      const ratio = matched.length / keywords.length;
      score = Math.min(100, Math.round(62 + (matched.length - 1) * 6 + ratio * 18));
    }
    const minScore = Number(filter.minScore || 0);
    return {
      pass: score >= minScore,
      score,
      matched: Array.from(new Set(matched)),
      reason: score >= minScore ? '通过' : `评分 ${score} 低于阈值 ${minScore}`,
    };
  }

  function companyCooling(company, filter) {
    const days = Number(filter.sameCompanyDays || 0);
    if (days <= 0 || !company) return false;
    const last = seen[`company::${company}`];
    return Boolean(last) && Date.now() - last < days * 24 * 3600 * 1000;
  }

  // ============================================================
  // 打招呼与发送附件简历
  // ============================================================

  function setInputValue(el, text) {
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const setter = Object.getOwnPropertyDescriptor(
        el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype,
        'value'
      );
      if (setter && setter.set) setter.set.call(el, text);
      else el.value = text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    el.textContent = text;
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
  }

  function findChatButtonForJob(job) {
    // 1. 优先在左右分栏右侧详情面板查找「立即沟通」
    const splitRoot = findVisible(document, SEL.splitDetailRoot);
    if (splitRoot) {
      const btn = findVisible(splitRoot, SEL.chatBtn) || findByText(splitRoot, ['立即沟通', '继续沟通', '打招呼'], 'a, button');
      if (btn) return btn;
    }
    // 2. 卡片内查找
    if (job && job.el) {
      const btn = findVisible(job.el, SEL.chatBtn) || findByText(job.el, ['立即沟通', '继续沟通', '打招呼'], 'a, button');
      if (btn) return btn;
    }
    // 3. 全局查找可见的沟通主按钮
    return findVisible(document, SEL.chatBtn);
  }

  async function greet(job, text, needCustomOrResume) {
    const btn = findChatButtonForJob(job);
    if (!btn) return { ok: false, reason: '未找到「立即沟通」按钮（请先点击自检核对页面）', doc: null, already: false };

    const btnText = (btn.innerText || '').trim();
    if (/继续沟通|已沟通/.test(btnText)) {
      return { ok: false, already: true, reason: `按钮显示「${btnText}」，已沟通跳过`, doc: null };
    }

    let openedWin = null;
    const originalOpen = window.open;
    window.open = function (...args) {
      openedWin = originalOpen.apply(window, args);
      return openedWin;
    };

    try {
      // 预先写入聊天页接管上下文：若点击「立即沟通」直接整页跳转到 /web/geek/chat，聊天页可无缝补发话术与简历并自动返回继续刷岗
      store.set(K_PENDING_CHAT, {
        ts: Date.now(),
        jobTitle: job.title,
        company: job.company,
        greeting: text,
        resumeName: needCustomOrResume ? (job._resumeName || '') : '',
        returnUrl: location.href,
      });
      btn.click();
      await sleep(rand(900, 1600));

      // 情况 1：出现 BOSS「已向BOSS发送打招呼语」确认弹窗 (.greet-boss-dialog)
      const greetDlg = findVisible(document, SEL.greetDialog);
      if (greetDlg) {
        const dlgInput = findVisible(greetDlg, SEL.chatInput);
        if (dlgInput) {
          setInputValue(dlgInput, text);
          await sleep(rand(400, 800));
          const dlgSend = findVisible(greetDlg, SEL.sendBtn) || findByText(greetDlg, ['发送'], 'button, a');
          if (dlgSend) dlgSend.click();
          await sleep(rand(700, 1200));
          store.set(K_PENDING_CHAT, null);
          return { ok: true, reason: '已发送自定义招呼', doc: document, openedWin };
        }

        // 若弹窗只有「留在此页 / 继续沟通」，且无需发附件简历时直接点「留在此页」保持在搜索页
        const stayBtn = findVisible(greetDlg, SEL.greetDialogStay) || findByText(greetDlg, ['留在此页'], 'a, button');
        if (stayBtn && !needCustomOrResume) {
          stayBtn.click();
          await sleep(rand(400, 800));
          store.set(K_PENDING_CHAT, null);
          return { ok: true, reason: '已发送默认打招呼语（留在此页）', doc: document, openedWin };
        }
        const contBtn = findVisible(greetDlg, SEL.greetDialogContinue) || findByText(greetDlg, ['继续沟通'], 'a, button');
        if (contBtn) {
          contBtn.click();
          await sleep(rand(900, 1600));
        }
      }

      // 情况 2：当前页出现内联聊天输入框
      let doc = document;
      let input = await waitFor(() => findVisible(document, SEL.chatInput), 3500, 250);

      // 情况 3：新窗口打开聊天页
      if (!input && openedWin) {
        const newInput = await waitFor(() => {
          try {
            return openedWin.document ? findVisible(openedWin.document, SEL.chatInput) : null;
          } catch (err) {
            return null;
          }
        }, 6000, 300);
        if (newInput) {
          doc = openedWin.document;
          input = newInput;
        }
      }

      // 情况 4：按钮文字已经变为「继续沟通」且没有输入框 -> 说明 BOSS 已发送默认招呼
      if (!input) {
        store.set(K_PENDING_CHAT, null);
        const afterText = (btn.innerText || '').trim();
        if (/继续沟通|已沟通/.test(afterText)) {
          return { ok: true, reason: '已发起沟通（按钮已变为继续沟通）', doc: document, openedWin };
        }
        return { ok: false, reason: '点击「立即沟通」后未出现聊天输入框或成功反馈', doc: null, openedWin };
      }

      setInputValue(input, text);
      await sleep(rand(450, 900));

      const sendBtn = findVisible(doc, SEL.sendBtn) || findByText(doc, ['发送'], 'button');
      if (sendBtn) sendBtn.click();
      else input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));

      await sleep(rand(800, 1400));
      store.set(K_PENDING_CHAT, null);
      return { ok: true, reason: '已发送打招呼语', doc, openedWin };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err), doc: null, openedWin };
    } finally {
      window.open = originalOpen;
    }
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

  async function sendResume(doc, resumeName, note) {
    const target = doc || document;

    const acceptBtn = findByText(target, ['同意', '同意交换简历'], 'button, a');
    if (acceptBtn) {
      acceptBtn.click();
      await sleep(rand(700, 1400));
    }

    let resumeBtn = findVisible(target, SEL.resumeBtn);
    if (!resumeBtn) resumeBtn = findByText(target, ['发简历', '发送简历'], 'a, button, span');
    if (!resumeBtn) return { ok: false, reason: '未找到「发简历」按钮（可能需等 BOSS 回复后在巡检中补发）' };

    resumeBtn.click();
    await sleep(rand(800, 1500));

    const items = [];
    for (const sel of SEL.resumeItems) {
      const list = target.querySelectorAll(sel);
      if (list && list.length) {
        Array.from(list).filter((el) => visible(el)).forEach((el) => items.push(el));
        if (items.length) break;
      }
    }

    let used = resumeName || '默认简历';
    if (items.length) {
      const resPick = pickResumeItem(items, resumeName, '.resume-name, .attachment-name, .name');
      if (!resPick.picked) {
        const cand = resPick.available.length ? `（当前可选：${resPick.available.join(' / ')}）` : '';
        return { ok: false, reason: `简历列表未找到匹配「${resumeName}」的简历${cand}，为防错发已取消` };
      }
      used = resPick.title || used;
      if (typeof resPick.picked.scrollIntoView === 'function') resPick.picked.scrollIntoView({ block: 'nearest' });
      resPick.picked.click();
      await sleep(rand(400, 900));
    }

    let confirmBtn = findVisible(target, SEL.resumeConfirm);
    if (!confirmBtn) confirmBtn = findByText(target, ['确定', '确认发送', '发送'], 'button, a');
    if (confirmBtn) {
      confirmBtn.click();
      await sleep(rand(800, 1500));
    }

    if (note && String(note).trim()) {
      const input = findVisible(target, SEL.chatInput);
      if (input) {
        setInputValue(input, String(note).trim());
        await sleep(rand(400, 800));
        const sendBtn = findVisible(target, SEL.sendBtn);
        if (sendBtn) sendBtn.click();
        await sleep(rand(500, 1000));
      }
    }

    return { ok: true, reason: `已发送 ${used}` };
  }

  // ============================================================
  // 去重、限额与跨页续跑游标（修复跳转丢失核心 Bug！）
  // ============================================================

  function markSeen(job) {
    seen[fingerprint(job)] = Date.now();
    if (job.company) seen[`company::${job.company}`] = Date.now();
    store.set(K_SEEN, seen);
  }

  function bumpDaily() {
    const key = todayKey();
    daily[key] = (daily[key] || 0) + 1;
    store.set(K_DAILY, daily);
  }

  function todayCount() {
    return daily[todayKey()] || 0;
  }

  function saveRunState(run) {
    run.updatedAt = Date.now();
    try { sessionStorage.setItem(S_RUN, JSON.stringify(run)); } catch (err) { /* ignore */ }
    store.set(K_RUN, run);
  }

  function loadRunState() {
    let run = null;
    try {
      const raw = sessionStorage.getItem(S_RUN);
      if (raw) run = JSON.parse(raw);
    } catch (err) { /* ignore */ }
    if (!run) run = store.get(K_RUN, null);
    if (run && Array.isArray(run.tasks) && run.tasks.length) {
      const age = Date.now() - (run.updatedAt || run.startedAt || 0);
      if (age < 30 * 60 * 1000) return run;
    }
    return null;
  }

  function clearRunState() {
    try { sessionStorage.removeItem(S_RUN); } catch (err) { /* ignore */ }
    store.set(K_RUN, null);
  }

  function searchUrl(keyword, city, page) {
    const code = CITY_CODES[city] || CITY_CODES['全国'];
    const origin = location.hostname.includes('zhipin.com') ? 'https://www.zhipin.com' : location.origin;
    const basePath = location.pathname.includes('/web/geek/jobs') ? '/web/geek/jobs' : '/web/geek/job';
    const params = new URLSearchParams();
    if (keyword) params.set('query', keyword);
    if (code) params.set('city', code);
    if (page && page > 1) params.set('page', String(page));
    return `${origin}${basePath}?${params.toString()}`;
  }

  function currentQuery() {
    try { return (new URLSearchParams(location.search).get('query') || '').trim(); }
    catch (err) { return ''; }
  }

  function currentCityCode() {
    try { return (new URLSearchParams(location.search).get('city') || '').trim(); }
    catch (err) { return ''; }
  }

  function isOnTargetSearch(task) {
    if (!isJobListPage()) return false;
    if (!task.keyword) return true;
    const sameKw = currentQuery().toLowerCase() === task.keyword.trim().toLowerCase();
    const wantCode = CITY_CODES[task.city] || '';
    const curCode = currentCityCode();
    const sameCity = !wantCode || !curCode || wantCode === curCode;
    return sameKw && sameCity;
  }

  /**
   * 关键修复：所有跨页/切换关键词跳转统一走此函数！
   * 1. 设置 state.navigating = true 和 state.endReason = 'paging'，防止 finally 块误清 runState；
   * 2. 同步持久化 runState、stats 与全部日志，确保新页面 100% 接续执行且不丢任何日志。
   */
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
    if (state.running) {
      log('warn', '任务已在运行中。');
      return;
    }
    if (isVerifyPage()) {
      setStatus('需人工验证', 'error', '检测到登录或安全验证页，请手动完成后再点击开始');
      log('err', '当前页面需要登录或安全验证，请先手动处理后再启动。');
      return;
    }

    persist(false);
    const tasks = buildTasks();
    if (!tasks.length) {
      log('err', '没有已启用的求职方向或搜索词，请在「方向与筛选」中勾选启用方向。');
      return;
    }

    state.stats = { scanned: 0, matched: 0, greeted: 0, resumed: 0, skipped: 0, failed: 0, dry: 0 };
    refreshStats();

    const run = {
      tasks,
      taskIndex: 0,
      page: 1,
      startedAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveRunState(run);

    const summary = tasks.map((t) => `${t.dirName}:${t.keyword || '当前页'}(${t.city || '全国'})`).slice(0, 6).join('、');
    const scopeLabel = cfg.delivery.runAllDirections ? '轮询全部已启用方向' : `仅当前方向【${currentDirObj().name}】`;
    log('ok', `任务启动｜${scopeLabel}｜共 ${tasks.length} 组搜索｜模式=${cfg.delivery.dryRun ? '试运行预览' : '正式执行'}｜队列：${summary}`, true);

    const first = tasks[0];
    if (!isJobListPage() || (first.keyword && !isOnTargetSearch(first))) {
      navigateForTask(run, searchUrl(first.keyword, first.city, 1), `跳转到第 1 组搜索「${first.keyword || '默认列表'} · ${first.city || '全国'}」`);
      return;
    }
    runLoop();
  }

  async function tryLoadMoreCards(prevCount) {
    // 尝试滚动职位列表容器或窗口，适配 BOSS 新版无限滚动
    const box = findVisible(document, SEL.listScrollBox);
    if (box && box.scrollHeight > box.clientHeight + 20) {
      box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
    }
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    const grew = await waitFor(() => (findCards().length > prevCount ? findCards() : null), 4200, 350);
    return grew;
  }

  async function runLoop() {
    const run = loadRunState();
    if (!run || !run.tasks || !run.tasks.length) {
      log('warn', '未检测到运行任务游标，请点击「开始运行」。');
      return;
    }

    state.running = true;
    state.stopFlag = false;
    state.paused = false;
    state.navigating = false;
    state.endReason = '';
    loadStats();
    refreshStats();

    const processedOnThisPage = new Set();

    try {
      while (!state.stopFlag) {
        if (isVerifyPage()) {
          setStatus('需人工验证', 'error', '检测到安全验证或登录提示，任务已停止，请手动处理后重新开始');
          log('err', '检测到安全验证/登录拦截，已自动停止（不做任何绕过）。', true);
          state.endReason = 'verify';
          break;
        }

        const task = run.tasks[run.taskIndex];
        if (!task) {
          state.endReason = 'done';
          break;
        }

        const dir = cfg.directions[task.dirIndex] || cfg.directions[0];
        const filter = mergedFilter(dir);
        const taskTag = `[${run.taskIndex + 1}/${run.tasks.length} · ${dir.name}]`;

        // 若当前 URL 与目标任务不一致，先跳转并在新页面无缝续跑
        if (task.keyword && !isOnTargetSearch(task)) {
          navigateForTask(
            run,
            searchUrl(task.keyword, task.city, run.page || 1),
            `${taskTag} 切换搜索「${task.keyword} · ${task.city || '全国'}」第 ${run.page} 页`
          );
          return;
        }

        setStatus('运行中', 'running', `${taskTag} 等待「${task.keyword || '当前页'}」第 ${run.page} 页岗位卡片...`, 10);
        log('info', `${taskTag} 开始处理「${task.keyword || '当前页'}」｜城市 ${task.city || '全国'}｜第 ${run.page} 页`);

        const cards = await waitFor(() => {
          const list = findCards();
          return list.length ? list : null;
        }, 18000, 500);

        if (!cards || !cards.length) {
          log('warn', `${taskTag} 等待岗位卡片超时，诊断：${diagnosePage()}`);
          // 本任务无结果时尝试进入下一组搜索，而不是直接卡死
          run.taskIndex += 1;
          run.page = 1;
          const nextTask = run.tasks[run.taskIndex];
          if (nextTask && !state.stopFlag) {
            navigateForTask(run, searchUrl(nextTask.keyword, nextTask.city, 1), `当前词无卡片，切换下一组「${nextTask.keyword}」`);
            return;
          }
          state.endReason = 'nocard';
          break;
        }

        // 处理当前已渲染且尚未扫描过的卡片（支持无限滚动多轮加载）
        let round = 0;
        const maxPages = Math.max(1, Number(cfg.behavior.maxPagesPerKeyword || 5));
        let pageCards = cards;

        while (!state.stopFlag) {
          round += 1;
          const freshCards = pageCards.filter((c) => {
            const job = parseCard(c);
            const k = job ? fingerprint(job) : '';
            return k && !processedOnThisPage.has(k);
          });

          if (freshCards.length) {
            log('dim', `${taskTag} 第 ${run.page} 页第 ${round} 批发现 ${freshCards.length} 个新岗位卡片`);
            await processCardsBatch(freshCards, dir, filter, processedOnThisPage, taskTag);
          }

          if (state.stopFlag) { state.endReason = 'stop'; break; }
          if (reachedLimits()) { state.endReason = 'limit'; break; }

          // 1) 若存在传统分页的「下一页」按钮，优先翻页续跑
          const nextBtn = findVisible(document, SEL.nextPage);
          if (nextBtn) {
            if (run.page < maxPages) {
              run.page += 1;
              if (task.keyword) {
                navigateForTask(run, searchUrl(task.keyword, task.city, run.page), `${taskTag} 翻到第 ${run.page} 页`);
                return;
              }
              saveRunState(run);
              nextBtn.click();
              await sleep(rand(1500, 2500));
              processedOnThisPage.clear();
              pageCards = findCards();
              continue;
            }
            break;
          }

          // 2) 无传统分页按钮时（BOSS 新版无限滚动），尝试下滑加载更多卡片
          if (round < maxPages) {
            setStatus('运行中', 'running', `${taskTag} 向下滚动加载更多岗位（第 ${round + 1}/${maxPages} 批）...`);
            const moreCards = await tryLoadMoreCards(pageCards.length);
            if (moreCards && moreCards.length > pageCards.length) {
              pageCards = moreCards;
              continue;
            }
          }
          break;
        }

        if (state.stopFlag || state.endReason === 'limit') break;

        // 切换到下一个搜索任务（下一个关键词或下一个城市或下一个方向）
        run.taskIndex += 1;
        run.page = 1;
        const nextTask = run.tasks[run.taskIndex];
        if (nextTask) {
          saveRunState(run);
          if (nextTask.keyword) {
            navigateForTask(
              run,
              searchUrl(nextTask.keyword, nextTask.city, 1),
              `进入下一组搜索 [${run.taskIndex + 1}/${run.tasks.length}]「${nextTask.keyword} · ${nextTask.city || '全国'}」`
            );
            return;
          }
          processedOnThisPage.clear();
          continue;
        }

        state.endReason = 'done';
        break;
      }
    } catch (err) {
      log('err', `运行异常：${err && err.message ? err.message : err}`, true);
      state.endReason = 'error';
    } finally {
      highlightCard(null);
      state.running = false;
      // 只有非跨页跳转结束时才清除游标！
      if (!state.navigating && state.endReason !== 'paging') {
        clearRunState();
        const doneLabel = state.endReason === 'done' ? '已完成'
          : state.endReason === 'limit' ? '已达上限'
          : state.endReason === 'verify' ? '需人工验证'
          : state.endReason === 'stop' ? '已停止'
          : state.endReason === 'error' ? '运行异常' : '已结束';
        const tone = state.endReason === 'verify' || state.endReason === 'error' ? 'error' : 'idle';
        setStatus(
          doneLabel,
          tone,
          `${doneLabel}：扫描 ${state.stats.scanned}｜命中 ${state.stats.matched}｜打招呼 ${state.stats.greeted}｜发简历 ${state.stats.resumed}｜跳过 ${state.stats.skipped}`,
          state.endReason === 'done' ? 100 : state.progressPct
        );
        log(
          'ok',
          `本轮${doneLabel}｜扫描 ${state.stats.scanned}｜命中 ${state.stats.matched}｜打招呼 ${state.stats.greeted}｜发简历 ${state.stats.resumed}｜试运行 ${state.stats.dry}｜跳过 ${state.stats.skipped}｜失败 ${state.stats.failed}`,
          true
        );
      }
    }
  }

  function reachedLimits() {
    const maxRun = Number(cfg.behavior.maxPerRun || 20);
    const maxDay = Number(cfg.behavior.maxPerDay || 40);
    if (state.stats.matched >= maxRun) {
      log('ok', `已达单次命中上限 ${maxRun}，自动停止。`);
      return true;
    }
    if (!cfg.delivery.dryRun && todayCount() >= maxDay) {
      log('ok', `已达每日沟通上限 ${maxDay}，自动停止。`);
      return true;
    }
    return false;
  }

  async function processCardsBatch(cards, dir, filter, processedSet, taskTag) {
    const total = cards.length;
    for (let idx = 0; idx < total; idx += 1) {
      if (state.stopFlag) break;
      while (state.paused && !state.stopFlag) await sleep(400);
      if (state.stopFlag || reachedLimits()) break;
      if (isVerifyPage()) { state.endReason = 'verify'; state.stopFlag = true; break; }

      const card = cards[idx];
      const job = parseCard(card);
      if (!job) continue;

      const fp = fingerprint(job);
      if (processedSet.has(fp)) continue;
      processedSet.add(fp);

      state.stats.scanned += 1;
      const pct = Math.round(((idx + 1) / total) * 100);
      setStatus('运行中', 'running', `${taskTag} (${idx + 1}/${total}) 正在评估：${job.title} @ ${job.company || '未知公司'}`, pct);
      refreshStats();

      // 去重与同公司冷却
      if (filter.skipApplied && seen[fp]) {
        state.stats.skipped += 1;
        log('dim', `跳过（历史已处理）${job.title} @ ${job.company}`);
        refreshStats();
        continue;
      }
      if (companyCooling(job.company, filter)) {
        state.stats.skipped += 1;
        log('dim', `跳过（同公司 ${filter.sameCompanyDays} 天冷却）${job.title} @ ${job.company}`);
        refreshStats();
        continue;
      }

      // 阶段 1：拟人滚动扫视 + 卡片初筛
      highlightCard(card);
      await sleep(rand(320, 760));
      if (state.stopFlag) break;

      const skip = prefilter(job, filter);
      if (skip) {
        state.stats.skipped += 1;
        log('dim', `初筛淘汰（${skip}）${job.title} @ ${job.company}`);
        refreshStats();
        continue;
      }

      // 阶段 2：点击查看 JD（分栏优先）与工商核验
      const detail = await fetchDetail(job, filter);
      if (!detail.jd) log('warn', `JD 内容为空（仍按标题/标签评估）：${job.title}`);

      // 若分栏加载后补全了 HR 活跃状态，再次校验
      if (filter.activeOnly) {
        const words = splitWords(filter.activeKeywords);
        const hay = `${job.hrActive || ''} ${job.hr || ''} ${(job.tags || []).join(' ')}`;
        if (words.length && !words.some((w) => hay.includes(w))) {
          state.stats.skipped += 1;
          log('dim', `详情淘汰（HR 状态「${job.hrActive || '未知'}」不活跃）${job.title}`);
          refreshStats();
          continue;
        }
      }

      const minCapital = filter.companyMinCapitalWan;
      const minYears = filter.companyMinYears;
      if (minCapital > 0 || minYears > 0) {
        const missing = (minCapital > 0 && detail.capitalWan == null) || (minYears > 0 && detail.ageYears == null);
        if (missing && !filter.allowMissingCompanyInfo) {
          state.stats.skipped += 1;
          log('dim', `工商淘汰（信息缺失）${job.title} @ ${job.company}`);
          refreshStats();
          continue;
        }
        if (minCapital > 0 && detail.capitalWan != null && detail.capitalWan < minCapital) {
          state.stats.skipped += 1;
          log('dim', `工商淘汰（注册资本 ${detail.capitalWan}万 < ${minCapital}万）${job.company}`);
          refreshStats();
          continue;
        }
        if (minYears > 0 && detail.ageYears != null && detail.ageYears < minYears) {
          state.stats.skipped += 1;
          log('dim', `工商淘汰（成立 ${detail.ageYears}年 < ${minYears}年）${job.company}`);
          refreshStats();
          continue;
        }
      }

      // 拟人阅读停留
      const readSec = rand(Number(cfg.behavior.readMin || 2), Math.max(Number(cfg.behavior.readMin || 2), Number(cfg.behavior.readMax || 5)));
      if (readSec > 0 && !(await interruptibleWait(readSec))) break;

      // 阶段 3：JD 关键词评分
      const score = scoreJob(job, detail.jd, filter);
      if (!score.pass) {
        state.stats.skipped += 1;
        log('dim', `JD 淘汰（${score.reason}）${job.title} @ ${job.company}`);
        refreshStats();
        continue;
      }

      state.stats.matched += 1;
      refreshStats();

      const greetingText = renderGreeting(filter.greeting, job, score.matched);
      job._resumeName = filter.resumeName;
      const baseRecord = {
        time: new Date().toLocaleString('zh-CN'),
        platform: 'boss',
        title: job.title,
        company: job.company,
        city: job.city,
        salary: job.salary,
        score: score.score,
        matched: score.matched.join('/'),
        direction: dir.name,
        greeting: greetingText,
        resume: filter.resumeName || '',
        url: job.href,
        capital: detail.capitalWan,
        age: detail.ageYears,
      };

      // 试运行预览
      if (cfg.delivery.dryRun) {
        state.stats.dry += 1;
        addRecord(Object.assign(baseRecord, { status: '试运行命中' }));
        log('ok', `[试运行命中 ${score.score}分] ${job.title} @ ${job.company}｜${job.salary}｜命中词: ${score.matched.join('、') || '无'}｜简历: ${filter.resumeName || '默认'}`);
        refreshStats();
        await sleep(rand(350, 750));
        continue;
      }

      if (!filter.autoGreet) {
        markSeen(job);
        addRecord(Object.assign(baseRecord, { status: '仅匹配未打招呼' }));
        log('info', `[仅记录] ${job.title} @ ${job.company}（方向未开启自动打招呼）`);
        continue;
      }

      // 正式执行：打招呼 + 按需发简历
      const g = await greet(job, greetingText, filter.autoSendResume);
      if (g.already) {
        state.stats.skipped += 1;
        markSeen(job);
        log('dim', `跳过（${g.reason}）${job.title} @ ${job.company}`);
        refreshStats();
        continue;
      }
      if (!g.ok) {
        state.stats.failed += 1;
        addRecord(Object.assign(baseRecord, { status: `打招呼失败：${g.reason}` }));
        log('err', `打招呼失败：${job.title} @ ${job.company}｜${g.reason}`);
        refreshStats();
        continue;
      }

      state.stats.greeted += 1;
      bumpDaily();
      markSeen(job);
      log('ok', `已打招呼 [${score.score}分]：${job.title} @ ${job.company}（${g.reason}）`);

      let resumeStatus = '';
      if (filter.autoSendResume) {
        await sleep(rand(800, 1500));
        const r = await sendResume(g.doc, filter.resumeName, cfg.followup.sendNote);
        if (r.ok) {
          state.stats.resumed += 1;
          resumeStatus = `｜${r.reason}`;
          log('ok', `已发简历：${job.title}｜${r.reason}`);
        } else {
          resumeStatus = `｜未发简历：${r.reason}`;
          log('warn', `简历未直接发出：${job.title}｜${r.reason}`);
        }
      }

      if (g.openedWin && !g.openedWin.closed) {
        try { g.openedWin.close(); } catch (err) { /* ignore */ }
      }

      addRecord(Object.assign(baseRecord, { status: `已打招呼${resumeStatus}` }));
      refreshStats();

      // 岗位间拟人间隔
      const minD = Number(cfg.behavior.minDelay || 5);
      const maxD = Math.max(minD, Number(cfg.behavior.maxDelay || 12));
      const delay = rand(minD, maxD);
      setStatus('运行中', 'running', `${taskTag} 拟人间隔 ${delay} 秒后继续下一岗...`, pct);
      log('dim', `等待 ${delay} 秒...`);
      if (!(await interruptibleWait(delay))) break;

      // 周期长休息
      const restEvery = Number(cfg.behavior.restEvery || 0);
      if (restEvery > 0 && state.stats.greeted > 0 && state.stats.greeted % restEvery === 0) {
        const rest = rand(Number(cfg.behavior.restMin || 45), Math.max(Number(cfg.behavior.restMin || 45), Number(cfg.behavior.restMax || 120)));
        setStatus('防风控休息', 'paused', `已沟通 ${state.stats.greeted} 个岗位，模拟人工长休 ${rest} 秒...`, pct);
        log('warn', `已沟通 ${state.stats.greeted} 个岗位，拟人长休息 ${rest} 秒...`);
        if (!(await interruptibleWait(rest))) break;
      }
    }
  }

  // ============================================================
  // 聊天页接管（若点击继续沟通跳转到 /web/geek/chat）与回复巡检
  // ============================================================

  async function handlePendingChatIfNeeded() {
    if (!location.pathname.includes('/web/geek/chat')) return;
    const pending = store.get(K_PENDING_CHAT, null);
    if (!pending || Date.now() - (pending.ts || 0) > 2 * 60 * 1000) return;
    store.set(K_PENDING_CHAT, null);

    log('info', `检测到从岗位跳转至聊天页，准备为「${pending.jobTitle}」补发自定义消息...`);
    const input = await waitFor(() => findVisible(document, SEL.chatInput), 8000, 350);
    if (input && pending.greeting) {
      setInputValue(input, pending.greeting);
      await sleep(rand(500, 900));
      const sendBtn = findVisible(document, SEL.sendBtn);
      if (sendBtn) sendBtn.click();
      await sleep(rand(800, 1400));
      log('ok', `聊天页已发送自定义打招呼语：${pending.jobTitle}`, true);
    }
    if (pending.resumeName) {
      const r = await sendResume(document, pending.resumeName, cfg.followup.sendNote);
      log(r.ok ? 'ok' : 'warn', `聊天页补发简历：${r.reason}`, true);
    }
    if (pending.returnUrl && loadRunState()) {
      log('info', '正在返回职位搜索页继续执行后续任务...', true);
      await sleep(1000);
      location.href = pending.returnUrl;
    }
  }

  async function runFollowup() {
    if (state.running) {
      log('warn', '主任务正在运行，请先停止后再执行回复巡检。');
      return;
    }
    if (!location.pathname.includes('/web/geek/chat')) {
      log('warn', '请先点击「打开聊天中心」进入 BOSS 聊天页后再巡检。');
      return;
    }

    state.running = true;
    state.stopFlag = false;
    setStatus('巡检中', 'running', '正在扫描 BOSS 聊天中心会话回复...', 5);
    log('ok', '开始巡检 BOSS 聊天回复与按方向补发简历...');

    try {
      const items = [];
      for (const sel of SEL.chatItems) {
        const list = document.querySelectorAll(sel);
        if (list && list.length) {
          list.forEach((el) => items.push(el));
          break;
        }
      }
      if (!items.length) {
        log('warn', '未识别到聊天会话列表，请确认已登录并等待列表加载。');
        return;
      }

      const maxSend = Number(cfg.followup.maxSendPerCheck || 5);
      let sent = 0;

      for (let i = 0; i < items.length; i += 1) {
        if (state.stopFlag || sent >= maxSend) break;
        const item = items[i];
        setStatus('巡检中', 'running', `正在检查会话 ${i + 1}/${items.length}...`, Math.round(((i + 1) / items.length) * 100));
        item.click();
        await sleep(rand(900, 1500));

        const hr = textOf(item, SEL.chatItemHr);
        const company = textOf(item, SEL.chatItemCompany);
        const jobTitle = textOf(document, SEL.chatHeaderJob);
        const bossMsgs = allTexts(document, SEL.bossMsgs);
        const sentMarkers = allTexts(document, SEL.sentResume);
        const alreadySent = sentMarkers.some((t) => t.includes('简历') || t.includes('附件'));
        const replied = bossMsgs.length > 0;
        const label = `${jobTitle || '未知岗位'} @ ${company || hr || '未知'}`;

        if (alreadySent) { log('dim', `跳过（已发过简历）${label}`); continue; }
        if (cfg.followup.onlyWhenReplied && !replied) { log('dim', `跳过（对方未回复）${label}`); continue; }

        const resumeName = matchResumeByDirection(company, jobTitle);
        if (!resumeName) { log('warn', `跳过（未匹配到对应方向简历，防错发）${label}`); continue; }

        if (cfg.delivery.dryRun) {
          log('ok', `[试运行] 将补发「${resumeName}」→ ${label}`);
          continue;
        }

        const r = await sendResume(document, resumeName, cfg.followup.sendNote);
        if (r.ok) {
          sent += 1;
          state.stats.resumed += 1;
          refreshStats();
          addRecord({
            time: new Date().toLocaleString('zh-CN'),
            platform: 'boss',
            title: jobTitle,
            company,
            status: `巡检补发：${r.reason}`,
            resume: resumeName,
            direction: '',
          });
          log('ok', `已补发「${resumeName}」→ ${label}`);
        } else {
          log('err', `补发失败：${label}｜${r.reason}`);
        }
        await sleep(rand(1500, 2800));
      }

      log('ok', `巡检结束，本次补发 ${sent} 份简历。`, true);
    } catch (err) {
      log('err', `巡检异常：${err && err.message ? err.message : err}`, true);
    } finally {
      state.running = false;
      setStatus('空闲待命', 'idle', '聊天回复巡检已完成', 100);
    }
  }

  function matchResumeByDirection(company, jobTitle) {
    const list = records.slice().reverse();
    for (const rec of list) {
      if (!rec.resume) continue;
      const sameCompany = company && rec.company && (rec.company.includes(company) || company.includes(rec.company));
      const sameTitle = jobTitle && rec.title && (rec.title.includes(jobTitle) || jobTitle.includes(rec.title));
      if (sameCompany && sameTitle) return rec.resume;
      if (sameCompany && !jobTitle) return rec.resume;
    }
    return cfg.followup.fallbackResumeName || '';
  }

  // ============================================================
  // 启动入口与自动跨页续跑恢复
  // ============================================================

  function boot() {
    logEntries = normalizeLogEntries(store.get(K_LOG, []));
    buildPanel();
    loadStats();
    refreshStats();
    log('dim', `--- 页面就绪 ${location.pathname}${location.search.slice(0, 60)} ---`);
    log('ok', `JobHunter BOSS 油猴版 v${VERSION} 已加载（配置与日志自动持久化）`);

    window.__JH__ = {
      version: VERSION,
      get cfg() { return cfg; },
      get state() { return state; },
      get records() { return records; },
      get logs() { return logEntries; },
      parseSalaryK,
      parseCapitalWan,
      parseAgeYears,
      scoreJob,
      parseCard,
      findCards,
      buildTasks,
      mergedFilter,
      diagnosePage,
      loadRunState,
      pickResumeItem,
    };

    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('显示 / 重置 JobHunter 面板', () => {
        const host = document.getElementById('jh2-host');
        if (host) host.style.display = '';
        else buildPanel();
        uiState.collapsed = false;
        clampPanelPosition(Math.max(16, window.innerWidth - 464), 68);
        saveUiState();
        if (ui.body) ui.body.classList.remove('collapsed');
      });
    }

    // 处理从「继续沟通」跳转过来的聊天页补发
    handlePendingChatIfNeeded();

    // 自动检测并恢复跨页续跑任务
    const pendingRun = loadRunState();
    if (pendingRun && isJobListPage()) {
      const curTask = pendingRun.tasks[pendingRun.taskIndex];
      const label = curTask ? `「${curTask.keyword || '当前页'} · ${curTask.city || '全国'}」第 ${pendingRun.page} 页` : '后续任务';
      setStatus('跨页续跑', 'running', `检测到未完成任务，1.2 秒后自动续跑 ${label}...`, 5);
      log('ok', `检测到跨页续跑游标（任务 ${pendingRun.taskIndex + 1}/${pendingRun.tasks.length}：${label}），自动继续执行...`, true);

      setTimeout(() => {
        if (state.running || state.stopFlag) return;
        if (!loadRunState()) return;
        runLoop();
      }, 1200);
    }

    // 监听页面关闭/刷新前强制刷写日志
    window.addEventListener('beforeunload', () => {
      flushLogsNow();
      saveStats();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
