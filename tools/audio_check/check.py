# Проверка озвучки «Английский кому за 40»: Whisper «слушает» каждую запись и сравнивает с ожидаемым текстом.
# Это не слух человека (tiny.en путает «bag» и «back», «tea» и «T»), но ловит явные ошибки: съеденное начало, чужое слово.
# Запуск: D:\piper-work\asr\venv\Scripts\python D:\english-for-seniors\tools\audio_check\check.py
# Список «плохих» пишется в bad.json рядом с этим файлом — его читает gen_candidates.py.
# Подробности и порядок исправления — в README.md проекта, раздел «Озвучка».
import sys, json, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from faster_whisper import WhisperModel
from asrlib import APP, norm, hear, expected_texts

folder = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else APP / "audio" / "words"
exp = expected_texts()
model = WhisperModel("tiny.en", device="cpu", compute_type="int8")
bad = []
files = sorted(folder.glob("*.mp3"))
for f in files:
    if f.stem not in exp:
        continue
    text, _ = hear(model, f)
    ok = norm(text) == norm(exp[f.stem])
    print(("OK  " if ok else "BAD ") + f"{f.stem:38s} ожидали: {exp[f.stem]!r:40s} услышали: {text!r}", flush=True)
    if not ok:
        bad.append({"name": f.stem, "expected": exp[f.stem], "heard": text})
json.dump(bad, open(pathlib.Path(__file__).parent / "bad.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("\nневерных:", len(bad), "из", len(files))
