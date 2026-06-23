#!/usr/bin/env python3
"""生成魔塔扩展所需的像素图块、精灵、图标与简易音效 WAV。"""
import os
import struct
import math
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def write_png(path, width, height, pixels):
    """pixels: flat list of (r,g,b) per pixel row-major."""
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)

    raw = b""
    for y in range(height):
        raw += b"\x00"
        for x in range(width):
            r, g, b = pixels[y * width + x]
            raw += bytes([r, g, b])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(data)


def fill(w, h, color):
    return [color] * (w * h)


def rect(pixels, w, h, x0, y0, x1, y1, color):
    for y in range(y0, y1):
        for x in range(x0, x1):
            if 0 <= x < w and 0 <= y < h:
                pixels[y * w + x] = color


def draw_tile_floor(w, h):
    c1, c2 = (72, 70, 74), (58, 56, 60)
    pixels = []
    for y in range(h):
        for x in range(w):
            pixels.append(c1 if (x // 8 + y // 8) % 2 == 0 else c2)
    return pixels


def draw_tile_wall(w, h):
    pixels = fill(w, h, (130, 90, 55))
    for y in range(0, h, 6):
        rect(pixels, w, h, 0, y, w, y + 2, (100, 70, 40))
    for x in range(0, w, 6):
        rect(pixels, w, h, x, 0, x + 2, h, (100, 70, 40))
    return pixels


def draw_door(w, h, color):
    pixels = draw_tile_floor(w, h)
    rect(pixels, w, h, 10, 6, w - 10, h - 6, (140, 100, 60))
    rect(pixels, w, h, w // 2 - 2, 8, w // 2 + 2, h - 8, (100, 70, 40))
    rect(pixels, w, h, 12, h // 2 - 6, w - 12, h // 2 + 6, color)
    return pixels


def draw_stairs(w, h, up=True):
    pixels = draw_tile_floor(w, h)
    c = (180, 160, 120) if up else (140, 120, 90)
    for i in range(5):
        y = h - 8 - i * 6
        rect(pixels, w, h, 6 + i * 3, y, w - 6, y + 5, c)
    return pixels


def draw_fake_wall(w, h):
    pixels = draw_tile_wall(w, h)
    rect(pixels, w, h, 4, 4, w - 4, h - 4, (95, 85, 75))
    return pixels


def draw_shop(w, h):
    pixels = draw_tile_floor(w, h)
    rect(pixels, w, h, 6, 10, w - 6, h - 6, (200, 50, 50))
    rect(pixels, w, h, 10, 6, w - 10, 14, (255, 200, 50))
  # 招牌
    return pixels


def draw_hero(w, h):
    pixels = draw_tile_floor(w, h)
    rect(pixels, w, h, 16, 8, 32, 20, (255, 220, 180))
    rect(pixels, w, h, 14, 20, 34, 36, (180, 190, 210))
    rect(pixels, w, h, 10, 36, 18, 44, (160, 170, 190))
    rect(pixels, w, h, 30, 36, 38, 44, (160, 170, 190))
    rect(pixels, w, h, 34, 14, 44, 30, (200, 200, 220))
    return pixels


def draw_monster(w, h, body, eye=(255, 255, 0)):
    pixels = draw_tile_floor(w, h)
    rect(pixels, w, h, 10, 14, w - 10, h - 8, body)
    rect(pixels, w, h, 14, 10, 22, 18, eye)
    rect(pixels, w, h, w - 22, 10, w - 14, 18, eye)
    return pixels


def draw_icon(size):
    pixels = fill(size, size, (30, 25, 50))
    margin = size // 6
    rect(pixels, size, size, margin, margin, size - margin, size - margin, (180, 140, 60))
    rect(pixels, size, size, size // 3, size // 4, 2 * size // 3, size // 2, (60, 100, 200))
    return pixels


def write_wav(path, freq=440, duration=0.15, volume=0.3):
    """生成简易单音 WAV。"""
    sample_rate = 22050
    n = int(sample_rate * duration)
    samples = []
    for i in range(n):
        t = i / sample_rate
        v = volume * math.sin(2 * math.pi * freq * t)
        # 淡出
        v *= max(0, 1 - i / n)
        samples.append(int(max(-32767, min(32767, v * 32767))))
    raw = struct.pack("<" + "h" * len(samples), *samples)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(b"RIFF")
        f.write(struct.pack("<I", 36 + len(raw)))
        f.write(b"WAVEfmt ")
        f.write(struct.pack("<IHHIIHH", 16, 1, 1, sample_rate, sample_rate * 2, 2, 16))
        f.write(b"data")
        f.write(struct.pack("<I", len(raw)))
        f.write(raw)


def main():
    size = 48
    tiles_dir = os.path.join(ROOT, "assets", "tiles")
    sprites_dir = os.path.join(ROOT, "assets", "sprites")
    audio_dir = os.path.join(ROOT, "assets", "audio")
    icons_dir = os.path.join(ROOT, "icons")

    write_png(os.path.join(tiles_dir, "floor.png"), size, size, draw_tile_floor(size, size))
    write_png(os.path.join(tiles_dir, "wall.png"), size, size, draw_tile_wall(size, size))
    write_png(os.path.join(tiles_dir, "door_yellow.png"), size, size, draw_door(size, size, (220, 200, 60)))
    write_png(os.path.join(tiles_dir, "door_blue.png"), size, size, draw_door(size, size, (60, 120, 220)))
    write_png(os.path.join(tiles_dir, "door_red.png"), size, size, draw_door(size, size, (200, 60, 60)))
    write_png(os.path.join(tiles_dir, "stairs_up.png"), size, size, draw_stairs(size, size, True))
    write_png(os.path.join(tiles_dir, "stairs_down.png"), size, size, draw_stairs(size, size, False))
    write_png(os.path.join(tiles_dir, "fake_wall.png"), size, size, draw_fake_wall(size, size))
    write_png(os.path.join(tiles_dir, "shop.png"), size, size, draw_shop(size, size))

    write_png(os.path.join(sprites_dir, "hero.png"), size, size, draw_hero(size, size))
    monsters = {
        "slime": (80, 200, 80),
        "slime_red": (200, 80, 80),
        "bat": (120, 80, 160),
        "skeleton": (200, 200, 200),
        "guard": (100, 100, 140),
        "knight": (160, 160, 180),
        "boss": (180, 60, 60),
    }
    for name, color in monsters.items():
        write_png(os.path.join(sprites_dir, f"{name}.png"), size, size, draw_monster(size, size, color))

    # 道具小图标叠在格子上
    items = {
        "yellow_key": (220, 200, 60),
        "blue_key": (60, 120, 220),
        "red_key": (200, 60, 60),
        "red_potion": (200, 60, 60),
        "blue_potion": (60, 120, 220),
        "yellow_potion": (220, 200, 60),
        "sacred_sword": (220, 220, 255),
        "sacred_shield": (180, 200, 255),
        "earthquake": (140, 100, 60),
        "flyer": (200, 180, 255),
        "red_gem": (220, 60, 60),
        "blue_gem": (60, 120, 220),
    }
    for name, color in items.items():
        p = draw_tile_floor(size, size)
        rect(p, size, size, 14, 14, size - 14, size - 14, color)
        write_png(os.path.join(sprites_dir, f"{name}.png"), size, size, p)

    for sz in (16, 48, 128):
        write_png(os.path.join(icons_dir, f"icon{sz}.png"), sz, sz, draw_icon(sz))

    write_wav(os.path.join(audio_dir, "door.wav"), 600, 0.12, 0.25)
    write_wav(os.path.join(audio_dir, "battle.wav"), 180, 0.2, 0.35)
    write_wav(os.path.join(audio_dir, "upgrade.wav"), 880, 0.25, 0.3)
    write_wav(os.path.join(audio_dir, "win.wav"), 660, 0.5, 0.35)

    print("Assets generated at", ROOT)


if __name__ == "__main__":
    main()
