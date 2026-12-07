# Contributing to JobHunter

感谢你对 **JobHunter** 的关注与贡献！欢迎提交 Bug 反馈、招聘平台改版选择器适配、文档改进与新特性建议。

## 开发环境

本项目仅依赖 **Node.js >= 18**（用于语法校验与内置测试运行器），无需安装任何第三方 npm 依赖：

```bash
git clone https://github.com/GuiDI-666/job-hunter.git
cd job-hunter
npm run lint
npm test
```

## 招聘平台前端改版适配指南

各招聘平台 DOM 结构可能不定期微调，适配时建议遵循以下原则：

1. **多选择器回退**：在对应 `.user.js` 顶部的 `SEL` 常量中追加新选择器，保留旧选择器作为回退，避免破坏灰度旧版页面。
2. **优先内容与结构特征**：对于易混淆的弹窗或按钮，优先结合可见性、语义文案与相邻结构定位，减少对脆弱哈希 class 的强依赖。
3. **坚持合规边界**：**不接受任何验证码绕过、滑块自动破解、反风控特征伪造或未授权抓取接口的 PR**。
4. **保持三平台配置互通**：修改 `DEFAULT_CFG` 字段时，确保导出/导入的 JSON 结构在三个脚本间保持向后兼容。

## 提交规范

- 请使用 Conventional Commits 风格提交（如 `fix(51job): 适配新版职位卡片选择器`、`feat(boss): 增加聊天筛选选项`、`docs: 更新常见问题`）。
- 提交 PR 前请确保 `npm run lint` 与 `npm test` 全部通过。
- 请勿在代码、测试样例或提交信息中包含个人姓名、手机号、邮箱、Cookie、Token 或本地导出记录文件（`*.local.json`、`*.csv`）。
