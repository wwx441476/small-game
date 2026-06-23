import { InputHandler, rectCollide, startGameLoop } from "../../shared/js/engine.js";
import { setupPixelCanvas } from "../../shared/js/pixelArt.js";
import {
  loadMarioAssets,
  drawPlayerSprite,
  drawEnemySprite,
  drawCoinSprite,
  drawItemSprite,
} from "./assets/atlas.js";
import { audio } from "./assets/audio.js";
import "./assets/exportSheets.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
setupPixelCanvas(ctx);
const input = new InputHandler();
const assets = loadMarioAssets();

const TILE = assets.tileSize; // 32px = 16px 原版 ×2

const WALK_MAX = 160;
const RUN_MAX = 300;
const ACCEL_GROUND = 900;
const ACCEL_AIR = 380;
const FRICTION = 720;
const FRICTION_TURN = 1400;
const GRAVITY = 1500;
const GRAVITY_HOLD = 980;
const GRAVITY_RELEASE = 2200;
const JUMP_WALK = -360;
const JUMP_RUN = -500;
const MAX_FALL = 680;
const RUN_JUMP_SPEED = 0.92;

let state = "menu";
let score = 0;
let lives = 3;
let level = 1;
let cameraX = 0;

const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");

const player = {
  x: 80, y: 0, w: 32, h: 32,
  vx: 0, vy: 0,
  onGround: false,
  facing: 1,
  running: false,
  jumping: false,
  jumpCut: false,
  animFrame: 0,
  animTimer: 0,
  power: "small",
  invincible: 0,
  shootCd: 0,
};

let platforms = [];
let enemies = [];
let coins = [];
let items = [];
let fireballs = [];
let flag = null;
let mushroomSpawned = false;

function playerSize(power) {
  return power === "small" ? { w: 32, h: 32 } : { w: 32, h: 64 };
}

function applyPlayerSize(power, keepFeet = true) {
  const oldH = player.h;
  const size = playerSize(power);
  player.w = size.w;
  player.h = size.h;
  player.power = power;
  if (keepFeet) player.y -= player.h - oldH;
}

function buildLevel(lv) {
  platforms = [];
  enemies = [];
  coins = [];
  items = [];
  fireballs = [];
  mushroomSpawned = lv > 1;
  const groundY = canvas.height - TILE;

  for (let x = 0; x < 2400; x += TILE) {
    platforms.push({ x, y: groundY, w: TILE, h: TILE, type: "ground" });
  }

  const blocks = [
    [320, groundY - TILE * 2, "brick"], [352, groundY - TILE * 2, "question"], [384, groundY - TILE * 2, "brick"],
    [480, groundY - TILE * 3, "question"], [512, groundY - TILE * 3, "brick"],
    [640, groundY - TILE * 2, "brick"], [672, groundY - TILE * 2, "question"],
    [704, groundY - TILE * 4, "brick"], [736, groundY - TILE * 4, "question"],
    [880, groundY - TILE * 2, "brick"], [960, groundY - TILE * 3, "question"], [992, groundY - TILE * 3, "brick"],
    [1120, groundY - TILE * 2, "brick"], [1152, groundY - TILE * 2, "question"], [1184, groundY - TILE * 2, "brick"],
    [1280, groundY - TILE * 4, "brick"], [1312, groundY - TILE * 4, "question"], [1344, groundY - TILE * 2, "brick"],
    [1440, groundY - TILE * 2, "brick"], [1472, groundY - TILE * 3, "question"], [1504, groundY - TILE * 2, "brick"],
  ];
  blocks.forEach(([x, y, type]) => platforms.push({ x, y, w: TILE, h: TILE, type, used: false }));

  const pipes = [
    { x: 800, y: groundY - TILE * 2, w: TILE * 2, h: TILE * 2 },
    { x: 1200, y: groundY - TILE * 1.5, w: TILE * 2, h: TILE * 1.5 },
  ];
  pipes.forEach((p) => {
    platforms.push({ ...p, type: "pipe" });
    enemies.push({
      type: "piranha", x: p.x + TILE / 2, y: p.y - TILE,
      w: 32, h: 32, vx: 0, alive: true,
      emerged: false, timer: 1.5 + Math.random(), pipeTop: p.y,
      animFrame: 0, squish: 0,
    });
  });

  [[240, groundY - TILE], [560, groundY - TILE], [760, groundY - TILE * 4],
   [1040, groundY - TILE * 3], [1360, groundY - TILE * 5]].forEach(([x, y]) => {
    coins.push({ x: x + 8, y, w: 20, h: 20, collected: false, spin: 0 });
  });

  [[400, groundY - TILE, "goomba"], [720, groundY - TILE, "goomba"],
   [1080, groundY - TILE, "koopa"], [1400, groundY - TILE, "koopa"],
   [1680, groundY - TILE, "goomba"]].forEach(([x, , type]) => {
    enemies.push({
      type, x, y: groundY - TILE - 32, w: 32, h: 32,
      vx: type === "koopa" ? -45 : -55, alive: true,
      squish: 0, animFrame: 0, animTimer: 0,
      shell: false, shellVx: 0,
    });
  });

  flag = { x: 2200, y: groundY - TILE * 5, w: 32, h: TILE * 5 };
  player.x = 64;
  applyPlayerSize("small", false);
  player.y = groundY - player.h;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.jumping = false;
  player.jumpCut = false;
  player.invincible = 0;
  cameraX = 0;
}

