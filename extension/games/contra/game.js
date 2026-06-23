import { InputHandler, rectCollide, startGameLoop } from "../../shared/js/engine.js";
import { drawSprite, fillPattern, setupPixelCanvas } from "../../shared/js/pixelArt.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
setupPixelCanvas(ctx);
const input = new InputHandler();

const CONTRA_PAL = {
  B: "#4488ff", D: "#2255aa", S: "#ffcc99", K: "#222222",
  H: "#cc3333", L: "#ff6666", G: "#3a5a2a", T: "#5a8a3a",
  R: "#ffff00", E: "#ff4444", W: "#ffffff", M: "#666666",
  P: "#555555", V: "#0d2b0d",
};

const HERO_SPRITE = [
  "..bbbb....",
  ".bbbbbb...",
  ".bssssb...",
  ".bskksb...",
  "..bbbb....",
  "..bbbb....",
  "..bb..bb..",
  "..bb..bb..",
  "..kk..kk..",
];

const HERO_GUN_R = [
  "..bbbb....",
  ".bbbbbb...",
  ".bssssb...",
  ".bskksb...",
  "..bbbb....",
  "..bbbbkkk.",
  "..bb..bb..",
  "..bb..bb..",
  "..kk..kk..",
];

const ENEMY_SPRITE = [
  "..hhhh....",
  ".hhhhhh...",
  ".hllllh...",
  ".hlkkhl...",
  "..hhhh....",
  "..hhhh....",
  "..hh..hh..",
  "..hh..hh..",
];

const TILE_GROUND = [
  "gggggggg",
  "tttttttt",
  "gggggggg",
  "g.g.g.g.",
  "gggggggg",
  "g.g.g.g.",
  "gggggggg",
  "g.g.g.g.",
];

const TILE_PLAT = [
  "mmmmmmmm",
  "mwwwwwwm",
  "mwwwwwwm",
  "mmmmmmmm",
  "mmmmmmmm",
  "mwwwwwwm",
  "mwwwwwwm",
  "mmmmmmmm",
];

const BULLET_PLAYER = ["..rr..", ".rrrr.", "..rr.."];
const BULLET_ENEMY = ["..ee..", ".eeee.", "..ee.."];

const SPRITE_SCALE = 2;

const GRAVITY = 900;
const JUMP = -380;
const MOVE = 200;
const SCROLL = 150;

let state = "menu";
let score = 0;
let lives = 3;
let level = 1;
let scrollX = 0;
let levelWidth = 3000;

const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");

const player = { x: 100, y: 0, w: 24, h: 40, vx: 0, vy: 0, onGround: false, facing: 1, shootCd: 0 };
let platforms = [];
let enemies = [];
let bullets = [];
let spawnTimer = 0;

function buildLevel(lv) {
  platforms = [];
  enemies = [];
  bullets = [];
  scrollX = 0;
  levelWidth = 2000 + lv * 500;
  const groundY = canvas.height - 60;

  for (let x = 0; x < levelWidth; x += 40) {
    platforms.push({ x, y: groundY, w: 40, h: 60, type: "ground" });
  }

  const plats = [
    [300, groundY - 80], [500, groundY - 120], [700, groundY - 80],
    [900, groundY - 150], [1100, groundY - 100], [1300, groundY - 130],
    [1500, groundY - 80], [1700, groundY - 160], [1900, groundY - 100],
  ];
  plats.forEach(([x, y]) => platforms.push({ x, y, w: 80, h: 16, type: "plat" }));

  player.x = 100;
  player.y = groundY - player.h;
  player.vx = 0;
  player.vy = 0;
  spawnTimer = 2;
}

function resetGame() {
  score = 0;
  lives = 3;
  level = 1;
  buildLevel(level);
  updateHUD();
}

function startGame() {
  buildLevel(level);
  state = "playing";
  overlay.classList.add("hidden");
  updateHUD();
}

function updateHUD() {
  document.getElementById("score").textContent = score;
  document.getElementById("lives").textContent = lives;
  document.getElementById("level").textContent = level;
}

function showEnd(won) {
  state = won ? "win" : "gameover";
  document.getElementById("overlay-title").textContent = won ? "任务完成!" : "游戏结束";
  document.getElementById("overlay-msg").textContent = `得分: ${score}`;
  startBtn.textContent = "重新开始";
  overlay.classList.remove("hidden");
}

function resolvePhysics(entity, dt) {
  entity.onGround = false;
  entity.vy += GRAVITY * dt;
  if (entity.vy > 500) entity.vy = 500;
  entity.x += entity.vx * dt;
  entity.y += entity.vy * dt;

  for (const p of platforms) {
    if (!rectCollide(entity, p)) continue;
    if (entity.vy > 0 && entity.y + entity.h - entity.vy * dt <= p.y + 5) {
      entity.y = p.y - entity.h;
      entity.vy = 0;
      entity.onGround = true;
    } else if (entity.vx > 0) {
      entity.x = p.x - entity.w;
    } else if (entity.vx < 0) {
      entity.x = p.x + p.w;
    }
  }
}

function shoot() {
  if (player.shootCd > 0) return;
  bullets.push({
    x: player.facing > 0 ? player.x + player.w : player.x - 12,
    y: player.y + 14,
    w: 12, h: 4,
    vx: player.facing * 400,
    owner: "player",
  });
  player.shootCd = 0.2;
}

