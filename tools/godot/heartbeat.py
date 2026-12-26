#!/usr/bin/env python3
"""The heart in the black scenes, the quiet ending and the Fever bar (Pat, Dec 26: the old one "doesnt sound great" and was "not a human heart
beat any more"; it was the TALON's spear click twice a beat). One real-sounding lub-dub:
  "Heartbeat (single sound)" by Independent.nu, submitted by qubodup, CC0, https://opengameart.org/content/heartbeat-single-sound
Cut to the beat, its overtones lifted a little so small speakers carry it, and written twice:
  hb_beat.wav the whole beat, hb_lub.wav its first half (the Fever pulse, which can be too quick for both).
    python3 tools/godot/heartbeat.py <heartbeat.mp3_.flac>      needs ffmpeg and numpy"""
import subprocess, sys, wave
import numpy as np
R = 44100
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "1", "-ar", str(R), "-f", "s16le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.int16) / 32768.0
def cut(a, b, fi, fo):
    y = x[int(a * R):int(b * R)].copy()
    i, o = int(fi * R), int(fo * R)
    y[:i] *= np.linspace(0, 1, i); y[-o:] *= np.linspace(1, 0, o) ** 2
    y /= abs(y).max()
    y = 0.72 * y + 0.28 * np.tanh(3.0 * y)          # soft overtones of 50 Hz, so a laptop speaker has something to play
    return 0.9 * y / abs(y).max()
for name, y in (("hb_beat", cut(0.17, 1.05, 0.02, 0.35)), ("hb_lub", cut(0.17, 0.50, 0.02, 0.14))):
    with wave.open(f"godot/audio/sfx/{name}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype(np.int16).tobytes())
    print(name, round(len(y) / R, 2), "s")
