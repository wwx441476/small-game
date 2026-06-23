# Chrome 扩展 — 组合打包说明

本目录是统一扩展工程。每个游戏在 `games/<id>/` 独立维护。

## 常用命令

```bash
npm install
npm run build                    # 默认组合（见 build.config.json）
npm run build -- --games=mario   # 仅超级玛丽
npm run build:select             # 交互选择
```

详见项目根目录 [README.md](../README.md) 与 [games/README.md](games/README.md)。
