# Скачивает рисунки Twemoji (графика CC BY 4.0, https://github.com/jdecked/twemoji) для всех pic
# из lessons.js и dialogs.js в assets/pics/<код>.svg. Уже скачанные пропускает.
# Запуск: python D:\english-for-seniors\tools\fetch_pics.py
# Атрибуция обязательна: строка «Графика: Twemoji…» на экране «О приложении» (app.js).
import re, sys, pathlib, urllib.request
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

VERSION = "16.0.1"
app = pathlib.Path(__file__).resolve().parent.parent
out = app / "assets" / "pics"
out.mkdir(parents=True, exist_ok=True)

src = (app / "lessons.js").read_text(encoding="utf-8") + (app / "dialogs.js").read_text(encoding="utf-8")
emojis = list(dict.fromkeys(re.findall(r"\bpic:\s*'([^']+)'", src) + ["🌟"]))

def name(e):
    # то же правило, что twemojiName() в app.js: FE0F убираем, если в эмодзи нет ZWJ
    cps = [ord(c) for c in e]
    zwj = 0x200D in cps
    return "-".join(f"{c:x}" for c in cps if zwj or c != 0xFE0F)

for e in emojis:
    f = out / f"{name(e)}.svg"
    if f.exists():
        continue
    url = f"https://cdn.jsdelivr.net/gh/jdecked/twemoji@{VERSION}/assets/svg/{name(e)}.svg"
    try:
        data = urllib.request.urlopen(url, timeout=20).read()
        if not data.lstrip().startswith(b"<svg"):
            raise ValueError("не SVG")
        f.write_bytes(data)
        print("ok ", e, f.name, len(data))
    except Exception as ex:
        print("НЕТ", e, name(e), ex)
print("всего картинок:", len(emojis))