function resetGame() {
  score = 0;
  lives = 3;
  level = 1;
  buildLevel(level);
  updateHUD();
}

function startLevel() {
  buildLevel(level);
  state = "playing";
  overlay.classList.add("hidden");
  canvas.focus();
  audio.resume();
  audio.startBGM();
  updateHUD();
}

function updateHUD() {
  document.getElementById("score").textContent = score;
  document.getElementById("lives").textContent = lives;
  document.getElementById("level").textContent = level;
}

function showOverlay(title, msg, showBtn = true) {
  document.getElementById("overlay-title").textContent = title;
  document.getElementById("overlay-msg").textContent = msg;
  startBtn.style.display = showBtn ? "inline-block" : "none";
  overlay.classList.remove("hidden");
}

function getMaxSpeed() {
  return input.run() ? RUN_MAX : WALK_MAX;
}

function startJump() {
  audio.playJump();
  const run = input.run();
  const speed = Math.abs(player.vx);
  const maxSpd = run ? RUN_MAX : WALK_MAX;
  const ratio = Math.min(speed / maxSpd, 1);
  let jumpPower = JUMP_WALK + (JUMP_RUN - JUMP_WALK) * ratio;
  if (run && ratio > 0.55) {
    jumpPower = JUMP_RUN;
    const target = RUN_MAX * RUN_JUMP_SPEED;
    if (speed < target) player.vx = player.facing * target;
  }
  player.vy = jumpPower;
  player.onGround = false;
  player.jumping = true;
  player.jumpCut = false;
}

function powerUp(next) {
  if (next === "big" && player.power === "small") {
    applyPlayerSize("big");
    audio.playPowerUp();
  } else if (next === "fire" && player.power !== "fire") {
    applyPlayerSize(player.power === "small" ? "big" : player.power);
    player.power = "fire";
    audio.playPowerUp();
  }
}

function downgradePlayer() {
  if (player.power === "fire") {
    player.power = "big";
    audio.playPipe();
  } else if (player.power === "big") {
    applyPlayerSize("small");
    player.invincible = 2;
    audio.playPipe();
  } else {
    loseLife();
  }
}

function spawnItem(type, x, y) {
  items.push({
    type, x, y, w: 32, h: 32,
    vx: 40, vy: -120, emerged: true,
  });
}

function hitBlockFromBelow(plat) {
  if (plat.type === "brick") {
    if (player.power !== "small") plat.broken = true;
  } else if (plat.type === "question" && !plat.used) {
    plat.used = true;
    plat.type = "used";
    if (!mushroomSpawned && player.power === "small") {
      mushroomSpawned = true;
      spawnItem("mushroom", plat.x, plat.y - 32);
    } else if (player.power === "big") {
      spawnItem("flower", plat.x, plat.y - 32);
    } else {
      coins.push({
        x: plat.x + 8, y: plat.y - 28, w: 20, h: 20,
        collected: false, spin: 0, popVy: -220,
      });
      score += 50;
      audio.playCoin();
    }
  }
}

