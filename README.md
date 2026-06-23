# 经典小游戏合集 — Chrome 浏览器插件

Chrome 扩展，内置多款经典风格小游戏。**每个游戏独立目录**，打包时可**任意组合**选入。

当前游戏：超级玛丽、坦克大战、魂斗罗、50层魔塔

## 环境要求

| 项目 | 要求 |
|------|------|
| Node.js | 18+ |
| npm | 9+ |
| 浏览器 | Chrome 88+（或 Chromium 内核浏览器） |

## 快速开始

```bash
cd extension
npm install
npm run build          # 按 build.config.json 默认组合打包
```

构建产物在 `extension/dist/`，在 `chrome://extensions/` 加载该目录。

## 按需组合打包

```bash
# 指定游戏组合
npm run build -- --games=mario,tank

# 打包全部游戏
npm run build:all

# 仅魔塔
npm run build -- --games=magic-tower

# 环境变量
GAMES=contra,mario npm run build

# 交互式选择
npm run build:select

# 列出所有可用游戏
npm run games
```

修改默认打包列表：编辑 `extension/build.config.json` 中的 `games` 数组。

## 开发模式

```bash
npm run dev    # 监听源码变更并自动重新构建
```

修改 `games/` 或 `shared/` 后，在 `chrome://extensions/` 刷新扩展即可。

## 项目结构

```
small-game/
├── README.md
├── extension/
│   ├── build.config.json     # 默认打包游戏列表 + 扩展名称
│   ├── vite.config.js        # Vite 多入口（按 BUILD_GAME_IDS 动态）
│   ├── package.json
│   ├── games/                # ★ 每个游戏独立包（开发主目录）
│   │   ├── mario/
│   │   ├── tank/
│   │   ├── contra/
│   │   ├── magic-tower/
│   │   └── README.md         # 添加新游戏说明
│   ├── shared/               # 共享引擎与样式
│   │   ├── js/engine.js
│   │   ├── js/pixelArt.js
│   │   └── styles/
│   ├── shell/                # 扩展壳资源（图标等）
│   ├── scripts/
│   │   ├── build.mjs         # 打包主入口
│   │   ├── select-build.mjs  # 交互式选游戏
│   │   ├── games-registry.mjs
│   │   └── generate-extension.mjs  # 生成 manifest / popup
│   └── dist/                 # 构建输出（加载此目录）
```

## npm 脚本

| 命令 | 说明 |
|------|------|
| `npm run build` | 按 `build.config.json` 默认列表打包 |
| `npm run build:all` | 打包 `games/` 下全部游戏 |
| `npm run build -- --games=a,b` | 指定组合 |
| `npm run build:select` | 交互式选择组合 |
| `npm run games` | 列出可用游戏 |
| `npm run dev` | 监听模式自动构建 |

## 游戏操作

| 操作 | 按键 |
|------|------|
| 移动 | `←` `→` 或 `A` `D` |
| 上下移动（坦克大战） | `↑` `↓` 或 `W` `S` |
| 跳跃 | `空格` / `W` / `↑` |
| 射击 | `J` 或 `Z` |

### 50层魔塔

- 在弹窗中点击后于**新标签页**打开
- 快捷键 **Ctrl+Shift+T**（Mac: Cmd+Shift+T）直接打开魔塔
- 方向键移动，点击画面解锁音效

## 打包分发

构建完成后将 `extension/dist/` ZIP 压缩，或使用 Chrome「打包扩展程序」生成 `.crx`。

`dist/build-manifest.json` 记录本次打包包含的游戏列表。

## 常见问题

### 应该加载哪个目录？

必须加载 **`extension/dist`**（构建后生成）。

### 修改代码后没生效？

1. 重新 `npm run build` 或 `npm run dev`
2. 在 `chrome://extensions/` 刷新扩展
3. 刷新游戏页面

## 版本信息

- 扩展版本：`1.0.0`
- Manifest：`3`
- 构建：Vite 6 + 自定义组合打包脚本

## 许可证

仅供学习与交流使用。
