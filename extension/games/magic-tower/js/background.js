/**
 * Service Worker — 监听快捷键与扩展图标，在新标签页打开 game.html。
 * 禁止使用 popup 承载游戏。
 */

const GAME_URL = chrome.runtime.getURL('game.html');

/** 打开或聚焦已有游戏标签页 */
async function openGameTab() {
  const tabs = await chrome.tabs.query({ url: GAME_URL });
  if (tabs.length > 0) {
    await chrome.tabs.update(tabs[0].id, { active: true });
    if (tabs[0].windowId) {
      await chrome.windows.update(tabs[0].windowId, { focused: true });
    }
    return;
  }
  await chrome.tabs.create({ url: GAME_URL });
}

chrome.action.onClicked.addListener(() => {
  openGameTab();
});

chrome.commands.onCommand.addListener((command) => {
  if (command === '_execute_action') {
    openGameTab();
  }
});