function spawnEnemy() {
  const ex = scrollX + canvas.width + 50;
  const groundY = canvas.height - 60;
  enemies.push({
    x: ex, y: groundY - 36, w: 28, h: 36,
    vx: -80 - level * 10, vy: 0, hp: 1,
    shootTimer: 1 + Math.random() * 2,
  });
}

function update(dt) {
  if (state !== "playing") return;

  player.shootCd = Math.max(0, player.shootCd - dt);
  player.vx = 0;
  if (input.left()) { player.vx = -MOVE; player.facing = -1; }
  if (input.right()) { player.vx = MOVE; player.facing = 1; }
  if (input.jump() && player.onGround) player.vy = JUMP;
  if (input.shoot()) shoot();

  resolvePhysics(player, dt);

  if (player.x > scrollX + canvas.width * 0.4) {
    scrollX = Math.min(player.x - canvas.width * 0.4, levelWidth - canvas.width);
  }
  if (player.x < scrollX) player.x = scrollX;

  spawnTimer -= dt;
  if (spawnTimer <= 0 && enemies.length < 5 + level) {
    spawnEnemy();
    spawnTimer = 1.5 - level * 0.1;
  }

  enemies.forEach((e) => {
    e.x += e.vx * dt;
    e.shootTimer -= dt;
    if (e.shootTimer <= 0) {
      bullets.push({
        x: e.x, y: e.y + 14, w: 10, h: 4,
        vx: -200, owner: "enemy",
      });
      e.shootTimer = 2 + Math.random() * 2;
    }
    if (rectCollide(player, e)) loseLife();
  });
  enemies = enemies.filter((e) => e.x > scrollX - 100);

  bullets = bullets.filter((b) => {
    b.x += b.vx * dt;
    if (b.x < scrollX - 50 || b.x > scrollX + canvas.width + 50) return false;
    if (b.owner === "player") {
      for (const e of enemies) {
        if (rectCollide(b, e)) {
          e.hp--;
          if (e.hp <= 0) { enemies.splice(enemies.indexOf(e), 1); score += 100; }
          return false;
        }
      }
    } else if (rectCollide(b, player)) {
      loseLife();
      return false;
    }
    return true;
  });

  if (player.y > canvas.height + 50) loseLife();
  if (player.x >= levelWidth - 200) {
    level++;
    if (level > 3) showEnd(true);
    else { score += 500; buildLevel(level); updateHUD(); }
  }
  updateHUD();
  input.clearJustPressed();
}

function loseLife() {
  lives--;
  if (lives <= 0) showEnd(false);
  else {
    player.x = scrollX + 80;
    player.y = canvas.height - 60 - player.h;
    player.vx = 0;
    player.vy = 0;
    updateHUD();
  }
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, "#1a0a2e");
  g.addColorStop(0.5, "#2d1b4e");
  g.addColorStop(1, "#1a3a1a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tree = [
  "....vv....",
  "...vvvv...",
  "..vvvvvv..",
  ".vvvvvvvv.",
  "....vv....",
  "....vv....",
  ];
  for (let i = 0; i < 8; i++) {
    const tx = ((i * 120 - scrollX * 0.2) % (canvas.width + 120)) - 60;
    drawSprite(ctx, tree, CONTRA_PAL, tx, canvas.height - 140, 4);
  }
}

function drawPlatforms() {
  platforms.forEach((p) => {
    const sx = p.x - scrollX;
    if (sx + p.w < 0 || sx > canvas.width) return;
    if (p.type === "ground") {
      fillPattern(ctx, TILE_GROUND, CONTRA_PAL, sx, p.y, p.w, p.h, 5);
    } else {
      fillPattern(ctx, TILE_PLAT, CONTRA_PAL, sx, p.y, p.w, p.h, 2);
    }
  });
}

function drawPlayer() {
  const sx = player.x - scrollX;
  const sw = HERO_GUN_R[0].length * SPRITE_SCALE;
  const sh = HERO_GUN_R.length * SPRITE_SCALE;
  drawSprite(ctx, HERO_GUN_R, CONTRA_PAL, sx + (player.w - sw) / 2, syOffset(player, sh), SPRITE_SCALE, player.facing < 0);
}

function syOffset(entity, sh) {
  return entity.y + entity.h - sh;
}

function drawEnemies() {
  enemies.forEach((e) => {
    const sx = e.x - scrollX;
    const sw = ENEMY_SPRITE[0].length * SPRITE_SCALE;
    const sh = ENEMY_SPRITE.length * SPRITE_SCALE;
    drawSprite(ctx, ENEMY_SPRITE, CONTRA_PAL, sx + (e.w - sw) / 2, syOffset(e, sh), SPRITE_SCALE);
  });
}

function drawBullets() {
  bullets.forEach((b) => {
    const sx = b.x - scrollX;
    const sprite = b.owner === "player" ? BULLET_PLAYER : BULLET_ENEMY;
    const scale = 2;
    drawSprite(ctx, sprite, CONTRA_PAL, sx, b.y, scale);
  });
}

function render() {
  drawBackground();
  drawPlatforms();
  drawEnemies();
  drawBullets();
  drawPlayer();
}

startBtn.addEventListener("click", () => {
  startBtn.textContent = "开始游戏";
  resetGame();
  startGame();
});

window.addEventListener("keydown", (e) => {
  if (state === "menu" && e.code === "Space") { resetGame(); startGame(); }
});

resetGame();
startGameLoop(update, render);
