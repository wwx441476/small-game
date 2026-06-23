/**
 * Shared input handler for canvas games
 */
export class InputHandler {
  constructor() {
    this.keys = {};
    this.justPressed = {};

    window.addEventListener("keydown", (e) => {
      if (!this.keys[e.code]) {
        this.justPressed[e.code] = true;
      }
      this.keys[e.code] = true;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener("blur", () => {
      this.keys = {};
      this.justPressed = {};
    });
  }

  isDown(code) {
    return !!this.keys[code];
  }

  wasPressed(code) {
    return !!this.justPressed[code];
  }

  clearJustPressed() {
    this.justPressed = {};
  }

  left() {
    return this.isDown("ArrowLeft") || this.isDown("KeyA");
  }

  right() {
    return this.isDown("ArrowRight") || this.isDown("KeyD");
  }

  up() {
    return this.isDown("ArrowUp") || this.isDown("KeyW");
  }

  down() {
    return this.isDown("ArrowDown") || this.isDown("KeyS");
  }

  jump() {
    return this.wasPressed("Space") || this.wasPressed("ArrowUp") || this.wasPressed("KeyW");
  }

  jumpHeld() {
    return this.isDown("Space") || this.isDown("ArrowUp") || this.isDown("KeyW");
  }

  run() {
    return this.isDown("ShiftLeft") || this.isDown("ShiftRight")
      || this.isDown("KeyX") || this.isDown("KeyK");
  }

  shoot() {
    return this.wasPressed("KeyJ") || this.wasPressed("KeyZ") || this.isDown("KeyJ") || this.isDown("KeyZ");
  }
}

/** Simple AABB collision detection */
export function rectCollide(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/** Game loop helper */
export function startGameLoop(update, render) {
  let lastTime = 0;
  function loop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

/** Draw pixel-style text */
export function drawText(ctx, text, x, y, size = 16, color = "#fff") {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = "left";
  ctx.fillText(text, x, y);
}
