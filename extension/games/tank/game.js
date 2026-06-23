import { InputHandler, rectCollide, startGameLoop } from "../../shared/js/engine.js";
import { drawSprite, drawSpriteRotated, fillPattern, setupPixelCanvas } from "../../shared/js/pixelArt.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
setupPixelCanvas(ctx);
const input = new InputHandler();

const TANK_PAL = {
  D: "#2a2a2a", T: "#444444", W: "#666666",
  P: "#d4a017", L: "#f0c030", E: "#707070", K: "#505050",
  B: "#1a1a1a",
};

const TANK_PLAYER = [
  "......tt......",
  "....tttttt....",
  "...tDDDDDDt...",
  "..tDDLLLLDDt..",
  ".tDDLLLLLLDDt.",
  "tDDLLLLLLLLDDt",
  "tDDLLLLBBLLDDt",
  "tDDLLLLBBLLDDt",
  "tDDLLLLLLLLDDt",
  ".tDDLLLLLLDDt.",
  "..tDDLLLLDDt..",
  "...tDDDDDDt...",
  "....tttttt....",
  "...tt....tt...",
  "...tt....tt...",
  "...tt....tt...",
];

const TANK_ENEMY = [
  "......tt......",
  "....tttttt....",
  "...tDDDDDDt...",
  "..tDDEEEEEEt..",
  ".tDDEEEEEEEEt.",
  "tDDEEEEEEEEEEt",
  "tDDEEEEBBEEEDt",
  "tDDEEEEBBEEEDt",
  "tDDEEEEEEEEEEt",
  ".tDDEEEEEEEEDt",
  "..tDDEEEEEDt..",
  "...tDDDDDDt...",
  "....tttttt....",
  "...tt....tt...",
  "...tt....tt...",
  "...tt....tt...",
];

const TILE_BRICK = [
  "oooommmm",
  "oooommmm",
  "oooommmm",
  "oooommmm",
  "mmmmoooo",
  "mmmmoooo",
  "mmmmoooo",
  "mmmmoooo",
];

const TILE_STEEL = [
  "sWsWsWsW",
  "LsLsLsLs",
  "sWsWsWsW",
  "LsLsLsLs",
  "sWsWsWsW",
  "LsLsLsLs",
  "sWsWsWsW",
  "LsLsLsLs",
];

const TILE_GROUND = [
  "g.g.g.g.",
  ".g.g.g.g",
  "g.g.g.g.",
  ".g.g.g.g",
  "g.g.g.g.",
  ".g.g.g.g",
  "g.g.g.g.",
  ".g.g.g.g",
];

const TILE_PAL = {
  o: "#c87000", m: "#6b2800",
  s: "#909090", W: "#c0c0c0", L: "#606060",
  g: "#1a1a1a", ".": null,
};

const BASE_EAGLE = [
  "....yyyy....",
  "...yrrrry...",
  "..yrrrrrry..",
  ".yrrrrrrrry.",
  "yrrryyyyrrry",
  "yrrryyyyrrry",
  "..yrrrrrry..",
  "...yrrrry...",
  "....y.y.....",
  "....y.y.....",
  "....yyy.....",
  "....y.y.....",
];

const BASE_PAL = {
  y: "#ffd700", r: "#e52521",
};

const TANK_SCALE = 2;

const TILE = 40;
const COLS = 13;
const ROWS = 13;
const DIR = { UP: 0, RIGHT: 1, DOWN: 2, LEFT: 3 };

let state = "menu";
let score = 0;
let lives = 3;
let enemiesLeft = 20;
let spawnTimer = 0;
let map = [];
let bullets = [];
let enemies = [];
let player = null;
let base = null;

const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");

const LEVEL_MAP = [
  "SSSSSSSSSSSSS",
  "S...........S",
  "S..BB....BB.S",
  "S..BB....BB.S",
  "S....BB.....S",
  "S....BB.....S",
  "S...........S",
  "S..BB....BB.S",
  "S..BB....BB.S",
  "S...........S",
  "S....BB.....S",
  "S....HH.....S",
  "SSSSSSHHSSSSS",
];

const PLAYER_SPAWN = { col: 2, row: 10 };
const ENEMY_SPAWNS = [1, 6, 11];
const ENEMY_SPAWN_Y = TILE + 2;

