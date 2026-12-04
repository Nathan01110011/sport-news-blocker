"""Generate the extension icon and Chrome Web Store promo image.

Run with Python and Pillow: python3 scripts/generate_assets.py
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
ICONS = ROOT / "icons"
STORE = ROOT / "store-assets"
ICONS.mkdir(exist_ok=True)
STORE.mkdir(exist_ok=True)

SCALE = 4
NAVY = "#15324A"
GREEN = "#52B788"
WHITE = "#FFFFFF"


def icon(size):
    canvas = Image.new("RGBA", (128 * SCALE, 128 * SCALE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)

    def box(coords):
        return tuple(round(value * SCALE) for value in coords)

    draw.rounded_rectangle(box((16, 16, 112, 112)), radius=24 * SCALE, fill=NAVY)
    draw.rounded_rectangle(box((31, 31, 91, 97)), radius=8 * SCALE, fill=WHITE)
    draw.rounded_rectangle(box((39, 41, 54, 57)), radius=3 * SCALE, fill=GREEN)
    for y, x2 in ((43, 80), (51, 75), (65, 80), (73, 72), (81, 65)):
        x1 = 60 if y < 60 else 39
        draw.rounded_rectangle(box((x1, y, x2, y + 4)), radius=2 * SCALE, fill="#B8CAD5")

    draw.ellipse(box((67, 67, 109, 109)), fill=GREEN)
    draw.polygon([box((76, 78)), box((101, 78)), box((92, 89)), box((92, 99)),
                  box((85, 95)), box((85, 89))], fill=WHITE)

    return canvas.resize((size, size), Image.Resampling.LANCZOS)


for size in (16, 48, 128):
    icon(size).save(ICONS / f"icon-{size}.png")

promo = Image.new("RGB", (440, 280), NAVY)
draw = ImageDraw.Draw(promo)
draw.ellipse((315, -110, 520, 95), fill="#1B465B")
draw.ellipse((300, 210, 500, 410), fill="#1B465B")
promo.paste(icon(174), (18, 52), icon(174))

font_root = Path("/System/Library/Fonts/Supplemental")
bold = ImageFont.truetype(str(font_root / "Arial Bold.ttf"), 29)
regular = ImageFont.truetype(str(font_root / "Arial.ttf"), 19)
draw.text((193, 93), "Sports Feed", fill=WHITE, font=bold)
draw.text((193, 128), "Filter", fill=WHITE, font=bold)
draw.text((194, 175), "Choose what you see", fill="#B9E5D0", font=regular)
promo.save(STORE / "promo-440x280.png")
