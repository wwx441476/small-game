import { defineConfig } from "vite";
import { resolve } from "node:path";
import { existsSync } from "node:fs";

const extRoot = __dirname;

/** 从环境变量读取本次打包的 Vite 游戏 id */
function getViteGameIds() {
  const raw = process.env.BUILD_GAME_IDS || "";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildRollupInput() {
  const input = {};
  const gameIds = getViteGameIds();

  for (const id of gameIds) {
    const htmlPath = resolve(extRoot, "games", id, "index.html");
    if (existsSync(htmlPath)) {
      input[id] = htmlPath;
    }
  }

  return input;
}

export default defineConfig({
  root: extRoot,
  base: "./",
  publicDir: resolve(extRoot, ".generated"),
  build: {
    outDir: resolve(extRoot, "dist"),
    emptyOutDir: true,
    rollupOptions: {
      input: buildRollupInput(),
      output: {
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
  resolve: {
    alias: {
      "@shared": resolve(extRoot, "shared"),
    },
  },
});
