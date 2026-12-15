# Запасной способ для слов, которые Piper не выговаривает по одному (bag, grandson):
# озвучиваем короткую фразу-«носитель» («My grandson.»), Whisper находит в ней нужное слово по времени, вырезаем его.
# Шаг 1 (venv Piper):  D:\piper-work\venv\Scripts\python D:\piper-work\asr\carriers.py gen
# Шаг 2 (venv Whisper): D:\piper-work\asr\venv\Scripts\python D:\piper-work\asr\carriers.py cut
import sys, json, pathlib, shutil
here = pathlib.Path(__file__).parent
CARRIERS = {
    # слово: (фразы-носители; для bag берём уже проверенную запись «A bag, please.» и ещё варианты)
    "bag": ["A bag.", "A bag, please.", "My bag.", "One bag."],
    "grandson": ["My grandson.", "My grandson, please.", "A grandson.", "Hello, grandson."],
}
out = here / "carriers"
out.mkdir(exist_ok=True)

if sys.argv[1] == "gen":
    sys.path.insert(0, r"D:\piper-work")
    from piper import PiperVoice
    import piper_common as pc
    pc.LEAD_SEC = 0.35
    voice = PiperVoice.load(r"D:\piper-work\voices\en_US-ljspeech-high.onnx")
    for word, phrases in CARRIERS.items():
        for pi, ph in enumerate(phrases):
            for vi, (L, ns, nw) in enumerate([(1.1, 0.3, 0.4), (1.25, 0.3, 0.4), (1.1, 0.667, 0.8), (1.4, 0.4, 0.5)]):
                rate, pcm = pc.synth_pcm(voice, ph, length_scale=L, noise_scale=ns, noise_w=nw)
                (out / f"{word}__{pi}_{vi}.mp3").write_bytes(pc.to_mp3(rate, pcm, 96))
    print("носители готовы")
else:
    import av, numpy as np, lameenc
    from faster_whisper import WhisperModel
    from asrlib import load, norm, APP
    model = WhisperModel("tiny.en", device="cpu", compute_type="int8")

    def load_rate(path, rate):
        c = av.open(str(path))
        rs = av.AudioResampler(format="s16", layout="mono", rate=rate)
        parts = []
        for fr in c.decode(audio=0):
            parts += [o.to_ndarray().reshape(-1) for o in rs.resample(fr)]
        parts += [o.to_ndarray().reshape(-1) for o in rs.resample(None)]
        c.close()
        return np.concatenate(parts)

    def words_of(path):
        segs, _ = model.transcribe(load(path), language="en", beam_size=5, temperature=0.0,
                                   condition_on_previous_text=False, word_timestamps=True)
        return [w for s in segs for w in s.words]

    def mp3(pcm, rate):
        enc = lameenc.Encoder(); enc.set_bit_rate(48); enc.set_in_sample_rate(rate); enc.set_channels(1); enc.set_quality(2)
        return enc.encode(pcm.astype(np.int16).tobytes()) + enc.flush()

    RATE = 22050
    done = {}
    for word in CARRIERS:
        best = None
        for f in sorted(out.glob(f"{word}__*.mp3")):
            ws = words_of(f)
            hit = [w for w in ws if norm(w.word) == word]
            if not hit:
                continue
            w = hit[0]
            pcm = load_rate(f, RATE)
            for pre, post in [(0.12, 0.15), (0.2, 0.2), (0.08, 0.3), (0.3, 0.1)]:
                a = max(0, int((w.start - pre) * RATE)); b = min(len(pcm), int((w.end + post) * RATE))
                cut = pcm[a:b].astype(np.float32)
                n = min(int(RATE * 0.08), len(cut))
                cut[-n:] *= np.linspace(1, 0, n)
                m = int(RATE * 0.01)
                cut[:m] *= np.linspace(0, 1, m)
                final = np.concatenate([np.zeros(int(RATE * 0.35)), cut, np.zeros(int(RATE * 0.15))])
                tmp = out / f"{word}__cut_{f.stem}_{pre}_{post}.mp3"
                tmp.write_bytes(mp3(final, RATE))
                heard = " ".join(x.word for x in words_of(tmp)).strip()
                ok = norm(heard).replace(" ", "") == word
                print(("OK  " if ok else "--  ") + f"{word}: {f.name} отступы {pre}/{post}, слышно: {heard!r}", flush=True)
                if ok and not best:
                    best = tmp
                    break
            if best:
                break
        if best:
            shutil.copyfile(best, APP / "audio" / "words" / f"{word}.mp3")
            done[word] = best.name
    print("вырезано:", done)

