import { InputHandler, rectCollide, startGameLoop } from "../../js/engine.js";
import { drawSprite, fillPattern, setupPixelCanvas } from "../../js/pixelArt.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
setupPixelCanvas(ctx);
const input = new InputHandler();

const MARIO_PAL = {
  H: "#6b3000", R: "#e52521", D: "#b01010", B: "#0066ff", L: "#0055dd",
  S: "#ffcc99", K: "#4a0500", W: "#ffffff", O: "#c87000", M: "#6b2800",
  Y: "#ffd700", G: "#00a800", T: "#00d800", V: "#008800",
  C: "#80d010", E: "#c84c0c", Q: "#c87b00", U: "#8b6914",
};

const MARIO_STAND = [
  "....hhhh....",
  "...hhhhhh...",
  "...hssssh...",
  "..hssssssh..",
  ".hsskkkssh..",
  ".hsskkkssh..",
  "..hhrrrrhh..",
  "...rrrrrr...",
  "..rrrrrrrr..",
  "..bb....bb..",
  "..bb....bb..",
  "..kk....kk..",
];

const MARIO_WALK_A = [
  "....hhhh....",
  "...hhhhhh...",
  "...hssssh...",
  "..hssssssh..",
  ".hsskkkssh..",
  ".hsskkkssh..",
  "..hhrrrrhh..",
  "...rrrrrr...",
  "..rrrrrrrr..",
  "..bb...bb...",
  ".bb.....bb..",
  ".kk.....kk..",
];

const MARIO_WALK_B = [
  "....hhhh....",
  "...hhhhhh...",
  "...hssssh...",
  "..hssssssh..",
  ".hsskkkssh..",
  ".hsskkkssh..",
  "..hhrrrrhh..",
  "...rrrrrr...",
  "..rrrrrrrr..",
  "...bb..bb...",
  "...bb..bb...",
  "...kk..kk...",
];

const MARIO_JUMP = [
  "....hhhh....",
  "...hhhhhh...",
  "...hssssh...",
  "..hssssssh..",
  ".hsskkkssh..",
  ".hsskkkssh..",
  "..hhrrrrhh..",
  "...rrrrrr...",
  "..rrrrrrrr..",
  "..bb....bb..",
  ".bb......bb.",
  ".kk......kk.",
];

const GOOMBA = [
  "..bbbbbbbb..",
  ".bwwwwwwwwb.",
  ".bwkkkkkwwb.",
  ".bwkwwkwwkb.",
  ".bwwwwwwwwb.",
  "..bbbbbbbb..",
  "...bb..bb...",
  "...kk..kk...",
];

const GOOMBA_SQUISH = [
  "............",
  "............",
  "..bbbbbbbb..",
  ".bwwwwwwwwb.",
  ".bwwwwwwwwb.",
  "..bbbbbbbb..",
  "............",
  "............",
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

const TILE_QUESTION = [
  "yyyyyyyy",
  "yqqqqqqy",
  "yqwwwwqy",
  "yqwqqwqy",
  "yqwqqwqy",
  "yqwwwwqy",
  "yqqqqqqy",
  "yyyyyyyy",
];

const TILE_USED = [
  "uuuuuuuu",
  "ummmmmmu",
  "ummmmmmu",
  "ummmmmmu",
  "ummmmmmu",
  "ummmmmmu",
  "ummmmmmu",
  "uuuuuuuu",
];

const TILE_GROUND = [
  "eeeeeeee",
  "cccccccc",
  "gggggggg",
  "gg.ggg.g",
  "gggggggg",
  "gg.ggg.g",
  "gggggggg",
  "gg.ggg.g",
];

const GROUND_PAL = { e: "#c84c0c", c: "#80d010", g: "#00a800", ".": "#008800" };

const COIN_SPRITE = [
  "..yyyy..",
  ".ywwwwy.",
  ".ywyywy.",
  ".ywwwwy.",
  "..yyyy..",
];

const COIN_PAL = { y: "#ffd700", w: "#fff8a0" };

const GOOMBA_PAL = {
  b: "#8b4513", w: "#ffffff", k: "#222222",
};

const SPRITE_SCALE = 2;

const TILE = 40;

// 经典马里奥物理参数（加速跑 / 加速跳 / 可变高度跳）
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
  x: 80, y: 0, w: 28, h: 36,
  vx: 0, vy: 0,
  onGround: false,
  facing: 1,
  running: false,
  jumping: false,
  jumpCut: false,
  animFrame: 0,
  animTimer: 0,
};

