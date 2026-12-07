# JobHunter 油猴脚本三平台套件（v2.3.0）

统一在**你日常使用的真实浏览器**内运行，无需 Playwright / CDP 调试协议，三平台共享一致的悬浮面板、筛选引擎、拟人节律与 **JSON 一键配置互通**。

## 三平台脚本清单与一键安装

| 平台 | 脚本文件 | 一键安装 | 主题色 | 生效网址 | 核心能力 |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **BOSS直聘** | [`job-hunter.user.js`](job-hunter.user.js) | [安装](https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter.user.js) | 青绿色 | `www.zhipin.com/web/geek/*` | 左右分栏 JD 读取、自动打招呼、严选附件简历、聊天中心回复巡检补发、跨页续跑 |
| **前程无忧 (51job)** | [`job-hunter-51job.user.js`](job-hunter-51job.user.js) | [安装](https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter-51job.user.js) | 暖橙色 | `we.51job.com/*`、`jobs.51job.com/*` | `sensorsdata` 解析、Vue SPA 原地翻页、附件简历同步弹窗自动选发与投递成功弹窗关闭、可选纯列表快速模式 |
| **智联招聘** | [`job-hunter-zhilian.user.js`](job-hunter-zhilian.user.js) | [安装](https://raw.githubusercontent.com/GuiDI-666/job-hunter/main/userscript/job-hunter-zhilian.user.js) | 科技蓝 | `www.zhaopin.com/jobs/*`、`i.zhaopin.com/im*` | 新版左右分栏读取、`.a-attachment-select` 附件简历严选投递、后台标签页自动发 IM 打招呼、无限滚动续跑 |

## 三平台一键同步配置（只需配一次）

1. 在任意一个平台脚本的 **「方向与筛选」** 配好求职方向、搜索词、城市/经验/学历芯片、JD 匹配词、排除词与简历名；
2. 切到 **「公司与节律」** 标签页，点击 **「导出配置 JSON」**（自动复制到剪贴板）；
3. 打开另两个平台页面，切到 **「公司与节律」** 点击 **「导入配置 JSON」** 粘贴即可完成同步。

## 合规与安全边界

- 全部数据仅保存在本机浏览器的 `GM_setValue` / `sessionStorage`，不连接任何远程后端；
- 绝不包含任何验证码绕过逻辑，遇登录过期或安全验证自动停止并提醒人工处理。
