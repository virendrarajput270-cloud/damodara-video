import json
from faster_whisper import WhisperModel

model = WhisperModel("small", compute_type="int8")
segs, _ = model.transcribe("public/mix05.m4a", language="hi")
all_s = [(s.start, s.end, s.text.strip()) for s in segs]
lines = json.load(open("src/govinda05/lines.json"))

out = []
for l in lines:
    txt = " ".join(t for st, en, t in all_s if en > l["start"] + 0.2 and st < l["end"] - 0.2)
    out.append(f'{l["id"]} ({l["start"]}s-{l["end"]}s): {txt}')

result = "\n".join(out)
open("script05.txt", "w").write(result)
print(result)