function shootFireball() {
  if (player.power !== "fire" || player.shootCd > 0) return;
  fireballs.push({
    x: player.facing > 0 ? player.x + player.w : player.x - 16,
    y: player.y + player.h / 2,
    w: 16, h: 16, vx: player.facing * 320, vy: 0,
  });
  player.shootCd = 0.35;
  audio.playFireball();
}

function updateMovement(dt) {
  const left = input.left();
  const right = input.right();
  const maxSpeed = getMaxSpeed();
  const accel = player.onGround ? ACCEL_GROUND : ACCEL_AIR;
  player.running = input.run() && Math.abs(player.vx) > WALK_MAX * 0.45;

  if (left && !right) {
    player.facing = -1;
    if (player.vx > 0) player.vx -= FRICTION_TURN * dt;
    else player.vx -= accel * dt;
    player.vx = Math.max(player.vx, -maxSpeed);
  } else if (right && !left) {
    player.facing = 1;
    if (player.vx < 0) player.vx += FRICTION_TURN * dt;
    else player.vx += accel * dt;
    player.vx = Math.min(player.vx, maxSpeed);
  } else if (player.onGround) {
    if (player.vx > 0) player.vx = Math.max(0, player.vx - FRICTION * dt);
    else if (player.vx < 0) player.vx = Math.min(0, player.vx + FRICTION * dt);
  }

  if (input.jump() && player.onGround) startJump();
  if (input.shoot()) shootFireball();

  if (player.jumping && player.vy < 0) {
    if (!input.jumpHeld() && !player.jumpCut) {
      player.vy *= 0.52;
      player.jumpCut = true;
    }
  }

  let gravity = GRAVITY;
  if (player.vy < 0) {
    gravity = input.jumpHeld() && !player.jumpCut ? GRAVITY_HOLD : GRAVITY_RELEASE;
  }
  player.vy += gravity * dt;
  if (player.vy > MAX_FALL) player.vy = MAX_FALL;

  player.shootCd = Math.max(0, player.shootCd - dt);
  player.invincible = Math.max(0, player.invincible - dt);
  player.animTimer += dt;
  const animSpeed = player.running ? 0.08 : 0.12;
  if (player.animTimer >= animSpeed) {
    player.animTimer = 0;
    player.animFrame = (player.animFrame + 1) % 3;
  }
}

function resolvePlatform(p, dt) {
  p.onGround = false;
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  for (const plat of platforms) {
    if (!rectCollide(p, plat)) continue;
    const prevBottom = p.y + p.h - p.vy * dt;
    const prevTop = p.y - p.vy * dt;
    const prevRight = p.x + p.w - p.vx * dt;
    const prevLeft = p.x - p.vx * dt;

    if (p.vy > 0 && prevBottom <= plat.y + 6) {
      p.y = plat.y - p.h;
      p.vy = 0;
      p.onGround = true;
      p.jumping = false;
      p.jumpCut = false;
    } else if (p.vy < 0 && prevTop >= plat.y + plat.h - 6) {
      p.y = plat.y + plat.h;
      p.vy = 0;
      hitBlockFromBelow(plat);
    } else if (p.vx > 0 && prevRight <= plat.x + 4) {
      p.x = plat.x - p.w;
      p.vx = Math.abs(p.vx) > RUN_MAX * 0.7 ? p.vx * 0.2 : 0;
    } else if (p.vx < 0 && prevLeft >= plat.x + plat.w - 4) {
      p.x = plat.x + plat.w;
      p.vx = Math.abs(p.vx) > RUN_MAX * 0.7 ? p.vx * 0.2 : 0;
    }
  }
  platforms = platforms.filter((pl) => !pl.broken);
}

function stompEnemy(e) {
  if (e.type === "koopa" && !e.shell) {
    e.shell = true;
    e.vx = 0;
    e.h = 24;
    e.y += 8;
    player.vy = JUMP_WALK * 0.55;
    audio.playStomp();
    score += 100;
    return;
  }
  if (e.type === "koopa" && e.shell) {
    e.shellVx = player.facing * 280;
    player.vy = JUMP_WALK * 0.55;
    audio.playStomp();
    score += 100;
    return;
  }
  e.alive = false;
  e.squish = 1;
  player.vy = JUMP_WALK * 0.55;
  audio.playStomp();
  score += 100;
}

function hurtPlayer() {
  if (player.invincible > 0) return;
  downgradePlayer();
}

