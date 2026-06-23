# 经典小游戏合集 — Chrome 浏览器插件

一款 Chrome 扩展，内置 **超级玛丽**、**坦克大战**、**魂斗罗** 三款经典风格小游戏。

## 环境要求

| 项目 | 要求 |
|------|------|
| Node.js | 18+ |
| npm | 9+ |
| 浏览器 | Google Chrome 88+（或 Edge、Brave 等 Chromium 内核浏览器） |

## 构建与安装

```bash
cd extension
npm install
npm run build
```

构建产物输出到 `extension/dist/` 目录。

### 加载到 Chrome

1. 打开 `chrome://extensions/`
2. 开启右上角 **开发者模式**
3. 点击 **加载已解压的扩展程序**
4. 选择 **`extension/dist`** 目录（不是 `extension` 或项目根目录）

加载成功后，点击浏览器工具栏插件图标即可选择游戏。

### 开发模式（监听文件变化自动构建）

```bash
cd extension
npm install
npm run dev
```

修改 `extension/src/` 下的源码后，Vite 会自动重新构建。在 `chrome://extensions/` 点击扩展的 **刷新** 按钮，并刷新游戏页面即可看到更新。

## 项目结构

```
small-game/
├── README.md
└── extension/
    ├── package.json          # 依赖与脚本
    ├── vite.config.js        # Vite 构建配置
    ├── public/               # 静态资源（原样复制到 dist）
    │   ├── manifest.json     # Chrome 扩展清单
    │   └── icons/            # 插件图标
    ├── src/                  # 源码（开发时编辑此目录）
    │   ├── popup.html        # 插件弹窗
    │   ├── styles/           # 样式
    │   ├── js/engine.js      # 共享游戏引擎
    │   └── games/            # 三款游戏
    │       ├── mario/
    │       ├── tank/
    │       └── contra/
    └── dist/                 # 构建输出（npm run build 生成，加载此目录）
        ├── manifest.json
        ├── popup.html
        ├── icons/
        ├── assets/           # 打包后的 JS / CSS
        └── games/
```

## npm 脚本

| 命令 | 说明 |
|------|------|
| `npm run build` | 生产构建，输出到 `dist/` |
| `npm run dev` | 监听模式，文件变更时自动重新构建 |
| `npm run preview` | 本地预览（可选） |

## 游戏操作

| 操作 | 按键 |
|------|------|
| 移动 | `←` `→` 或 `A` `D` |
| 上下移动（坦克大战） | `↑` `↓` 或 `W` `S` |
| 跳跃 | `空格` / `W` / `↑` |
| 射击（坦克大战、魂斗罗） | `J` 或 `Z` |
| 开始游戏 | 空格 或 点击「开始游戏」 |

### 各游戏目标

- **超级玛丽**：跳跃闯关，收集金币，踩敌人，到达旗杆（共 3 关）
- **坦克大战**：消灭 20 辆敌方坦克，保护底部基地
- **魂斗罗**：横版射击前进，消灭敌人到达终点（共 3 关）

## 打包分发（可选）

构建完成后，可将 `extension/dist/` 目录：

- 直接 ZIP 压缩分发给他人（解压后按上述步骤加载），或
- 在 `chrome://extensions/` 使用 **打包扩展程序** 生成 `.crx` 安装包

## 常见问题

### 应该加载哪个目录？

必须加载 **`extension/dist`**。若加载 `extension/src` 或项目根目录，扩展将无法正常工作。

### 修改代码后没有生效？

1. 重新执行 `npm run build`（或使用 `npm run dev` 自动构建）
2. 在 `chrome://extensions/` 点击扩展的 **刷新** 按钮
3. 刷新游戏标签页

### 构建失败：找不到 Node.js

请先安装 [Node.js LTS](https://nodejs.org/)，确认 `node -v` 和 `npm -v` 可用。

## 版本信息

- 扩展版本：`1.0.0`
- Manifest 版本：`3`
- 构建工具：Vite 6
- 权限：无额外权限

## 许可证

仅供学习与交流使用。游戏玩法致敬经典作品，不涉及原版素材与商业用途。
