# Шаг 1 из 2. Для каждой «плохой» записи (bad.json) делает несколько вариантов озвучки с разными настройками Piper.
# Запуск (голос Piper — из его venv):
#   D:\piper-work\venv\Scripts\python D:\piper-work\asr\gen_candidates.py [--n 20]
# Дальше pick.py (venv с Whisper) проверяет варианты на слух и оставляет лучший.
import sys, json, random, pathlib
sys.path.insert(0, r"D:\piper-work")
from piper import PiperVoice
import piper_common as pc
import numpy as np

pc.LEAD_SEC = 0.35
pc.PRE_ONSET_SEC = 0.15
pc.TAIL_SEC = 0.25
FADE_OUT_SEC = 0.08
END_SILENCE_SEC = 0.15
_finish = pc.finish
def finish_with_fade(pcm, rate):
    pcm = _finish(pcm, rate).copy()
    n = min(len(pcm), int(rate * FADE_OUT_SEC))
    if n:
        pcm[-n:] = (pcm[-n:].astype(np.float32) * np.linspace(1, 0, n)).astype(np.int16)
    return np.concatenate([pcm, np.zeros(int(rate * END_SILENCE_SEC), dtype=np.int16)])
pc.finish = finish_with_fade

here = pathlib.Path(__file__).parent
n_var = int(sys.argv[sys.argv.index("--n") + 1]) if "--n" in sys.argv else 20
bad = json.load(open(here / "bad.json", encoding="utf-8-sig"))
# подмена текста для Piper (нестандартное чтение): {"russia": "Rushuh"} — файл ведёт pick.py/человек
respell = json.load(open(here / "respell.json", encoding="utf-8-sig")) if (here / "respell.json").exists() else {}

voice = PiperVoice.load(r"D:\piper-work\voices\en_US-ljspeech-high.onnx")
out = here / "cands"
out.mkdir(exist_ok=True)
rnd = random.Random(7)
meta = {}
for b in bad:
    name = b["name"]
    r = respell.get(name, b["expected"])
    texts = r if isinstance(r, list) else [r]      # несколько вариантов написания, если слово читается неверно
    single = " " not in b["expected"].strip()
    d = out / name
    d.mkdir(exist_ok=True)
    for f in d.glob("*.mp3"):
        f.unlink()
    combos = []
    for text in texts:
        if single:
            base = text.strip().rstrip(".?!,")
            combos += [(t, L, ns, nw) for t in (base + ".", base + ",", base + "!", base.capitalize() + ".")
                       for L in (1.0, 1.2, 1.4, 1.6) for ns in (0.3, 0.667) for nw in (0.4, 0.8)]
        else:
            t = text.strip()
            combos += [(t, L, ns, nw) for L in (0.95, 1.1, 1.25) for ns in (0.3, 0.667) for nw in (0.4, 0.8)]
            combos += [(t.rstrip("?!.") + ".", 1.1, 0.4, 0.5), (t.rstrip("?!.") + ",", 1.1, 0.4, 0.5)]
    rnd.shuffle(combos)
    meta[name] = []
    for i, (t, L, ns, nw) in enumerate(combos[:n_var]):
        rate, pcm = pc.synth_pcm(voice, t, length_scale=L, noise_scale=ns, noise_w=nw)
        (d / f"{i}.mp3").write_bytes(pc.to_mp3(rate, pcm, 48))
        meta[name].append({"i": i, "text": t, "length": L, "noise": ns, "noise_w": nw, "sec": round(len(pcm) / rate, 2)})
    print(name, len(meta[name]), flush=True)
json.dump(meta, open(here / "cands.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("готово:", len(bad), "записей")

