#!/usr/bin/env python3
"""Генерирует иконки Android (без внешних зависимостей).

Рисует четырёхлучевой сюрикен цвета слоновой кости на тушевом фоне с киноварным центром.
Запуск: python3 scripts/make-icons.py  — перезаписывает PNG в android/app/src/main/res.
"""
import math
import os
import struct
import zlib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")

INK = (8, 9, 12)
IVORY = (236, 230, 218)
VERMILION = (214, 74, 62)

SS = 3  # суперсэмплинг для сглаживания


def star_polygon(cx, cy, r):
    """Восьмиугольник: 4 длинных луча и 4 коротких (сюрикен)."""
    pts = []
    for k in range(8):
        a = -math.pi / 2 + k * math.pi / 4
        rad = r if k % 2 == 0 else r * 0.3
        pts.append((cx + math.cos(a) * rad, cy + math.sin(a) * rad))
    return pts


def inside_poly(x, y, pts):
    inside = False
    n = len(pts)
    j = n - 1
    for i in range(n):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def render(size, mode):
    """mode: 'full' — квадрат с фоном; 'round' — круг с фоном; 'fg' — прозрачный слой адаптивной иконки."""
    c = size / 2
    # Размер сюрикена: в адаптивном слое безопасная зона 66/108
    if mode == "fg":
        r = size * (0.34 * 108 / 108) * 0.92
    else:
        r = size * 0.36
    hub_r = r * 0.2
    poly = star_polygon(c, c, r)
    rows = []
    for py in range(size):
        row = bytearray()
        for px in range(size):
            acc = [0.0, 0.0, 0.0, 0.0]
            for sy in range(SS):
                for sx in range(SS):
                    x = px + (sx + 0.5) / SS
                    y = py + (sy + 0.5) / SS
                    if mode == "round" and (x - c) ** 2 + (y - c) ** 2 > c * c:
                        continue
                    if mode == "fg":
                        col = None
                    else:
                        col = INK
                    if inside_poly(x, y, poly):
                        col = IVORY
                    if (x - c) ** 2 + (y - c) ** 2 <= hub_r * hub_r:
                        col = VERMILION
                    if col is None:
                        continue
                    acc[0] += col[0]
                    acc[1] += col[1]
                    acc[2] += col[2]
                    acc[3] += 255
            n = SS * SS
            a = acc[3] / n
            if a > 0:
                row += bytes(
                    [int(acc[0] / (acc[3] / 255)), int(acc[1] / (acc[3] / 255)), int(acc[2] / (acc[3] / 255)), int(a)]
                )
            else:
                row += b"\x00\x00\x00\x00"
        rows.append(b"\x00" + bytes(row))
    return b"".join(rows)


def write_png(path, size, raw):
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)  # RGBA 8-bit
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


def main():
    legacy = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    fg = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
    for dpi, s in legacy.items():
        d = os.path.join(RES, f"mipmap-{dpi}")
        write_png(os.path.join(d, "ic_launcher.png"), s, render(s, "full"))
        write_png(os.path.join(d, "ic_launcher_round.png"), s, render(s, "round"))
    for dpi, s in fg.items():
        d = os.path.join(RES, f"mipmap-{dpi}")
        write_png(os.path.join(d, "ic_launcher_foreground.png"), s, render(s, "fg"))
    print("иконки записаны в", os.path.normpath(RES))


if __name__ == "__main__":
    main()
