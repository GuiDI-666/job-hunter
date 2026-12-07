# Changelog

All notable changes to **JobHunter** are documented in this file.

## [v2.3.0] - 2026-12-07

### Added
- 正式发布 **JobHunter 三平台纯油猴脚本套件**，统一覆盖 **BOSS直聘**、**前程无忧 (51job)** 与 **智联招聘**。
- 为三份 `.user.js` 补全标准 Tampermonkey 元信息（`@homepageURL`、`@supportURL`、`@updateURL`、`@downloadURL`、`@license MIT`），支持从 GitHub Raw 一键安装与自动更新。
- 新增零外部依赖的 Node.js 自动化测试套件（`tests/userscript.test.mjs`）与 GitHub Actions CI 门禁（`.github/workflows/ci.yml`）。
- 完善开源工程文档：`README.md`、`LICENSE`（MIT）、`CONTRIBUTING.md`、`SECURITY.md` 与 GitHub Issue 模板。

### Highlights
- **求职方向 1 对 1 绑定**：支持切换方向即跑当前方向（默认）与勾选「轮询全部已启用方向」两种模式；支持「分开逐个搜索 / 合并一起搜索」开关及中英文分隔符解析。
- **四层防错发简历匹配**：忽略空格、标点、日期后缀与 `.pdf`/`.docx` 扩展名差异，支持精确相等 → 最短子串 → 多词全命中 → 唯一高置信单字笔误容错，存在歧义时严格取消并列出弹窗可选清单。
- **前程无忧深度适配**：支持 Vue SPA 原地翻页（下一页按钮 + 数字页码兜底）、class 无关定位「选择需要同步发送的附件简历」弹窗并过滤嵌套「设为默认投递」干扰项、自动点击「发送」并识别关闭「投递成功」二维码弹窗。
- **全链路拟人化节律**：逐卡平滑滚入视野扫视、可配阅读停留时间、弹窗操作停顿、翻页缓冲、失败/跳过冷却与周期性长休息。
- **三平台 JSON 一键配置互通**：任意平台导出配置 JSON，粘贴至另两个平台即可同步全部求职方向与规则。
