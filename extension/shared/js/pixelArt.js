/** Draw a pixel sprite from string rows (. = transparent, other chars = palette keys) */
function paletteColor(palette, key) {
  return palette[key] ?? palette[key.toUpperCase()] ?? palette[key.toLowerCase()];
}

export function drawSprite(ctx, rows, palette, x, y, scale = 1, flipX = false) {
  const h = rows.length;
  const w = rows[0].length;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const ci = flipX ? w - 1 - c : c;
      const key = rows[r][ci];
      if (key === "." || key === " ") continue;
      const color = paletteColor(palette, key);
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
    }
  }
}

/** Draw sprite rotated around its center (0=up, 1=right, 2=down, 3=left) */
export function drawSpriteRotated(ctx, rows, palette, cx, cy, scale, dir) {
  const w = rows[0].length * scale;
  const h = rows.length * scale;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((dir * Math.PI) / 2);
  drawSprite(ctx, rows, palette, -w / 2, -h / 2, scale);
  ctx.restore();
}

/** Tile a small pattern across a rectangle */
export function fillPattern(ctx, pattern, palette, x, y, w, h, scale = 1) {
  const pw = pattern[0].length * scale;
  const ph = pattern.length * scale;
  for (let ty = y; ty < y + h; ty += ph) {
    for (let tx = x; tx < x + w; tx += pw) {
      drawSprite(ctx, pattern, palette, tx, ty, scale);
    }
  }
}

/** Enable crisp pixel scaling on canvas */
export function setupPixelCanvas(ctx) {
  ctx.imageSmoothingEnabled = false;
}
