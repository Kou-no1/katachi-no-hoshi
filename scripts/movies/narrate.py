"""Build the Japanese speech track against authored caption cues (offline)."""
import json
import os
from pathlib import Path
import sys
import wave

import numpy as np
import pyopenjtalk

if Path(os.fsdecode(pyopenjtalk.DEFAULT_HTS_VOICE)).name != "mei_normal.htsvoice":
    raise RuntimeError("The credited HTS Voice Mei is required for these exports.")

data = json.loads(sys.stdin.buffer.read().decode("utf-8"))
rate = 48000
audio = np.zeros(int(data["duration"] * rate), dtype="<i2")
for cue in data["cues"]:
    text = cue["text"].replace(" ", "")
    available = cue["end"] - cue["start"] - 0.4
    samples, hz = pyopenjtalk.tts(text, speed=1.0, use_vanilla=True)
    if len(samples) / hz > available:
        speed = len(samples) / hz / available * 1.05
        samples, hz = pyopenjtalk.tts(text, speed=speed, use_vanilla=True)
    if hz != rate or len(samples) > available * rate or np.max(np.abs(samples)) < 100:
        raise ValueError(f"Check narration timing or audio for {text}")
    start = round((cue["start"] + 0.16) * rate)
    scale = min(1.0, 28500 / np.max(np.abs(samples)))
    audio[start : start + len(samples)] = (samples * scale).astype("<i2")
with wave.open(sys.argv[1], "wb") as output:
    output.setparams((1, 2, rate, 0, "NONE", "not compressed"))
    output.writeframes(audio.tobytes())