function parseMap() {
  map = [];
  for (let r = 0; r < ROWS; r++) {
    map[r] = [];
    for (let c = 0; c < COLS; c++) {
      const ch = LEVEL_MAP[r][c];
      map[r][c] = ch === "S" ? "steel" : ch === "B" ? "brick" : ch === "H" ? "base" : "empty";
    }
  }
  base = { c: 6, r: 11, alive: true };
}

function createTank(x, y, isPlayer = false) {
  return {
    x, y, w: TILE - 4, h: TILE - 4,
    dir: DIR.UP, speed: isPlayer ? 120 : 80,
    isPlayer, cooldown: 0, alive: true,
    moveTimer: 0, aiTimer: 0,
  };
}

function createPlayerTank() {
  return createTank(PLAYER_SPAWN.col * TILE + 2, PLAYER_SPAWN.row * TILE + 2, true);
}

function resetGame() {
  score = 0;
  lives = 3;
  enemiesLeft = 20;
  bullets = [];
  enemies = [];
  parseMap();
  player = createPlayerTank();
  updateHUD();
}

function startGame() {
  resetGame();
  state = "playing";
  overlay.classList.add("hidden");
  canvas.focus();
}

function updateHUD() {
  document.getElementById("score").textContent = score;
  document.getElementById("lives").textContent = lives;
  document.getElementById("enemies").textContent = enemiesLeft;
}

function tileAt(c, r) {
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return "steel";
  return map[r][c];
}

function setTile(c, r, val) {
  if (c >= 0 && r >= 0 && c < COLS && r < ROWS) map[r][c] = val;
}

function tankCenter(t) {
  return { cx: t.x + t.w / 2, cy: t.y + t.h / 2 };
}

function canMove(t, nx, ny) {
  const corners = [
    [nx + 2, ny + 2], [nx + t.w - 2, ny + 2],
    [nx + 2, ny + t.h - 2], [nx + t.w - 2, ny + t.h - 2],
  ];
  for (const [px, py] of corners) {
    const c = Math.floor(px / TILE);
    const r = Math.floor(py / TILE);
    const tile = tileAt(c, r);
    if (tile === "steel" || tile === "brick" || tile === "base") return false;
  }
  for (const e of enemies) {
    if (e !== t && e.alive && rectCollide({ x: nx, y: ny, w: t.w, h: t.h }, e)) return false;
  }
  if (player && player !== t && player.alive && rectCollide({ x: nx, y: ny, w: t.w, h: t.h }, player)) return false;
  return true;
}

function fire(t) {
  if (t.cooldown > 0) return;
  const { cx, cy } = tankCenter(t);
  const offsets = [
    { vx: 0, vy: -300, x: cx - 3, y: cy - 10 },
    { vx: 300, vy: 0, x: cx + 10, y: cy - 3 },
    { vx: 0, vy: 300, x: cx - 3, y: cy + 10 },
    { vx: -300, vy: 0, x: cx - 10, y: cy - 3 },
  ];
  const b = offsets[t.dir];
  bullets.push({ x: b.x, y: b.y, w: 6, h: 6, vx: b.vx, vy: b.vy, owner: t });
  t.cooldown = 0.4;
}

function moveTank(t, dir, dt) {
  t.dir = dir;
  const speed = t.speed * dt;
  let nx = t.x, ny = t.y;
  if (dir === DIR.UP) ny -= speed;
  else if (dir === DIR.DOWN) ny += speed;
  else if (dir === DIR.LEFT) nx -= speed;
  else nx += speed;
  nx = Math.max(2, Math.min(nx, canvas.width - t.w - 2));
  ny = Math.max(2, Math.min(ny, canvas.height - t.h - 2));
  if (canMove(t, nx, ny)) { t.x = nx; t.y = ny; }
}

function updateBullets(dt) {
  bullets = bullets.filter((b) => {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < 0 || b.y < 0 || b.x > canvas.width || b.y > canvas.height) return false;

    const c = Math.floor((b.x + 3) / TILE);
    const r = Math.floor((b.y + 3) / TILE);
    const tile = tileAt(c, r);
    if (tile === "steel") return false;
    if (tile === "brick") { setTile(c, r, "empty"); return false; }
    if (tile === "base") { base.alive = false; setTile(c, r, "empty"); gameOver(false); return false; }

    const targets = b.owner.isPlayer ? enemies : [player];
    for (const t of targets) {
      if (t && t.alive && rectCollide(b, t)) {
        t.alive = false;
        if (!t.isPlayer) { score += 100; enemiesLeft--; }
        else loseLife();
        return false;
      }
    }
    return true;
  });
}

