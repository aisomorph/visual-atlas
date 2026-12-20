# 我的视觉图鉴（Visual Atlas）

个人可复用的 **风格库（S-）· 动效库（M-）· 版式库（L-）**，采用数据与网页分离的纯静态架构，托管在 GitHub Pages，任何电脑浏览器打开即可检索、组合并交给 AI 调用。

- **在线网址**：https://aisomorph.github.io/visual-atlas/
- **AI 索引**：`library.tsv`（精简目录） / `library.json`（完整配置）

## 日常使用

1. **本地预览**：
   ```bash
   python3 -m http.server 8765
   # 浏览器打开 http://127.0.0.1:8765
   ```
2. **收录新素材**：
   把截图、录屏或链接发给装了 `visual-atlas` Skill 的 AI 助手（Antigravity / Claude Code / Codex / Cursor），直接说「把这个收进我的视觉图鉴」。
   手动建条目也可以运行：
   ```bash
   node scripts/new-entry.mjs style my-style "风格中文名"
   node scripts/build.mjs
   ```
3. **做视频时调用**：
   在网页点「复制调用说明」或「＋组合」，或者直接告诉 AI：
   > 用我视觉图鉴里的 `S-001` 风格 + `M-002` 动效 + `L-001` 版式，做一个 30 秒的知识短片。

## 在新电脑上安装 Skill
```bash
# Antigravity（全局）
mkdir -p ~/.gemini/config/skills/visual-atlas
cp skill/visual-atlas/SKILL.md ~/.gemini/config/skills/visual-atlas/

# Claude Code（全局）
mkdir -p ~/.claude/skills/visual-atlas
cp skill/visual-atlas/SKILL.md ~/.claude/skills/visual-atlas/
```

## 致谢与许可
- `vendor/motion-prompt/` 来自 [showheyohtaki/motion-prompt](https://github.com/showheyohtaki/motion-prompt)，遵循 MIT License © 2026 Shohei Ohtaki。
- 自录参考素材仅作个人学习与视觉研究。
