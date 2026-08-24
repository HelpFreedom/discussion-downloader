#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
# Discussion Downloader — сохранение диалогов claude.ai в Markdown
# Copyright (C) 2026 Black Triangle
"""Генерирует иконки расширения: python3 tools/make-icons.py

Рисуем в 8x увеличении и уменьшаем — так края получаются сглаженными.
"""
import os

from PIL import Image, ImageDraw

BACKGROUND = (201, 100, 66, 255)  # оранжевый claude.ai
FOREGROUND = (255, 255, 255, 255)
SCALE = 8
SIZES = (16, 48, 128)
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "icons")


def draw_icon(size: int) -> Image.Image:
    """Скруглённый квадрат со стрелкой вниз (символ выгрузки)."""
    box = size * SCALE
    image = Image.new("RGBA", (box, box), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    draw.rounded_rectangle((0, 0, box - 1, box - 1), radius=box * 0.22, fill=BACKGROUND)

    cx = box / 2
    stem_w = box * 0.11
    stem_top = box * 0.20
    stem_bottom = box * 0.50
    draw.rectangle((cx - stem_w / 2, stem_top, cx + stem_w / 2, stem_bottom), fill=FOREGROUND)

    head_w = box * 0.34
    draw.polygon(
        [(cx - head_w / 2, stem_bottom - box * 0.02), (cx + head_w / 2, stem_bottom - box * 0.02), (cx, box * 0.68)],
        fill=FOREGROUND,
    )

    base_w = box * 0.44
    base_h = box * 0.09
    base_y = box * 0.76
    draw.rectangle((cx - base_w / 2, base_y, cx + base_w / 2, base_y + base_h), fill=FOREGROUND)

    return image.resize((size, size), Image.LANCZOS)


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    for size in SIZES:
        path = os.path.join(OUT_DIR, f"icon{size}.png")
        draw_icon(size).save(path)
        print(f"записано {path}")


if __name__ == "__main__":
    main()
