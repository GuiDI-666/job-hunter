# JobHunter

基于 **Tampermonkey（油猴脚本）** 的轻量化三平台浏览器原生求职辅助套件，统一支持 **BOSS直聘**、**前程无忧 (51job)** 与 **智联招聘**。

[![CI](https://github.com/GuiDI-666/job-hunter/actions/workflows/ci.yml/badge.svg)](https://github.com/GuiDI-666/job-hunter/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/GuiDI-666/job-hunter?style=flat&color=blue)](https://github.com/GuiDI-666/job-hunter/releases)
[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-Userscript%20v2.3.0-00485b)](https://www.tampermonkey.net/)
[![Platforms](https://img.shields.io/badge/Platforms-BOSS%E7%9B%B4%E8%81%98%20%7C%2051job%20%7C%20%E6%99%BA%E8%81%94%E6%8B%9B%E8%81%98-orange)](#%E4%B8%80%E9%94%AE%E5%AE%89%E8%A3%85)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

所有脚本均直接运行在你日常使用的真实浏览器中，**无需 Python、无需 Playwright / CDP 调试协议、零外部服务器依赖**。三平台采用统一的 Shadow DOM 悬浮面板、配置模型、拟人化操作节律与诊断日志，支持 **JSON 一键配置互通**（配好一个平台即可秒同步到另外两个平台）。

> **合规与安全原则**：本项目仅在用户已登录的真实浏览器中模拟正常人工浏览与点击节律，**不包含任何验证码绕过、反风控对抗或账号自动登录逻辑**。遇登录失效或安全验证时自动停止并提醒人工处理；所有数据与配置 100% 存储在本地浏览器，不向任何第三方上传。

---

## 一键安装

1. 先在常用浏览器（Chrome / Edge / Firefox / 360 极速浏览器 X 等）安装 **[Tampermonkey](https://www.tampermonkey.net/)** 扩展；
2. 点击下表中的 **一键安装** 链接，Tampermonkey 会自动弹出安装界面（后续支持自动检测更新）：

| 平台 | 脚本文件 | 一键安装 | 主题色 | 生效网址 | 核心能力 |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **BOSS直聘** | [`job-hunter.user.js`](userscript/job-hunter.user.js) | [点击安装](https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter.user.js) | 青绿色 | `www.zhipin.com/web/geek/*` | 左右分栏 JD 抓取评分、自动打招呼、严选附件简历、聊天回复巡检补发、跨页续跑 |
| **前程无忧 (51job)** | [`job-hunter-51job.user.js`](userscript/job-hunter-51job.user.js) | [点击安装](https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter-51job.user.js) | 暖橙色 | `we.51job.com/*`、`jobs.51job.com/*` | `sensorsdata` 结构化解析、Vue SPA 原地翻页、附件简历同步弹窗自动选发、投递成功弹窗自动关闭、可选纯列表快速模式 |
| **智联招聘** | [`job-hunter-zhilian.user.js`](userscript/job-hunter-zhilian.user.js) | [点击安装](https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter-zhilian.user.js) | 科技蓝 | `www.zhaopin.com/jobs/*`、`i.zhaopin.com/im*` | 新版左右分栏读取、`.a-attachment-select` 附件简历精准投递、后台标签页 IM 自动打招呼、无限滚动续跑 |

> 三个脚本使用完全独立的本地存储命名空间（`jh2_*` / `jh51_*` / `jhzl_*`），可同时安装互不干扰。

---

## 核心特性矩阵

| 能力模块 | 功能详情 |
| :--- | :--- |
| **求职方向 1 对 1 绑定** | 每个求职方向独立配置搜索词、城市/薪资/经验/学历、JD 关键词与排除词、专属打招呼话术及专属附件简历；默认 **「切哪个方向就跑哪个方向」**，也支持一键勾选 **「轮询全部已启用方向」**。 |
| **灵活搜索与中文分隔符** | 搜索词支持 **「分开逐个搜索 / 合并一起搜索」** 开关；全部多词输入框统一兼容中英文逗号、中文顿号、中英文分号、竖线及换行分隔。 |
| **两阶段精准筛选** | 列表初筛（标题必含/排除、公司黑名单、城市芯片、中文多格式月薪、经验与学历芯片、HR 活跃度）+ 详情精筛（单一 **JD 匹配词**命中任一即通过并按命中数计分、JD 排除词、公司注册资本与成立年限工商核验）。 |
| **四层防错发简历匹配** | 自动剥离扩展名（`.pdf`/`.docx`）、日期后缀、空格与常见标点：优先精确相等 → 最短子串包含 → 多词全命中 → 唯一高置信单字笔误容错；存在歧义或未命中时**立即取消并列出弹窗可选简历清单**，绝不跨方向错发。 |
| **全链路拟人化节律** | 逐卡平滑滚入视野扫视停顿、初筛通过后真实执行可配 **阅读停留（秒）**、弹窗选简历/发送/关闭均带随机人工停顿、翻页前后缓冲、单次/每日上限及每 N 岗周期性长休息。 |
| **跨页续跑与可观测性** | 跳转前同步持久化任务游标、统计计数与诊断日志；顶部常驻 **试运行预览 / 正式执行** 模式切换条（试运行不污染已投去重表）；内置 **页面自检**、级别过滤日志一键复制与 UTF-8 CSV 投递记录导出。 |
| **三平台 JSON 配置互通** | 在任意一个平台配好全部求职方向与筛选规则后，切到 **「公司与节律」** 点击 **「导出配置 JSON」**，粘贴到另外两个平台点击 **「导入配置 JSON」** 即可秒级同步。 |

---

## 快速上手

1. **手动登录招聘网站**：先在浏览器中正常登录 BOSS直聘 / 前程无忧 / 智联招聘；
2. **打开搜索页配置方向**：进入对应平台职位搜索页，右上角会自动出现可拖拽的 **JobHunter** 悬浮面板：
   - 在 **「方向与筛选」** 填好搜索词、快捷勾选城市/经验/学历、填写 JD 匹配词与排除词、配置专属话术与附件简历名关键词；
   - 在 **「公司与节律」** 按需调整公司注册资本/成立年限底线、公司黑名单、单次/每日上限、岗位间隔与阅读停留时间；
3. **先试运行预览，再正式执行**：
   - 保持顶部模式条处于 **试运行预览模式**，点击 **「开始试运行」**，在 **「投递记录」** 与 **「实时日志」** 中核对命中岗位是否符合预期；
   - 确认准确后取消勾选「试运行」，点击 **「开始正式运行 / 开始正式投递」** 即可。

---

## 目录结构

```text
job-hunter/
├── .github/
│   ├── ISSUE_TEMPLATE/             # Bug、选择器失效与功能建议模板
│   └── workflows/ci.yml            # GitHub Actions 语法与自动化测试门禁
├── tests/
│   └── userscript.test.mjs         # 零依赖 Node 内置自动化测试套件
├── userscript/
│   ├── README.md                   # 油猴套件使用说明
│   ├── job-hunter.user.js          # BOSS直聘油猴脚本
│   ├── job-hunter-51job.user.js    # 前程无忧 (51job) 油猴脚本
│   └── job-hunter-zhilian.user.js  # 智联招聘油猴脚本
├── CHANGELOG.md                    # 版本更新记录
├── CONTRIBUTING.md                 # 贡献与选择器适配指南
├── LICENSE                         # MIT 开源许可证
├── SECURITY.md                     # 隐私与合规安全说明
├── package.json                    # 零依赖测试与校验脚本入口
└── README.md
```

---

## 本地开发与测试

项目采用纯原生 JavaScript + Node.js 内置测试运行器（**无需 `npm install` 任何第三方依赖**，要求 Node.js >= 18）：

```bash
# 校验三份油猴脚本语法
npm run lint

# 运行全量自动化测试（元信息、方向切换、简历匹配、51job 翻页与弹窗闭环）
npm test
```

---

## 常见问题

<details>
<summary><b>1. 面板不小心拖出屏幕或找不到了怎么办？</b></summary>

点击浏览器右上角 Tampermonkey 图标 → 在当前脚本菜单中点击 **「显示 / 重置 JobHunter 面板」**，面板会立即复位到右上角。
</details>

<details>
<summary><b>2. 招聘网站前端改版后卡片识别为 0 怎么办？</b></summary>

先点击面板右上角 **「页面自检」**，再切到 **「实时日志」** 点 **「复制日志」**，并在 [Issues](https://github.com/GuiDI-666/job-hunter/issues/new/choose) 选择 **「平台选择器失效反馈」** 提交，方便快速跟进适配。
</details>

<details>
<summary><b>3. 前程无忧请求详情页偶发滑动验证怎么办？</b></summary>

在 **「公司与节律」** 勾选 **「仅列表页快速筛选直投（不请求详情页）」**，即可直接在搜索列表页完成初筛与直投，最大程度减少触发验证的概率；若仍触发验证，脚本会自动安全停止等待人工处理。
</details>

---

## 免责声明与许可

- 本项目仅供个人学习浏览器脚本开发与提升个人求职筛选效率使用，请合理控制投递频率，遵守各招聘平台的用户服务协议与相关法律法规；
- 使用本项目产生的一切行为及后果由使用者自行承担；
- 本项目基于 [MIT License](LICENSE) 开源，欢迎 Star、Issue 与 Pull Request。
