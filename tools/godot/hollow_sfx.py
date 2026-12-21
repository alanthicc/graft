import numpy as np, wave, sys
# LEECH The Hollow opening and closing (Pat Dec 21: "it needs a sound as the hollow opens around the ship").
# Placeholder until the ElevenLabs pass: a vacuum inhale. Opening: air drawn in (filtered noise rising and
# narrowing), a deep sub falling away under it, a faint glassy shimmer of distant stars; closing: a short soft seal.
SR = 44100
def save(p, x):
    x = x / np.max(np.abs(x)) * 0.9
    w = wave.open(p, 'w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
def lowpass(x, k):
    return np.convolve(x, np.ones(k) / k, 'same')
rng = np.random.default_rng(21)
out = sys.argv[1]
t = np.arange(int(SR * 1.1)) / SR
f = 70 * np.exp(-t * 1.6) + 28; ph = 2 * np.pi * np.cumsum(f) / SR
sub = np.sin(ph) * np.clip(t / 0.08, 0, 1) * np.exp(-t * 2.2)
n = rng.normal(0, 1, len(t))
air = lowpass(n, 18) - lowpass(n, 90)                   # band of rushing air
air *= np.clip(t / 0.35, 0, 1) ** 1.5 * np.exp(-np.clip(t - 0.35, 0, None) * 4.5)
shimmer = sum(a * np.sin(2 * np.pi * fr * t + p) for a, fr, p in ((1.0, 2093, 0.0), (0.7, 2637, 1.1), (0.5, 3136, 2.3), (0.4, 4186, 0.7)))
shimmer *= np.clip((t - 0.15) / 0.3, 0, 1) * np.exp(-np.clip(t - 0.45, 0, None) * 3.5) * 0.06
x = np.tanh((sub * 0.9 + air * 1.6 + shimmer) * 1.4)
save(out + '/lh_open.wav', x)
t = np.arange(int(SR * 0.45)) / SR
f = 45 + 30 * np.exp(-t * 9); ph = 2 * np.pi * np.cumsum(f) / SR
seal = np.sin(ph) * np.exp(-t * 7)
n = rng.normal(0, 1, len(t)); puff = (lowpass(n, 30) - lowpass(n, 120)) * np.exp(-t * 14) * np.clip(t / 0.02, 0, 1)
save(out + '/lh_close.wav', np.tanh((seal * 0.8 + puff * 1.4) * 1.3))
