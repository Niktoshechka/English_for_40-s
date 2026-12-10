# Озвучка «Английский кому за 40»: берёт слова, фразы и реплики диалогов из lessons.js и dialogs.js (поле en)
# и пишет audio/words/<имя>.mp3.
# Обработка — общая piper_common.py из D:\piper-work, но с более длинной паузой перед словом:
# у VocabMaster 120 мс, и у коротких слов (tea) телефон и браузер всё равно съедают начало.
# Запуск (из любой папки):
#   D:\piper-work\venv\Scripts\python D:\english-for-seniors\tools\gen_words.py          — только новые слова
#   D:\piper-work\venv\Scripts\python D:\english-for-seniors\tools\gen_words.py --all    — перезаписать все
# После переозвучки поднять CACHE_VERSION в sw.js и AUDIO_V в app.js, новые файлы добавить в FILES (sw.js).
import sys, re, pathlib
sys.path.insert(0, r"D:\piper-work")
from piper import PiperVoice
import piper_common as pc

import numpy as np

pc.LEAD_SEC = 0.35        # пауза перед словом
pc.PRE_ONSET_SEC = 0.15   # запас перед первым громким участком (тихое «т», «к», «п»)
pc.TAIL_SEC = 0.25        # хвост после слова длиннее, чтобы гласная договаривалась
FADE_OUT_SEC = 0.08       # плавное затухание в конце: резкий обрыв гласной слышится как «п» (tea → «тип»)
END_SILENCE_SEC = 0.15

# Одиночное слово модель читает скороговоркой: гласная в tea звучала ~60 мс и обрывалась.
# С точкой в конце она читает слово как законченную фразу (длиннее, с понижением тона),
# плюс замедление: до 5 букв сильнее, длиннее слова — чуть-чуть.
def speak_text(t):
    t = t.strip()
    return t if t[-1:] in ".?!" else t + "."

def length_for(t):
    t = t.strip()
    if " " in t:
        return 1.1
    return 1.6 if len(t) <= 5 else 1.3

_finish = pc.finish
def finish_with_fade(pcm, rate):
    pcm = _finish(pcm, rate).copy()
    n = min(len(pcm), int(rate * FADE_OUT_SEC))
    if n:
        pcm[-n:] = (pcm[-n:].astype(np.float32) * np.linspace(1, 0, n)).astype(np.int16)
    return np.concatenate([pcm, np.zeros(int(rate * END_SILENCE_SEC), dtype=np.int16)])
pc.finish = finish_with_fade

app = pathlib.Path(__file__).resolve().parent.parent
out = app / "audio" / "words"
out.mkdir(parents=True, exist_ok=True)
src = (app / "lessons.js").read_text(encoding="utf-8") + (app / "dialogs.js").read_text(encoding="utf-8")
# en: 'tea' или en: "I can't hear you."
texts = [a or b for a, b in re.findall(r"""\ben:\s*(?:'([^']+)'|"([^"]+)")""", src)]
# то же имя файла, что audioName() в lessons.js
name_of = lambda t: re.sub(r"[^a-z0-9]+", "_", t.lower().replace("'", "")).strip("_")
words = list(dict.fromkeys((t, name_of(t)) for t in texts))
redo = "--all" in sys.argv

# лишние записи (слово убрали из уроков) удаляем
wanted = {n for _, n in words}
for f in out.glob("*.mp3"):
    if f.stem not in wanted:
        f.unlink()
        print("удалено:", f.name)

voice = PiperVoice.load(r"D:\piper-work\voices\en_US-ljspeech-high.onnx")
for text, name in words:
    f = out / f"{name}.mp3"
    if f.exists() and not redo:
        continue
    rate, pcm = pc.synth_pcm(voice, speak_text(text), length_scale=length_for(text))
    f.write_bytes(pc.to_mp3(rate, pcm, 48))
    print(f"{name}: {len(pcm) / rate:.2f} с", flush=True)
print("готово:", len(words), "слов и фраз в уроках")
