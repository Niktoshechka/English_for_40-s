# Рисует PNG-значки приложения (зелёный фон, «Aa»): для установки на Android и iPhone.
# Запуск: python D:\english-for-seniors\tools\make_icons.py   (нужен Pillow)
import pathlib
from PIL import Image, ImageDraw, ImageFont

BG, FG = (31, 95, 58), (255, 250, 240)
out = pathlib.Path(__file__).resolve().parent.parent / "icons"
FONT = r"C:\Windows\Fonts\arialbd.ttf"

def icon(size, rounded, text_scale):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.215), fill=BG)
    else:
        d.rectangle([0, 0, size, size], fill=BG)   # maskable и iPhone: фон на весь квадрат
    font = ImageFont.truetype(FONT, int(size * text_scale))
    d.text((size / 2, size / 2), "Aa", font=font, fill=FG, anchor="mm")
    return img

icon(192, True, 0.45).save(out / "icon-192.png")
icon(512, True, 0.45).save(out / "icon-512.png")
icon(512, False, 0.34).save(out / "icon-maskable-512.png")   # текст в безопасной зоне (80 %)
icon(180, False, 0.42).convert("RGB").save(out / "apple-touch-icon.png")
print("готово:", out)
