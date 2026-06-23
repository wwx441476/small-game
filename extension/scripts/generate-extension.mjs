/**
 * 根据选中的游戏生成 manifest.json、popup.html、background.js
 */
import { writeFileSync, readFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { paths } from "./games-registry.mjs";

const { EXT_ROOT } = paths;

export function generateExtensionFiles(games, extConfig = {}) {
  const outDir = join(EXT_ROOT, ".generated");
  mkdirSync(outDir, { recursive: true });

  const manifest = buildManifest(games, extConfig);
  const popup = buildPopupHtml(games);
  const background = buildBackgroundJs(games);

  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  writeFileSync(join(outDir, "popup.html"), popup);
  if (background) {
    writeFileSync(join(outDir, "background.js"), background);
  }

  return outDir;
}

function buildManifest(games, extConfig) {
  const names = games.map((g) => g.name).join("、");
  const manifest = {
    manifest_version: 3,
    name: extConfig.name || (games.length === 1 ? games[0].name : "经典小游戏合集"),
    version: extConfig.version || "1.0.0",
    description:
      extConfig.description ||
      (games.length === 1
        ? games[0].description
        : `${names}等经典小游戏 Chrome 插件`),
    icons: {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png",
    },
    action: {
      default_popup: "popup.html",
      default_icon: {
        "16": "icons/icon16.png",
        "48": "icons/icon48.png",
        "128": "icons/icon128.png",
      },
      default_title: extConfig.name || "经典小游戏",
    },
    permissions: [],
  };

  const permSet = new Set();
  const commands = {};
  const warList = [];
  let needsBackground = false;

  for (const game of games) {
    const ext = game.extension || {};
    (ext.permissions || []).forEach((p) => permSet.add(p));
    if (ext.commands) {
      Object.assign(commands, ext.commands);
    }
    if (ext.webAccessibleResources) {
      warList.push(...ext.webAccessibleResources);
    }
    if (ext.commandHandlers && Object.keys(ext.commandHandlers).length > 0) {
      needsBackground = true;
    }
  }

  if (permSet.size > 0) manifest.permissions = [...permSet];
  if (Object.keys(commands).length > 0) manifest.commands = commands;
  if (warList.length > 0) manifest.web_accessible_resources = warList;
  if (needsBackground) {
    manifest.background = { service_worker: "background.js" };
  }

  return manifest;
}

function buildPopupHtml(games) {
  const cards = games
    .map((g) => {
      const href = g.entry.startsWith("games/") ? `./${g.entry}` : `./games/${g.id}/${g.entry}`;
      const target = g.openInNewTab ? ' target="_blank"' : "";
      return `
      <a class="game-card ${g.cardClass || g.id}" href="${href}"${target}>
        <span class="game-icon">${g.icon || "🎮"}</span>
        <div class="game-info">
          <h2>${g.name}</h2>
          <p>${g.description}</p>
        </div>
      </a>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>经典小游戏</title>
  <link rel="stylesheet" href="./shared/styles/popup.css">
</head>
<body>
  <div class="popup">
    <header class="popup-header">
      <h1>🎮 经典小游戏</h1>
      <p>选择一款游戏开始（共 ${games.length} 款）</p>
    </header>
    <nav class="game-list">${cards}
    </nav>
    <footer class="popup-footer">
      <small>按方向键 / WASD 操作</small>
    </footer>
  </div>
</body>
</html>
`;
}

function buildBackgroundJs(games) {
  const handlers = {};
  for (const game of games) {
    const ch = game.extension?.commandHandlers || {};
    for (const [cmd, path] of Object.entries(ch)) {
      handlers[cmd] = path;
    }
  }
  if (Object.keys(handlers).length === 0) return null;

  const handlerEntries = Object.entries(handlers)
    .map(([cmd, path]) => `  "${cmd}": chrome.runtime.getURL("${path}")`)
    .join(",\n");

  return `/**
 * 扩展后台 — 根据打包入选的游戏注册快捷键/命令
 */
const COMMAND_URLS = {
${handlerEntries}
};

async function openUrl(url) {
  const tabs = await chrome.tabs.query({ url });
  if (tabs.length > 0) {
    await chrome.tabs.update(tabs[0].id, { active: true });
    if (tabs[0].windowId) {
      await chrome.windows.update(tabs[0].windowId, { focused: true });
    }
    return;
  }
  await chrome.tabs.create({ url });
}

chrome.commands.onCommand.addListener((command) => {
  const url = COMMAND_URLS[command];
  if (url) openUrl(url);
});
`;
}

/** 读取 build.config.json 中的 extension 字段 */
export function loadExtensionConfig() {
  const configPath = join(EXT_ROOT, "build.config.json");
  if (!existsSync(configPath)) return {};
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  return config.extension || {};
}