let platforms = [];
let enemies = [];
let coins = [];
let flag = null;

function buildLevel(lv) {
  platforms = [];
  enemies = [];
  coins = [];
  const groundY = canvas.height - TILE;

  for (let x = 0; x < 2400; x += TILE) {
    platforms.push({ x, y: groundY, w: TILE, h: TILE, type: "ground" });
  }

  const blocks = [
    [400, groundY - TILE * 2, "brick"], [440, groundY - TILE * 2, "question"], [480, groundY - TILE * 2, "brick"],
    [600, groundY - TILE * 3, "question"], [640, groundY - TILE * 3, "brick"],
    [800, groundY - TILE * 2, "brick"], [840, groundY - TILE * 2, "question"],
    [880, groundY - TILE * 4, "brick"], [920, groundY - TILE * 4, "question"],
    [1100, groundY - TILE * 2, "brick"], [1200, groundY - TILE * 3, "question"], [1240, groundY - TILE * 3, "brick"],
    [1400, groundY - TILE * 2, "brick"], [1440, groundY - TILE * 2, "question"], [1480, groundY - TILE * 2, "brick"],
    [1600, groundY - TILE * 4, "brick"], [1640, groundY - TILE * 4, "question"], [1680, groundY - TILE * 2, "brick"],
    [1800, groundY - TILE * 2, "brick"], [1840, groundY - TILE * 3, "question"], [1880, groundY - TILE * 2, "brick"],
  ];
  blocks.forEach(([x, y, type]) => platforms.push({ x, y, w: TILE, h: TILE, type, used: false }));

  platforms.push({ x: 1000, y: groundY - TILE, w: TILE * 2, h: TILE * 2, type: "pipe" });
  platforms.push({ x: 1500, y: groundY - TILE * 1.5, w: TILE * 2, h: TILE * 1.5, type: "pipe" });

  [[300, groundY - TILE], [700, groundY - TILE], [950, groundY - TILE * 4],
   [1300, groundY - TILE * 3], [1700, groundY - TILE * 5]].forEach(([x, y]) => {
    coins.push({ x: x + 10, y, w: 20, h: 20, collected: false, spin: 0 });
  });

  [[500, groundY - TILE], [900, groundY - TILE], [1350, groundY - TILE], [1750, groundY - TILE]].forEach(([x]) => {
    enemies.push({ x, y: groundY - TILE - 28, w: 28, h: 28, vx: -60, alive: true, squish: 0 });
  });

  flag = { x: 2200, y: groundY - TILE * 5, w: 20, h: TILE * 5 };
  player.x = 80;
  player.y = groundY - player.h;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.jumping = false;
  player.jumpCut = false;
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
  const run = input.run();
  const speed = Math.abs(player.vx);
  const maxSpd = run ? RUN_MAX : WALK_MAX;
  const ratio = Math.min(speed / maxSpd, 1);

  let jumpPower = JUMP_WALK + (JUMP_RUN - JUMP_WALK) * ratio;
  if (run && ratio > 0.55) {
    jumpPower = JUMP_RUN;
    const target = RUN_MAX * RUN_JUMP_SPEED;
    if (speed < target) {
      player.vx = player.facing * target;
    }
  }

  player.vy = jumpPower;
  player.onGround = false;
  player.jumping = true;
  player.jumpCut = false;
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

  if (player.jumping && player.vy < 0) {
    if (!input.jumpHeld()) {
      if (!player.jumpCut) {
        player.vy *= 0.52;
        player.jumpCut = true;
      }
    }
  }

  let gravity = GRAVITY;
  if (player.vy < 0) {
    gravity = input.jumpHeld() && !player.jumpCut ? GRAVITY_HOLD : GRAVITY_RELEASE;
  }
  player.vy += gravity * dt;
  if (player.vy > MAX_FALL) player.vy = MAX_FALL;

  player.animTimer += dt;
  const animSpeed = player.running ? 0.08 : 0.12;
  if (player.animTimer >= animSpeed) {
    player.animTimer = 0;
    player.animFrame = (player.animFrame + 1) % 3;
  }
}

