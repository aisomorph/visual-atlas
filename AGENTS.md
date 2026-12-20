# Visual Atlas · Agent 协作指引

本仓库是用户个人的「视觉图鉴」（风格库 `S-` / 动效库 `M-` / 版式库 `L-` / Motion Prompt `MP-`），同时托管在 GitHub Pages。

## 目录结构
- `index.html`、`assets/`：纯静态前端（无框架、无构建依赖）
- `entries/<style|motion|layout>/<ID>-<slug>/`：用户收录的每条素材（含 `entry.json`、`demo.html`、`refs/`）
- `collections/motion-prompt.json` + `vendor/motion-prompt/`：MIT 许可导入的 264 条标准名称库
- `scripts/new-entry.mjs`：新建条目脚本
- `scripts/build.mjs`：校验并生成 `library.json` 与 `library.tsv`
- `skill/visual-atlas/SKILL.md`：完整的入库与调用操作手册

## 操作前必读
执行任何「收录新素材」或「调用素材做视频」任务前，请先阅读 `skill/visual-atlas/SKILL.md`，严格遵守：
1. 风格与动效分离（动效类 `M-` 必须白模化）；涉及真实系统界面或产品演示时，严禁脑补不存在的系统功能。
2. 每条自录素材的 `demo.html` 必须是 `render(t)` 纯函数、960×540、无缝循环、零外部依赖。
3. 每次新增或修改条目后，必须运行 `node scripts/build.mjs` 重新生成 `library.json` 和 `library.tsv` 再提交推送。
