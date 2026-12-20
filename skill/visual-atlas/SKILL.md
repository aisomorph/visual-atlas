---
name: visual-atlas
description: 管理并调用用户的个人「视觉图鉴」（风格库 S- / 动效库 M- / 版式库 L- / Motion Prompt MP-）。当用户要求把看到的视频、图片、图文、网页风格复刻并收进视觉图鉴，或在做视频/做设计时按编号、标签或场景从视觉图鉴调用风格、动效、版式时激活。
---

# 个人视觉图鉴（Visual Atlas）操作手册

本技能负责两件事：**① 复刻并收录新素材入库**，**② 做视频/设计时按需检索并调用图鉴中的风格、动效与版式**。

## 图鉴位置
- **本地仓库**：`/Users/zenjay/.gemini/antigravity/scratch/visual-atlas`
- **在线网址**：`https://aisomorph.github.io/visual-atlas/`
- **在线索引（换电脑时直接读取）**：
  - 精简目录（优先读，省上下文）：`https://aisomorph.github.io/visual-atlas/library.tsv`
  - 完整配置：`https://aisomorph.github.io/visual-atlas/library.json`
- **GitHub 仓库**：`https://github.com/aisomorph/visual-atlas`

> 判断规则：先检查本地仓库是否存在；若在另一台电脑上没有本地仓库，直接读取在线 `library.tsv` / `library.json` 与对应样片源码即可调用。如果要入库但本地未克隆，先 `git clone https://github.com/aisomorph/visual-atlas.git`。

---

## 核心原则：风格与动效分离 + 严守产品事实
- **严守真实事实（红线）**：凡是涉及**真实操作系统界面（iOS / Android / macOS）或产品功能演示**，必须 100% 符合真实系统交互与产品实际行为，**严禁脑补不存在的系统弹窗、灵动岛提示或设置按钮**；若从 GitHub 开源库导入，必须保留原版代码与真实组件，注明来源与许可。
- **风格库 `S-xxx`**：只管**外观**（配色、字体、纹理、光影、圆角、材质）。
- **动效库 `M-xxx`**：只管**动作骨架（白模化）**（位置、时长、缓动、节奏），**剥离颜色与字体**。
- **版式库 `L-xxx`**：只管**画面布局**（分区、层级、留白、网格）。
- **Motion Prompt `MP-xxx`**：导入的 264 个标准名称库（MIT），可直接按编号复用其 spec 与 Canvas 2D 代码。

---

## 流程一：复刻并收录新素材入库

当用户发来截图、录屏、链接或描述，说「把这个收进视觉图鉴 / 复刻进风格库」时，按以下步骤执行：

### 1. 分析与拆分
- 如果用户给的是录屏视频，用 `ffmpeg` 按关键变化点抽帧（每秒 1–2 帧或关键帧）查看。
- 判断这份参考应该拆成几条：
  - 视觉质感/配色/字体出色 → 收为 **风格 `style` (`S-xxx`)**
  - 运动节奏/转场/进出场巧妙 → 剥离配色，白模化收为 **动效 `motion` (`M-xxx`)**
  - 图文排版/信息结构清晰 → 收为 **版式 `layout` (`L-xxx`)**
  - 一份爆款视频往往可以同时拆出 1 条风格 + 1 条动效 + 1 条版式。

### 2. 创建目录
在仓库根目录运行：
```bash
node scripts/new-entry.mjs <style|motion|layout> <英文短名slug> "<中文名>"
```
会自动分配下一个编号并生成 `entries/<type>/<ID>-<slug>/entry.json`、`demo.html` 和 `refs/`。
如果用户提供了原始参考图，将原图保存到 `refs/` 并在 `entry.json` 的 `refs` 数组里填入相对路径（如 `refs/original.png`）。

### 3. 编写可运行复刻样片 `demo.html`
严格遵守 `templates/demo.html` 规范：
- 舞台固定 `960×540`（16:9），自动缩放。
- 动画必须是 `render(t)` 的纯函数（`0 <= t < CYCLE`，循环 3–6 秒，首尾无缝衔接，不使用 `Math.random()` / `Date` 参与每帧绘制）。
- 单文件离线可运行，不依赖外部 CDN 或网络字体。
- 保留 `?t=1.5` 冻结参数与 `postMessage('pause'|'play')` 监听。
- **如果是动效类 `M-xxx`**：务必**白模化**——只用浅灰/白/深灰和 1 个强调色，把动作节奏演清楚。

### 4. 填写 `entry.json`
- `name.zh` / `name.en`：准确中文名 + 英文标准术语。
- `reuse`：`A`（换题即用）/ `B`（换题要改）/ `C`（特定主题）。
- `summary`：用大白话一句说清「长什么样 / 怎么动 + 适合用在哪」。
- `ask`：一句用户可以直接对 AI 说的话（含具体时长或参数）。
- `prompt`：可直接复制给生图/生视频/代码 AI 的英文或双语提示词。
- `config`：把色板（精确 hex）、字体、纹理/光影、关键帧、缓动曲线参数如实写全。

### 5. 构建校验并推送上线
```bash
node scripts/build.mjs
```
确认无报错后，提交并推送到 GitHub：
```bash
git add .
git commit -m "feat(atlas): 收录 <ID> <中文名>"
git push
```
推送后 GitHub Pages 会在 1–2 分钟内自动更新，告知用户新编号及直达链接 `https://aisomorph.github.io/visual-atlas/#<ID>`。

---

## 流程二：做视频 / 设计时调用图鉴

当用户说「用我图鉴里的 S-001 + M-002 做视频」或「从我图鉴里挑个适合讲数据的动效」时：

1. **按场景选款**（未指定编号时）：
   - 读取 `library.tsv`（本地或在线），根据标签、分类、一句话描述筛选 2–3 个候选推荐给用户，或直接按需求组合 1 个 `S-` + 1 个 `M-` + 1 个 `L-`。
2. **精确读取配置与样片代码**（已确定编号时）：
   - 从 `library.json` 读取对应条目的 `config`、`prompt`、`demo` 路径。
   - **必须打开并阅读对应的 `demo.html`**（或 Motion Prompt 的 `config.code` + `config.kit`），提取真实的颜色 hex、字号层级、缓动公式和时长节奏，不要凭空编造。
3. **严格分工合成**：
   - 视觉外观（底色、色板、字体、材质、光影）严格遵循选中的 `S-` 风格。
   - 运动轨迹、时长、缓动严格遵循选中的 `M-` 或 `MP-` 动效，**忽略动效样片原本的配色和字体**。
   - 画面分区与留白遵循选中的 `L-` 版式。
