# 游戏包目录

每个游戏是**独立目录**，包含完整源码与 `game.json` 元数据。打包时可任意组合。

## 目录结构

```
games/
├── mario/           # Vite 打包（Canvas 游戏）
│   ├── game.json    # 元数据：名称、入口、图标等
│   ├── index.html   # 游戏页面入口
│   ├── game.js      # 游戏逻辑
│   └── assets/      # 游戏私有资源
├── tank/
├── contra/
└── magic-tower/     # 静态复制（Phaser 多文件项目）
    ├── game.json
    ├── game.html
    ├── js/
    └── assets/
```

## game.json 字段

| 字段 | 说明 |
|------|------|
| `id` | 唯一标识，与目录名一致 |
| `name` | 显示名称 |
| `description` | 简介 |
| `icon` | 弹窗卡片 emoji |
| `cardClass` | 弹窗 CSS 类名 |
| `entry` | 扩展内路径，如 `games/mario/index.html` |
| `type` | `vite`（Vite 编译）或 `static`（原样复制） |
| `openInNewTab` | 是否新标签页打开（可选） |
| `extension` | 扩展能力：permissions、commands、webAccessibleResources 等（可选） |

## 添加新游戏

1. 在 `games/` 下新建目录，如 `games/snake/`
2. 编写 `game.json` 和游戏入口文件
3. 若使用共享引擎，从 `shared/js/` 导入
4. 在 `build.config.json` 的 `games` 数组中加入 `snake`（可选，用于默认全量打包）
5. 执行 `npm run build -- --games=snake,mario` 测试

## 共享代码

`shared/` 目录存放多款游戏共用的引擎与样式，不会被打进单一游戏 bundle 之外的额外目录（Vite 会按需打包）。
