/**
 * 交互式选择要打包的游戏组合
 */
import { createInterface } from "node:readline";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { listAvailableGames, loadGameMeta, paths } from "./games-registry.mjs";

const { EXT_ROOT, GAMES_DIR } = paths;

async function main() {
  const available = listAvailableGames();
  console.log("\n可选游戏（输入编号，逗号分隔，或 all）：\n");

  available.forEach((id, i) => {
    const meta = loadGameMeta(id);
    console.log(`  ${i + 1}. [${id}] ${meta.name}`);
  });
  console.log("");

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((resolve) => {
    rl.question("请选择要打包的游戏: ", resolve);
  });
  rl.close();

  let ids;
  if (answer.trim().toLowerCase() === "all") {
    ids = available;
  } else {
    const parts = answer.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean);
    ids = parts.map((p) => {
      const num = parseInt(p, 10);
      if (!Number.isNaN(num) && num >= 1 && num <= available.length) {
        return available[num - 1];
      }
      return p;
    });
  }

  const gamesArg = ids.join(",");
  console.log(`\n开始打包: ${gamesArg}\n`);

  const child = spawn("node", ["scripts/build.mjs", `--games=${gamesArg}`], {
    cwd: EXT_ROOT,
    stdio: "inherit",
  });

  child.on("close", (code) => process.exit(code ?? 0));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
