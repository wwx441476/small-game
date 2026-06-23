/**
 * 游戏注册与发现 — 每个游戏独立目录 + game.json 元数据
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const EXT_ROOT = join(__dirname, "..");
const GAMES_DIR = join(EXT_ROOT, "games");

/** 读取单个 game.json */
export function loadGameMeta(gameId) {
  const metaPath = join(GAMES_DIR, gameId, "game.json");
  if (!existsSync(metaPath)) {
    throw new Error(`游戏 "${gameId}" 不存在或缺少 game.json`);
  }
  const meta = JSON.parse(readFileSync(metaPath, "utf8"));
  if (meta.id !== gameId) {
    throw new Error(`game.json id "${meta.id}" 与目录名 "${gameId}" 不一致`);
  }
  return meta;
}

/** 列出 games/ 下所有可用游戏 id */
export function listAvailableGames() {
  if (!existsSync(GAMES_DIR)) return [];
  return readdirSync(GAMES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((id) => existsSync(join(GAMES_DIR, id, "game.json")))
    .sort();
}

/** 从 build.config.json 读取默认游戏列表 */
export function getDefaultGameIds() {
  const configPath = join(EXT_ROOT, "build.config.json");
  if (!existsSync(configPath)) return listAvailableGames();
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  return config.games || listAvailableGames();
}

/** 解析 CLI / 环境变量中的游戏选择 */
export function parseSelectedGames(argv = process.argv.slice(2)) {
  const envGames = process.env.GAMES;
  if (envGames) {
    return parseGameList(envGames);
  }

  const allFlag = argv.includes("--all");
  const listFlag = argv.includes("--list");

  if (listFlag) {
    return { mode: "list" };
  }

  const gamesArg = argv.find((a) => a.startsWith("--games="));
  if (gamesArg) {
    return { mode: "build", ids: parseGameList(gamesArg.slice("--games=".length)) };
  }

  if (allFlag) {
    return { mode: "build", ids: listAvailableGames() };
  }

  return { mode: "build", ids: getDefaultGameIds() };
}

function parseGameList(str) {
  return str
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 加载选中游戏的完整元数据 */
export function loadSelectedGames(ids) {
  const available = listAvailableGames();
  const selected = [];
  for (const id of ids) {
    if (!available.includes(id)) {
      throw new Error(`未知游戏 "${id}"。可用: ${available.join(", ")}`);
    }
    selected.push(loadGameMeta(id));
  }
  if (selected.length === 0) {
    throw new Error("未选择任何游戏。使用 --games=mario,tank 或 --all");
  }
  return selected;
}

export const paths = { EXT_ROOT, GAMES_DIR };
