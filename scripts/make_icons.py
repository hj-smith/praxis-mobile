"""生成 Praxis App 图标：象牙白底、深墨衬线大写 P、右下一枚紫色小印。
python scripts/make_icons.py  → 覆盖 assets 里的 icon、splash、Android 自适应图标、favicon。
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parent.parent / 'assets'
IVORY, INK, ACCENT = (246, 247, 241), (31, 29, 26), (148, 35, 146)
FONT = r'C:\Windows\Fonts\georgia.ttf'


def mark(size, color, seal_color, bg=None, scale=1.0):
    """画一个居中的 P，右下角放小印。scale < 1 用于需要留安全边距的图（启动图、Android 前景）。"""
    img = Image.new('RGBA', (size, size), bg + (255,) if bg else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(FONT, int(size * 0.62 * scale))
    b = d.textbbox((0, 0), 'P', font=f)
    w, h = b[2] - b[0], b[3] - b[1]
    x = size * 0.47 - w / 2 - b[0]
    y = size * 0.5 - h / 2 - b[1]
    d.text((x, y), 'P', font=f, fill=color)
    if seal_color:
        r = size * 0.055 * scale
        cx, cy = size * 0.5 + w * 0.55, size * 0.5 + h * 0.42
        d.rounded_rectangle((cx - r, cy - r, cx + r, cy + r), radius=r * 0.25, fill=seal_color)
    return img


icon = mark(1024, INK, ACCENT, IVORY)
icon.convert('RGB').save(ASSETS / 'icon.png')
icon.resize((48, 48), Image.LANCZOS).convert('RGB').save(ASSETS / 'favicon.png')
mark(1024, INK, ACCENT, None, scale=0.8).save(ASSETS / 'splash-icon.png')
mark(1024, INK, ACCENT, None, scale=0.62).save(ASSETS / 'android-icon-foreground.png')
Image.new('RGB', (1024, 1024), IVORY).save(ASSETS / 'android-icon-background.png')
mark(1024, (255, 255, 255), None, None, scale=0.62).save(ASSETS / 'android-icon-monochrome.png')
print('ok')
