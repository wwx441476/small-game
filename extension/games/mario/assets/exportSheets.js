/**
 * 在浏览器控制台运行 exportMarioSheets() 可下载全部 PNG 精灵表
 * 打开超级玛丽页面 → F12 → Console
 */
import { loadMarioAssets, exportSheetPNG } from "./atlas.js";

export function exportMarioSheets() {
  const a = loadMarioAssets();
  exportSheetPNG(a.marioSmall, "mario-small-16px.png");
  exportSheetPNG(a.marioBig, "mario-big-16x32.png");
  exportSheetPNG(a.marioFire, "mario-fire-16x32.png");
  exportSheetPNG(a.goomba, "goomba-16px.png");
  exportSheetPNG(a.koopa, "koopa-16px.png");
  exportSheetPNG(a.piranha, "piranha-16px.png");
  exportSheetPNG(a.tiles, "tileset-16px.png");
  exportSheetPNG(a.coin, "coin-16px.png");
  exportSheetPNG(a.mushroom, "mushroom-16px.png");
  exportSheetPNG(a.flower, "flower-16px.png");
  console.log("精灵表 PNG 已开始下载");
}

if (typeof window !== "undefined") {
  window.exportMarioSheets = exportMarioSheets;
}
