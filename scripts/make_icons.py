"""生成知行 App 图标：象牙白底、深墨楷体"知行"、一枚紫色小印。
python scripts/make_icons.py  → 覆盖 assets 里的 icon、splash、Android 自适应图标、favicon。
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parent.parent / 'assets'
IVORY, INK, ACCENT = (246, 247, 241), (31, 29, 26), (148, 35, 146)
FONT = r'C:\Windows\Fonts\STKAITI.TTF'


def glyphs(size, color, bg=None, scale=1.0):
    img = Image.new('RGBA', (size, size), bg + (255,) if bg else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(FONT, int(size * 0.34 * scale))
    # 竖排两个字，居中略偏左，给右下角的印留位置
    for i, ch in enumerate('知行'):
        w = d.textbbox((0, 0), ch, font=f)
        cw, chh = w[2] - w[0], w[3] - w[1]
        x = size * 0.47 - cw / 2 - w[0]
        y = size * (0.29 + 0.39 * i) * (1 if scale == 1 else 1) - chh / 2 - w[1]
        if scale != 1.0:
            y = size / 2 + (i - 0.5) * size * 0.39 * scale - chh / 2 - w[1]
        d.text((x, y), ch, font=f, fill=color)
    return img, d


def seal(d, size, color, scale=1.0):
    r = size * 0.05 * scale
    cx, cy = size * (0.5 + 0.22 * scale), size * (0.5 + 0.3 * scale)
    d.rounded_rectangle((cx - r, cy - r, cx + r, cy + r), radius=r * 0.25, fill=color)


icon, d = glyphs(1024, INK, IVORY)
seal(d, 1024, ACCENT)
icon.convert('RGB').save(ASSETS / 'icon.png')
icon.resize((48, 48), Image.LANCZOS).convert('RGB').save(ASSETS / 'favicon.png')

splash, d = glyphs(1024, INK, None, scale=0.8)
seal(d, 1024, ACCENT, scale=0.8)
splash.save(ASSETS / 'splash-icon.png')

fg, d = glyphs(1024, INK, None, scale=0.62)
seal(d, 1024, ACCENT, scale=0.62)
fg.save(ASSETS / 'android-icon-foreground.png')
Image.new('RGB', (1024, 1024), IVORY).save(ASSETS / 'android-icon-background.png')
mono, d = glyphs(1024, (255, 255, 255), None, scale=0.62)
mono.save(ASSETS / 'android-icon-monochrome.png')
print('ok')