function updateEnemies(dt) {
  enemies.forEach((e) => {
    if (!e.alive) return;

    e.animTimer = (e.animTimer || 0) + dt;
    if (e.animTimer >= 0.25) {
      e.animTimer = 0;
      e.animFrame = (e.animFrame + 1) % 2;
    }

    if (e.type === "piranha") {
      e.timer -= dt;
      if (e.timer <= 0) {
        e.emerged = !e.emerged;
        e.y = e.emerged ? e.pipeTop - TILE : e.pipeTop - TILE / 2;
        e.timer = e.emerged ? 2 : 1.5 + Math.random();
        if (e.emerged) audio.playPipe();
      }
      if (e.emerged && rectCollide(player, e)) hurtPlayer();
      return;
    }

    if (e.shell && e.shellVx) {
      e.x += e.shellVx * dt;
      if (e.x < 20 || e.x > 2350) e.shellVx *= -1;
      enemies.forEach((o) => {
        if (o !== e && o.alive && rectCollide(e, o)) {
          o.alive = false;
          o.squish = 1;
          score += 100;
        }
      });
      if (rectCollide(player, e)) hurtPlayer();
      return;
    }

    if (e.shell) {
      if (rectCollide(player, e)) {
        if (player.vy > 0 && player.y + player.h - 8 < e.y + 12) stompEnemy(e);
        else hurtPlayer();
      }
      return;
    }

    e.x += e.vx * dt;
    let onGround = false;
    for (const plat of platforms) {
      if (plat.type === "ground" || plat.type === "pipe") {
        if (e.x + e.w > plat.x && e.x < plat.x + plat.w && Math.abs(e.y + e.h - plat.y) < 8) {
          onGround = true;
        }
      }
    }
    if (!onGround || e.x < 40 || e.x > 2320) e.vx *= -1;

    if (rectCollide(player, e)) {
      if (player.vy > 0 && player.y + player.h - 10 < e.y + e.h * 0.45) {
        stompEnemy(e);
      } else {
        hurtPlayer();
      }
    }
  });

  enemies = enemies.filter((e) => e.alive || e.squish > 0);
}

function update(dt) {
  if (state !== "playing") return;

  updateMovement(dt);
  resolvePlatform(player, dt);

  items.forEach((it) => {
    it.vy += GRAVITY * dt;
    it.x += it.vx * dt;
    it.y += it.vy * dt;
    for (const plat of platforms) {
      if (rectCollide(it, plat) && it.vy > 0) {
        it.y = plat.y - it.h;
        it.vy = 0;
        it.vx *= -1;
      }
    }
    if (rectCollide(player, it)) {
      powerUp(it.type === "flower" ? "fire" : "big");
      it.collected = true;
    }
  });
  items = items.filter((it) => !it.collected);

  fireballs = fireballs.filter((fb) => {
    fb.x += fb.vx * dt;
    if (fb.x < cameraX - 50 || fb.x > cameraX + canvas.width + 50) return false;
    for (const e of enemies) {
      if (e.alive && e.type !== "piranha" && rectCollide(fb, e)) {
        e.alive = false;
        e.squish = 1;
        score += 100;
        return false;
      }
    }
    return true;
  });

  coins.forEach((c) => {
    if (c.popVy !== undefined) {
      c.y += c.popVy * dt;
      c.popVy += GRAVITY * 0.6 * dt;
      if (c.y >= canvas.height - TILE - 20) {
        c.y = canvas.height - TILE - 20;
        delete c.popVy;
      }
    }
    c.spin = (c.spin + dt * 6) % (Math.PI * 2);
    if (!c.collected && rectCollide(player, c)) {
      c.collected = true;
      score += 50;
      audio.playCoin();
    }
  });

  if (player.y > canvas.height + 100) {
    audio.playDeath();
    loseLife();
  }

  updateEnemies(dt);

  enemies.forEach((e) => {
    if (e.squish > 0) e.squish -= dt * 2;
  });

  if (flag && player.x + player.w > flag.x) {
    audio.playClear();
    level++;
    if (level > 3) {
      state = "win";
      audio.stopBGM();
      showOverlay("恭喜通关!", `最终得分: ${score}`, true);
      startBtn.textContent = "再玩一次";
    } else {
      score += 500;
      startLevel();
    }
  }

  cameraX = Math.max(0, Math.min(player.x - 200, 2400 - canvas.width));
  updateHUD();
  input.clearJustPressed();
}

