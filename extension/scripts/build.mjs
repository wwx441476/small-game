/**
 * 扩展打包主脚本 — 选择任意游戏组合构建 dist/
 *
 * 用法:
 *   node scripts/build.mjs                    # build.config.json 默认列表
 *   node scripts/build.mjs --all              # 全部游戏
 *   node scripts/build.mjs --games=mario,tank # 指定组合
 *   GAMES=mario,contra node scripts/build.mjs # 环境变量
 *   node scripts/build.mjs --list             # 列出可用游戏
 *   node scripts/build.mjs --watch            # 监听模式
 */
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  parseSelectedGames,
  loadSelectedGames,
  listAvailableGames,
  paths,
} from "./games-registry.mjs";
import { generateExtensionFiles, loadExtensionConfig } from "./generate-extension.mjs";

const { EXT_ROOT, GAMES_DIR } = paths;

async function main() {
  const parsed = parseSelectedGames();

  if (parsed.mode === "list") {
    const all = listAvailableGames();
    console.log("可用游戏:");
    for (const id of all) {
      const meta = JSON.parse(
        readFileSync(join(GAMES_DIR, id, "game.json"), "utf8")
      );
      console.log(`  ${id.padEnd(14)} ${meta.name} — ${meta.description}`);
    }
    return;
  }

  const games = loadSelectedGames(parsed.ids);
  const extConfig = loadExtensionConfig();

  console.log(`打包游戏: ${games.map((g) => g.name).join("、")}`);

  generateExtensionFiles(games, extConfig);

  const viteGames = games.filter((g) => g.type === "vite");
  const staticGames = games.filter((g) => g.type === "static");

  const watch = process.argv.includes("--watch");
  await runVite(viteGames, watch);

  copyDistExtras(games, staticGames);

  console.log(`\n✓ 构建完成 → ${join(EXT_ROOT, "dist")}`);
  console.log(`  加载目录: extension/dist`);
  console.log(`  包含游戏: ${games.map((g) => g.id).join(", ")}`);
}

function runVite(viteGames, watch) {
  if (viteGames.length === 0) {
    const dist = join(EXT_ROOT, "dist");
    mkdirSync(dist, { recursive: true });
    cpSync(join(EXT_ROOT, ".generated"), dist, { recursive: true });
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const env = {
      ...process.env,
      BUILD_GAME_IDS: viteGames.map((g) => g.id).join(","),
      BUILD_HAS_POPUP: "1",
    };

    const args = ["vite", "build"];
    if (watch) args.push("--watch");

    const child = spawn("npx", args, {
      cwd: EXT_ROOT,
      env,
      stdio: "inherit",
      shell: true,
    });

    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Vite 构建失败 (code ${code})`));
    });
  });
}

function copyDistExtras(games, staticGames) {
  const dist = join(EXT_ROOT, "dist");

  // 静态游戏整目录复制
  for (const game of staticGames) {
    const src = join(GAMES_DIR, game.id);
    const dest = join(dist, "games", game.id);
    mkdirSync(dest, { recursive: true });
    cpSync(src, dest, {
      recursive: true,
      filter: (srcPath) => {
        if (srcPath.endsWith("game.json")) return false;
        if (srcPath.includes(`${join("games", game.id, "tools")}`)) return false;
        if (srcPath.endsWith(join("js", "background.js"))) return false;
        return true;
      },
    });
    console.log(`  复制静态游戏: ${game.id}`);
  }

  // shared 样式（popup 引用）
  const sharedSrc = join(EXT_ROOT, "shared");
  const sharedDest = join(dist, "shared");
  if (existsSync(sharedSrc)) {
    cpSync(sharedSrc, sharedDest, { recursive: true });
  }

  // icons
  const iconsSrc = join(EXT_ROOT, "shell", "icons");
  const iconsDest = join(dist, "icons");
  if (existsSync(iconsSrc)) {
    mkdirSync(iconsDest, { recursive: true });
    cpSync(iconsSrc, iconsDest, { recursive: true });
  }

  // 写入构建清单供调试
  const manifest = {
    builtAt: new Date().toISOString(),
    games: games.map((g) => ({ id: g.id, name: g.name, entry: g.entry })),
  };
  writeBuildManifest(dist, manifest);
}

function writeBuildManifest(dist, data) {
  writeFileSync(join(dist, "build-manifest.json"), JSON.stringify(data, null, 2));
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
