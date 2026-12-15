# Общее для check.py и pick.py: чтение mp3, сравнение «что должно звучать» и «что услышал Whisper».
import re, pathlib
import av
import numpy as np

APP = pathlib.Path(r"D:\english-for-seniors")

def load(path):
    # av 19 не подходит faster-whisper (decode_audio) — декодируем mp3 сами в 16 кГц моно
    c = av.open(str(path))
    rs = av.AudioResampler(format="s16", layout="mono", rate=16000)
    parts = []
    for fr in c.decode(audio=0):
        for o in rs.resample(fr):
            parts.append(o.to_ndarray().reshape(-1))
    for o in rs.resample(None):
        parts.append(o.to_ndarray().reshape(-1))
    c.close()
    return np.concatenate(parts).astype(np.float32) / 32768.0

name_of = lambda t: re.sub(r"[^a-z0-9]+", "_", t.lower().replace("'", "")).strip("_")

def expected_texts():
    src = (APP / "lessons.js").read_text(encoding="utf-8") + (APP / "dialogs.js").read_text(encoding="utf-8")
    texts = [a or b for a, b in re.findall(r"""\ben:\s*(?:'([^']+)'|"([^"]+)")""", src)]
    out = {}
    for t in texts:
        out.setdefault(name_of(t), t)
    return out

NUM = {"1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "10": "ten", "50": "fifty", "40": "forty"}
# слова, которые Whisper пишет по-разному, но звучат одинаково — для проверки это одно и то же
HOMO = [{"two", "to", "too"}, {"four", "for"}, {"one", "won"}, {"no", "know"}, {"right", "write"},
        {"here", "hear"}, {"tea", "t", "tee"}, {"teas", "tees", "tease"}, {"key", "quay"}, {"by", "buy", "bye"},
        {"you", "u"}, {"are", "r"}, {"i", "eye"}, {"ok", "okay"}, {"see", "c", "sea"}, {"be", "b"}, {"hi", "high"},
        {"window", "windows"}, {"aisle", "isle", "i'll"}]

def norm(s):
    s = s.lower().replace("'", "")
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    out = []
    for w in (NUM.get(w, w) for w in s.split()):
        for g in HOMO:
            if w in g:
                w = sorted(g)[0]
                break
        out.append(w)
    return " ".join(out)

def hear(model, path):
    segs, _ = model.transcribe(load(path), language="en", beam_size=5, temperature=0.0,
                               condition_on_previous_text=False)
    segs = list(segs)
    text = " ".join(s.text for s in segs).strip()
    lp = float(np.mean([s.avg_logprob for s in segs])) if segs else -9.0
    return text, lp
