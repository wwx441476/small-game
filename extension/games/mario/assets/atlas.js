import { drawSprite } from "../../../shared/js/pixelArt.js";
import { PAL } from "./palette.js";
import { TILES } from "./tiles.js";
import {
  SMALL, BIG, FIRE, GOOMBA, KOOPA, PIRANHA, MUSHROOM, FLOWER, COIN,
} from "./sprites.js";

/** 将多帧 16px 精灵烘焙为横向精灵表 Canvas */
export class SpriteSheet {
  constructor(frames, cellW = 16, cellH = 16, scale = 2) {
    this.scale = scale;
    this.cellW = cellW * scale;
    this.cellH = cellH * scale;
    this.names = Object.keys(frames);
    this.index = {};
    this.names.forEach((name, i) => { this.index[name] = i; });

    this.canvas = document.createElement("canvas");
    this.canvas.width = this.cellW * this.names.length;
    this.canvas.height = this.cellH;
    const ctx = this.canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    this.names.forEach((name, i) => {
      drawSprite(ctx, frames[name], PAL, i * this.cellW, 0, scale);
    });
  }

  drawFrame(ctx, name, x, y, flipX = false) {
    const i = this.index[name];
    if (i === undefined) return;
    const sx = i * this.cellW;
    if (flipX) {
      ctx.save();
      ctx.translate(x + this.cellW, y);
      ctx.scale(-1, 1);
      ctx.drawImage(this.canvas, sx, 0, this.cellW, this.cellH, 0, 0, this.cellW, this.cellH);
      ctx.restore();
    } else {
      ctx.drawImage(this.canvas, sx, 0, this.cellW, this.cellH, x, y, this.cellW, this.cellH);
    }
  }
}

/** 单帧图块 tileset 精灵表 */
export class TileSheet {
  constructor(tiles, scale = 2) {
    this.scale = scale;
    this.size = 16 * scale;
    this.names = Object.keys(tiles);
    this.index = {};
    this.names.forEach((name, i) => { this.index[name] = i; });

    this.canvas = document.createElement("canvas");
    this.canvas.width = this.size * this.names.length;
    this.canvas.height = this.size;
    const ctx = this.canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    this.names.forEach((name, i) => {
      drawSprite(ctx, tiles[name], PAL, i * this.size, 0, scale);
    });
  }

  drawTile(ctx, name, x, y) {
    const i = this.index[name];
    if (i === undefined) return;
    ctx.drawImage(this.canvas, i * this.size, 0, this.size, this.size, x, y, this.size, this.size);
  }

  fill(ctx, name, x, y, w, h) {
    for (let ty = y; ty < y + h; ty += this.size) {
      for (let tx = x; tx < x + w; tx += this.size) {
        this.drawTile(ctx, name, tx, ty);
      }
    }
  }
}

const COIN_SPIN2 = [
  "..YY..",".YWWY.",".YWWY.","..YY..",
  "......","......","......","......",
  "......","......","......","......",
  "......","......","......","......",
  "......","......","......","......",
  "......","......","......","......",
  "......","......","......","......",
  "......","......","......","......",
];

const FIREBALL = {
  ball: [
    "..FFFF..",".FFFFFF.",".FFFFFF.","..FFFF..",
    "........","........","........","........",
    "........","........","........","........",
    "........","........","........","........",
    "........","........","........","........",
    "........","........","........","........",
  ],
};

/** 预烘焙全部 16px 素材包精灵表 */
export function loadMarioAssets() {
  return {
    scale: 2,
    tileSize: 32,
    tiles: new TileSheet(TILES, 2),
    marioSmall: new SpriteSheet(SMALL, 16, 16, 2),
    marioBig: new SpriteSheet(BIG, 16, 32, 2),
    marioFire: new SpriteSheet(FIRE, 16, 32, 2),
    goomba: new SpriteSheet(GOOMBA, 16, 16, 2),
    koopa: new SpriteSheet(KOOPA, 16, 16, 16, 2),
    piranha: new SpriteSheet(PIRANHA, 16, 16, 2),
    mushroom: new SpriteSheet({ stand: MUSHROOM }, 16, 16, 2),
    flower: new SpriteSheet({ stand: FLOWER }, 16, 16, 2),
    coin: new SpriteSheet({ spin1: COIN, spin2: COIN_SPIN2 }, 16, 16, 2),
    fireball: new SpriteSheet(FIREBALL, 8, 8, 2),
  };
}

export function marioSheet(assets, power) {
  if (power === "fire") return assets.marioFire;
  if (power === "big") return assets.marioBig;
  return assets.marioSmall;
}

export function playerAnimFrame(player) {
  if (!player.onGround) return "jump";
  if (Math.abs(player.vx) < 30) return "stand";
  return ["walk1", "walk2", "walk3"][player.animFrame % 3];
}

export function drawPlayerSprite(ctx, assets, player, sx, sy) {
  const sheet = marioSheet(assets, player.power);
  const frame = playerAnimFrame(player);
  const sh = sheet.cellH;
  const sw = sheet.cellW;
  sheet.drawFrame(ctx, frame, sx + (player.w - sw) / 2, sy + player.h - sh, player.facing < 0);
}

export function drawEnemySprite(ctx, assets, e, sx) {
  if (e.type === "goomba") {
    if (e.squish > 0) {
      assets.goomba.drawFrame(ctx, "squish", sx + (e.w - 32) / 2, e.y + e.h - 32);
      return;
    }
    const f = e.animFrame % 2 ? "walk2" : "walk1";
    assets.goomba.drawFrame(ctx, f, sx + (e.w - 32) / 2, e.y + e.h - 32);
    return;
  }
  if (e.type === "koopa") {
    if (e.shell) {
      assets.koopa.drawFrame(ctx, "shell", sx + (e.w - 32) / 2, e.y + e.h - 32);
      return;
    }
    const f = e.animFrame % 2 ? "walk2" : "walk1";
    assets.koopa.drawFrame(ctx, f, sx + (e.w - 32) / 2, e.y + e.h - 32);
    return;
  }
  if (e.type === "piranha") {
    const f = e.emerged ? "up" : "down";
    assets.piranha.drawFrame(ctx, f, sx + (e.w - 32) / 2, e.y + e.h - 32);
  }
}

export function drawCoinSprite(ctx, assets, c, sx) {
  const wobble = Math.abs(Math.cos(c.spin));
  const frame = wobble > 0.35 ? "spin1" : "spin2";
  assets.coin.drawFrame(ctx, frame, sx + 10 - 16, c.y + 10 - 16);
}

export function drawItemSprite(ctx, assets, item, sx) {
  const sheet = item.type === "flower" ? assets.flower : assets.mushroom;
  sheet.drawFrame(ctx, "stand", sx + (item.w - 32) / 2, item.y + item.h - 32);
}

export function exportSheetPNG(sheet, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = sheet.canvas.toDataURL("image/png");
  link.click();
}