function spawnEnemy() {
  for (const col of ENEMY_SPAWNS) {
    const x = col * TILE + 2;
    const y = ENEMY_SPAWN_Y;
    const t = createTank(x, y);
    if (canMove(t, x, y)) {
      t.dir = DIR.DOWN;
      enemies.push(t);
      return true;
    }
  }
  return false;
}

function updateAI(t, dt) {
  t.aiTimer -= dt;
  if (t.aiTimer <= 0) {
    t.aiTimer = 1 + Math.random() * 2;
    t.dir = Math.floor(Math.random() * 4);
    if (Math.random() < 0.5) fire(t);
  }
  moveTank(t, t.dir, dt);
}

function loseLife() {
  lives--;
  player.alive = false;
  if (lives <= 0) gameOver(false);
  else {
    setTimeout(() => {
      player = createPlayerTank();
      canvas.focus();
      updateHUD();
    }, 1000);
  }
}

function gameOver(won) {
  state = won ? "win" : "gameover";
  document.getElementById("overlay-title").textContent = won ? "胜利!" : "游戏结束";
  document.getElementById("overlay-msg").textContent = `得分: ${score}`;
  startBtn.textContent = "重新开始";
  overlay.classList.remove("hidden");
}

function update(dt) {
  if (state !== "playing") return;

  if (player && player.alive) {
    player.cooldown = Math.max(0, player.cooldown - dt);
    if (input.up()) moveTank(player, DIR.UP, dt);
    else if (input.down()) moveTank(player, DIR.DOWN, dt);
    else if (input.left()) moveTank(player, DIR.LEFT, dt);
    else if (input.right()) moveTank(player, DIR.RIGHT, dt);
    if (input.shoot()) fire(player);
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0 && enemiesLeft > 0 && enemies.filter((e) => e.alive).length < 4) {
    if (spawnEnemy()) enemiesLeft--;
    spawnTimer = 3;
  }

  enemies.forEach((e) => { if (e.alive) { e.cooldown = Math.max(0, e.cooldown - dt); updateAI(e, dt); } });
  enemies = enemies.filter((e) => e.alive);

  updateBullets(dt);
  updateHUD();

  if (enemiesLeft <= 0 && enemies.length === 0) gameOver(true);
  if (base && !base.alive) gameOver(false);
  input.clearJustPressed();
}

function drawMap() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * TILE, y = r * TILE;
      const tile = map[r][c];
      if (tile === "empty") {
        fillPattern(ctx, TILE_GROUND, TILE_PAL, x, y, TILE, TILE, 5);
      } else if (tile === "steel") {
        fillPattern(ctx, TILE_STEEL, TILE_PAL, x, y, TILE, TILE, 5);
      } else if (tile === "brick") {
        fillPattern(ctx, TILE_BRICK, TILE_PAL, x, y, TILE, TILE, 5);
      } else if (tile === "base") {
        ctx.fillStyle = "#2a2a2a";
        ctx.fillRect(x, y, TILE, TILE);
        if (base.alive) {
          drawSprite(ctx, BASE_EAGLE, BASE_PAL, x + 8, y + 8, 2);
        } else {
          ctx.fillStyle = "#444";
          fillPattern(ctx, TILE_GROUND, TILE_PAL, x, y, TILE, TILE, 5);
          ctx.fillStyle = "#333";
          ctx.fillRect(x + 12, y + 12, 16, 16);
        }
      }
    }
  }
}

function drawTank(t, isPlayer) {
  if (!t || !t.alive) return;
  const { cx, cy } = tankCenter(t);
  drawSpriteRotated(ctx, isPlayer ? TANK_PLAYER : TANK_ENEMY, TANK_PAL, cx, cy, TANK_SCALE, t.dir);
}

function render() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawMap();
  drawTank(player, true);
  enemies.forEach((e) => drawTank(e, false));
  bullets.forEach((b) => {
    ctx.fillStyle = "#ffff88";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
  });
}

startBtn.addEventListener("click", startGame);
window.addEventListener("keydown", (e) => {
  if (state === "menu" && e.code === "Space") startGame();
});

resetGame();
startGameLoop(update, render);