function hitBlockFromBelow(plat) {
  if (plat.type === "brick") {
    plat.broken = true;
  } else if (plat.type === "question" && !plat.used) {
    plat.used = true;
    plat.type = "used";
    coins.push({
      x: plat.x + 10,
      y: plat.y - 28,
      w: 20, h: 20,
      collected: false,
      spin: 0,
      popVy: -220,
    });
    score += 50;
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
      if (Math.abs(p.vx) > RUN_MAX * 0.7) p.vx *= 0.2;
      else p.vx = 0;
    } else if (p.vx < 0 && prevLeft >= plat.x + plat.w - 4) {
      p.x = plat.x + plat.w;
      if (Math.abs(p.vx) > RUN_MAX * 0.7) p.vx *= 0.2;
      else p.vx = 0;
    }
  }
  platforms = platforms.filter((pl) => !pl.broken);
}

function update(dt) {
  if (state !== "playing") return;

  updateMovement(dt);
  resolvePlatform(player, dt);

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
  });

  if (player.y > canvas.height + 100) loseLife();

  enemies.forEach((e) => {
    if (!e.alive) return;
    e.x += e.vx * dt;
    let onGround = false;
    for (const plat of platforms) {
      if (plat.type === "ground" || plat.type === "pipe") {
        if (e.x + e.w > plat.x && e.x < plat.x + plat.w && Math.abs(e.y + e.h - plat.y) < 8) {
          onGround = true;
        }
      }
    }
    if (!onGround || e.x < 50 || e.x > 2300) e.vx *= -1;

    if (rectCollide(player, e)) {
      if (player.vy > 0 && player.y + player.h - 10 < e.y + e.h * 0.5) {
        e.alive = false;
        e.squish = 1;
        player.vy = JUMP_WALK * 0.55;
        score += 100;
      } else {
        loseLife();
      }
    }
  });

  coins.forEach((c) => {
    if (!c.collected && rectCollide(player, c)) {
      c.collected = true;
      score += 50;
    }
  });

  if (flag && player.x + player.w > flag.x) {
    level++;
    if (level > 3) {
      state = "win";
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
  if (lives <= 0) {
    state = "gameover";
    showOverlay("游戏结束", `得分: ${score}`, true);
    startBtn.textContent = "重新开始";
  } else {
    player.x = Math.max(80, cameraX + 80);
    player.y = canvas.height - TILE - player.h;
    player.vx = 0;
    player.vy = 0;
    player.onGround = true;
    updateHUD();
  }
}

function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, "#5c94fc");
  g.addColorStop(1, "#8ec0ff");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cloud = [
    "....wwww....",
    "..wwwwwwww..",
    ".wwwwwwwwww.",
    ".wwwwwwwwww.",
    "..wwwwwwww..",
    "....wwww....",
  ];
  [[100, 60], [300, 90], [550, 50]].forEach(([x, y]) => {
    drawSprite(ctx, cloud, { w: "rgba(255,255,255,0.9)" }, x - cameraX * 0.3, y, 3);
  });
}

