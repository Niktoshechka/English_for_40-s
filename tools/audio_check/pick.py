# Шаг 2 из 2. Whisper «слушает» варианты из cands\ и выбирает для каждой записи лучший:
# слышит ровно то, что должно звучать, с наибольшей уверенностью. Лучший копируется в audio\words проекта.
# Запуск: D:\piper-work\asr\venv\Scripts\python D:\piper-work\asr\pick.py [--dry]
import sys, json, shutil, pathlib
from faster_whisper import WhisperModel
from asrlib import APP, norm, hear, expected_texts

here = pathlib.Path(__file__).parent
dry = "--dry" in sys.argv
exp = expected_texts()
meta = json.load(open(here / "cands.json", encoding="utf-8"))
model = WhisperModel("tiny.en", device="cpu", compute_type="int8")
picked, failed = {}, []
for name, cands in meta.items():
    want = norm(exp[name])
    ok = []
    for c in cands:
        f = here / "cands" / name / f"{c['i']}.mp3"
        text, lp = hear(model, f)
        c["heard"], c["logprob"] = text, round(lp, 2)
        if norm(text).replace(" ", "") == want.replace(" ", ""):   # «grand son» = «grandson»
            ok.append(c)
    if ok:
        best = max(ok, key=lambda c: c["logprob"])
        picked[name] = best
        print(f"OK  {name:34s} {len(ok):2d}/{len(cands)} подошло; взяли #{best['i']} (текст {best['text']!r}, "
              f"медленность {best['length']}, уверенность {best['logprob']})", flush=True)
        if not dry:
            shutil.copyfile(here / "cands" / name / f"{best['i']}.mp3", APP / "audio" / "words" / f"{name}.mp3")
    else:
        heard = sorted({c["heard"] for c in cands})[:6]
        failed.append(name)
        print(f"-- {name:34s} ни один вариант не распознан: {heard}", flush=True)
json.dump({"picked": picked, "failed": failed}, open(here / "picked.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("\nисправлено:", len(picked), " не удалось:", len(failed), failed)
