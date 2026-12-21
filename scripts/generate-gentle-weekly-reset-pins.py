#!/usr/bin/env python3
"""Generate 4 draft Pinterest pin PNGs (1000x1500) for Gentle Weekly Reset Kit.

Draft only: files land in public/pins/ but are NOT added to pins.json and the
product stays draft (active=0). Run: python scripts/generate-gentle-weekly-reset-pins.py
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOCK = os.path.join(ROOT, "products", "gentle-weekly-reset", "mockups")
OUT = os.path.join(ROOT, "public", "pins")

CREAM = (244, 241, 234)
INK = (32, 30, 28)
MUTED = (92, 88, 84)
ACCENT = (150, 90, 50)
WHITE = (255, 255, 255)

SERIF_BOLD = "C:/Windows/Fonts/georgiab.ttf"
SANS = "C:/Windows/Fonts/segoeui.ttf"
SANS_BOLD = "C:/Windows/Fonts/segoeuib.ttf"

PINS = [
    {"file": "gentle-weekly-reset-1.png", "mockup": "mockup-1-fridge.png",
     "label": "WEEKLY RESET",
     "headline": ["One room a day.", "Twenty minutes."],
     "subtitle": "15 undated pages \u00b7 weekly zone plan + morning/evening resets \u00b7 A4 + US Letter \u00b7 $12"},
    {"file": "gentle-weekly-reset-2.png", "mockup": "mockup-2-flatlay.png",
     "label": "PRINTABLE CLEANING SCHEDULE",
     "headline": ["A 20-minute", "kitchen reset."],
     "subtitle": "Counters, sink, fridge, bins, floor \u00b7 timer on, stop when it dings \u00b7 A4 + US Letter \u00b7 $12"},
    {"file": "gentle-weekly-reset-3.png", "mockup": "mockup-3-living.png",
     "label": "HOME RESET",
     "headline": ["Guests coming?", "Ten-minute reset."],
     "subtitle": "Bathroom, kitchen, living, air + light \u00b7 the page you print before the doorbell \u00b7 $12"},
    {"file": "gentle-weekly-reset-4.png", "mockup": "mockup-2-flatlay.png",
     "label": "EVENING RESET",
     "headline": ["Morning + evening", "reset. Five minutes each."],
     "subtitle": "Two tiny checklists that stop mess becoming a project \u00b7 undated forever \u00b7 $12"},
]


def wrap(draw, text, font, max_width):
    words = text.split()
    lines = []
    cur = ""
    for w in words:
        test = (cur + " " + w).strip()
        if draw.textlength(test, font=font) <= max_width:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def rounded_paste(canvas, img, box, radius=18):
    x, y, w, h = box
    img = img.resize((w, h), Image.LANCZOS)
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle((0, 0, w - 1, h - 1), radius=radius, fill=255)
    # shadow
    shadow = Image.new("RGBA", (w + 40, h + 40), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((20, 20, w + 19, h + 19), radius=radius, fill=(0, 0, 0, 55))
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))
    canvas.paste(shadow, (x - 20, y - 12), shadow)
    canvas.paste(img, (x, y), mask)


def make_pin(p):
    W, H = 1000, 1500
    canvas = Image.new("RGB", (W, H), CREAM)
    draw = ImageDraw.Draw(canvas)

    label_font = ImageFont.truetype(SANS_BOLD, 26)
    headline_font = ImageFont.truetype(SERIF_BOLD, 62)
    sub_font = ImageFont.truetype(SANS, 24)
    footer_font = ImageFont.truetype(SANS_BOLD, 22)
    footer_small = ImageFont.truetype(SANS, 20)

    # label
    label = p["label"]
    tw = draw.textlength(label, font=label_font)
    draw.text(((W - tw) / 2, 70), label, font=label_font, fill=ACCENT)
    # accent line
    lx = (W - 120) / 2
    draw.rectangle((lx, 108, lx + 120, 111), fill=ACCENT)

    # headline
    y = 140
    for line in p["headline"]:
        tw = draw.textlength(line, font=headline_font)
        draw.text(((W - tw) / 2, y), line, font=headline_font, fill=INK)
        y += 74

    # subtitle (wrapped)
    y += 10
    sub_lines = wrap(draw, p["subtitle"], sub_font, W - 120)
    for line in sub_lines:
        tw = draw.textlength(line, font=sub_font)
        draw.text(((W - tw) / 2, y), line, font=sub_font, fill=MUTED)
        y += 32

    # mockup
    mock_path = os.path.join(MOCK, p["mockup"])
    mock = Image.open(mock_path).convert("RGB")
    mw = 820
    mh = int(mock.height * (mw / mock.width))
    my = y + 30
    if my + mh > H - 120:
        mh = H - 120 - my
        mw = int(mock.width * (mh / mock.height))
    rounded_paste(canvas, mock, ((W - mw) // 2, my, mw, mh), radius=14)
    draw = ImageDraw.Draw(canvas)

    # footer
    fy = H - 52
    draw.text((60, fy), "quietfold.co", font=footer_font, fill=INK)
    right = "Instant PDF \u00b7 A4 + US Letter"
    rw = draw.textlength(right, font=footer_small)
    draw.text((W - 60 - rw, fy + 2), right, font=footer_small, fill=MUTED)
    # rule
    draw.rectangle((60, fy - 16, W - 60, fy - 14), fill=(210, 205, 195))

    out_path = os.path.join(OUT, p["file"])
    canvas.save(out_path, "PNG", optimize=True)
    print("wrote", out_path, canvas.size)


def main():
    for p in PINS:
        make_pin(p)
    # verify
    for p in PINS:
        im = Image.open(os.path.join(OUT, p["file"]))
        assert im.size == (1000, 1500), (p["file"], im.size)
        assert im.format == "PNG"
    print("verified: 4 pins, 1000x1500 PNG")


if __name__ == "__main__":
    main()