function drawPlatforms() {
  platforms.forEach((p) => {
    const sx = p.x - cameraX;
    if (sx + p.w < 0 || sx > canvas.width) return;
    if (p.type === "ground") {
      fillPattern(ctx, TILE_GROUND, GROUND_PAL, sx, p.y, p.w, p.h, 5);
    } else if (p.type === "brick") {
      fillPattern(ctx, TILE_BRICK, MARIO_PAL, sx, p.y, p.w, p.h, 5);
    } else if (p.type === "question") {
      fillPattern(ctx, TILE_QUESTION, MARIO_PAL, sx, p.y, p.w, p.h, 5);
    } else if (p.type === "used") {
      fillPattern(ctx, TILE_USED, MARIO_PAL, sx, p.y, p.w, p.h, 5);
    } else if (p.type === "pipe") {
      ctx.fillStyle = "#008800";
      ctx.fillRect(sx, p.y, p.w, p.h);
      for (let i = 0; i < p.w; i += 8) {
        ctx.fillStyle = i % 16 === 0 ? "#00d800" : "#00a800";
        ctx.fillRect(sx + i, p.y, 8, p.h);
      }
      ctx.fillStyle = "#00d800";
      ctx.fillRect(sx - 4, p.y, p.w + 8, 14);
      ctx.fillStyle = "#008800";
      ctx.fillRect(sx + 2, p.y + 14, 6, p.h - 14);
      ctx.fillStyle = "#00a800";
      ctx.fillRect(sx + p.w - 8, p.y + 14, 6, p.h - 14);
    }
  });
}

function drawPlayer() {
  const sx = player.x - cameraX;
  const sy = player.y;
  const f = player.facing;

  if (player.running && player.onGround && Math.abs(player.vx) > WALK_MAX * 0.6) {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(sx - f * (12 + i * 10), sy + player.h - 6 - i * 2, 8 - i * 2, 2);
    }
  }

  let sprite = MARIO_STAND;
  if (!player.onGround) sprite = MARIO_JUMP;
  else if (Math.abs(player.vx) > 30) {
    sprite = player.animFrame % 2 ? MARIO_WALK_A : MARIO_WALK_B;
  }

  const sw = sprite[0].length * SPRITE_SCALE;
  const sh = sprite.length * SPRITE_SCALE;
  drawSprite(ctx, sprite, MARIO_PAL, sx + (player.w - sw) / 2, sy + player.h - sh, SPRITE_SCALE, f < 0);
}

function drawEnemies() {
  enemies.forEach((e) => {
    if (!e.alive && e.squish <= 0) return;
    const sx = e.x - cameraX;
    if (e.squish > 0) {
      const sw = GOOMBA_SQUISH[0].length * SPRITE_SCALE;
      drawSprite(ctx, GOOMBA_SQUISH, GOOMBA_PAL, sx + (e.w - sw) / 2, e.y + e.h - 6 * SPRITE_SCALE, SPRITE_SCALE);
      e.squish -= 0.02;
      return;
    }
    const sw = GOOMBA[0].length * SPRITE_SCALE;
    drawSprite(ctx, GOOMBA, GOOMBA_PAL, sx + (e.w - sw) / 2, e.y + e.h - GOOMBA.length * SPRITE_SCALE, SPRITE_SCALE);
  });
}

function drawCoins() {
  coins.forEach((c) => {
    if (c.collected) return;
    const sx = c.x - cameraX;
    const wobble = Math.abs(Math.cos(c.spin));
    const scale = wobble > 0.3 ? 2 : 1;
    const sw = COIN_SPRITE[0].length * scale;
    drawSprite(ctx, COIN_SPRITE, COIN_PAL, sx + 10 - sw / 2, c.y + 10 - COIN_SPRITE.length * scale / 2, scale);
  });
}

function drawFlag() {
  if (!flag) return;
  const sx = flag.x - cameraX;
  ctx.fillStyle = "#888";
  ctx.fillRect(sx + 2, flag.y, 4, flag.h);
  ctx.fillStyle = "#666";
  ctx.fillRect(sx, flag.y + flag.h - 8, 8, 8);

  const flagSprite = [
    "gggggg",
    "gggg..",
    "gggg..",
    "gg....",
    "gg....",
    "g.....",
  ];
  drawSprite(ctx, flagSprite, { g: "#00cc00" }, sx + 6, flag.y + 4, 3);
}

function render() {
  drawSky();
  drawPlatforms();
  drawFlag();
  drawCoins();
  drawEnemies();
  drawPlayer();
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