function loseLife() {
  lives--;
  audio.stopBGM();
  if (lives <= 0) {
    state = "gameover";
    showOverlay("游戏结束", `得分: ${score}`, true);
    startBtn.textContent = "重新开始";
  } else {
    player.x = Math.max(64, cameraX + 64);
    applyPlayerSize("small", false);
    player.y = canvas.height - TILE - player.h;
    player.vx = 0;
    player.vy = 0;
    player.onGround = true;
    player.invincible = 2;
    audio.startBGM();
    updateHUD();
  }
}

function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, "#5c94fc");
  g.addColorStop(1, "#8ec0ff");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  [[80, 50], [260, 80], [480, 40], [620, 70]].forEach(([x, y]) => {
    assets.tiles.drawTile(ctx, "cloud", x - cameraX * 0.25, y);
    assets.tiles.drawTile(ctx, "cloud", x - cameraX * 0.25 + 48, y + 8);
  });
}

function drawPlatforms() {
  platforms.forEach((p) => {
    const sx = p.x - cameraX;
    if (sx + p.w < -TILE || sx > canvas.width + TILE) return;

    if (p.type === "ground") {
      assets.tiles.fill(ctx, "ground", sx, p.y, p.w, p.h);
    } else if (p.type === "brick") {
      assets.tiles.fill(ctx, "brick", sx, p.y, p.w, p.h);
    } else if (p.type === "question") {
      assets.tiles.fill(ctx, "question", sx, p.y, p.w, p.h);
    } else if (p.type === "used") {
      assets.tiles.fill(ctx, "used", sx, p.y, p.w, p.h);
    } else if (p.type === "pipe") {
      assets.tiles.drawTile(ctx, "pipeTop", sx, p.y);
      assets.tiles.drawTile(ctx, "pipeTop", sx + TILE, p.y);
      for (let py = p.y + TILE; py < p.y + p.h; py += TILE) {
        assets.tiles.drawTile(ctx, "pipeBody", sx, py);
        assets.tiles.drawTile(ctx, "pipeBody", sx + TILE, py);
      }
    }
  });
}

function drawFlag() {
  if (!flag) return;
  const sx = flag.x - cameraX;
  assets.tiles.drawTile(ctx, "flagPole", sx, flag.y);
  for (let py = flag.y + TILE; py < flag.y + flag.h - TILE; py += TILE) {
    assets.tiles.drawTile(ctx, "flagPole", sx, py);
  }
  assets.tiles.drawTile(ctx, "flagBase", sx, flag.y + flag.h - TILE);
  assets.tiles.drawTile(ctx, "flagCloth", sx, flag.y + 16);
}

function drawFireballs() {
  fireballs.forEach((fb) => {
    const sx = fb.x - cameraX;
    assets.fireball.drawFrame(ctx, "ball", sx, fb.y);
  });
}

function render() {
  drawSky();
  drawPlatforms();
  drawFlag();
  coins.forEach((c) => {
    if (!c.collected) drawCoinSprite(ctx, assets, c, c.x - cameraX);
  });
  items.forEach((it) => drawItemSprite(ctx, assets, it, it.x - cameraX));
  drawFireballs();
  enemies.forEach((e) => {
    if (!e.alive && e.squish <= 0) return;
    drawEnemySprite(ctx, assets, e, e.x - cameraX);
  });

  const sx = player.x - cameraX;
  const sy = player.y;
  if (player.invincible <= 0 || Math.floor(player.invincible * 10) % 2 === 0) {
    drawPlayerSprite(ctx, assets, player, sx, sy);
  }

  if (player.running && player.onGround && Math.abs(player.vx) > WALK_MAX * 0.6) {
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(sx - player.facing * (10 + i * 8), sy + player.h - 4 - i * 2, 6 - i * 2, 2);
    }
  }
}

startBtn.addEventListener("click", () => {
  startBtn.textContent = "开始游戏";
  if (state === "gameover" || state === "win" || state === "menu") resetGame();
  startLevel();
});

window.addEventListener("keydown", (e) => {
  if (state === "menu" && e.code === "Space") {
    resetGame();
    startLevel();
  }
});

resetGame();
startGameLoop((dt) => update(dt), render);
