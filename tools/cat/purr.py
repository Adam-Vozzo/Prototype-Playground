"""Turn a recording of a purring cat into a loop that never seems to repeat.   python purr.py in.wav out.wav

Cleans off the hiss and the odd bump, evens out the level, then joins the end to the start where the
two match best, so neither the throb nor the breath misses a beat. The result runs on for half a second
past both ends of the loop, so the few samples an MP3 decoder adds or drops don't matter.
"""
import sys
import numpy as np, scipy.io.wavfile as wav, scipy.signal as sg

PAD = 0.5
db = lambda v: 20 * np.log10(np.maximum(v, 1e-9))


def band(x, sr, lo, hi, order=3): return sg.sosfiltfilt(sg.butter(order, (lo, hi), 'bandpass', fs=sr, output='sos'), x)
def slow(e, sr, hz): return np.maximum(sg.sosfiltfilt(sg.butter(2, hz, fs=sr, output='sos'), e), 1e-7)


def debump(x, sr):
    """Paws and handling show up as clicks high above the purr. Turn those instants down."""
    e = slow(np.abs(sg.hilbert(band(x, sr, 1500, 7000))), sr, 160)[::32]; r = sr / 32
    usual = sg.medfilt(e, int(.8 * r) | 1); over = e / usual
    g = np.where(over > 4.5, 1.5 / over, 1); w = int(.012 * r); g = np.min([np.roll(g, k) for k in range(-w, w + 1)], 0)
    g = slow(np.interp(np.arange(len(x)), np.arange(len(g)) * 32, g), sr, 45).clip(0, 1); lo = band(x, sr, 30, 700)
    print(f'turned down {(np.diff((g < .7).astype(int)) == 1).sum()} bumps'); return lo * (.5 + .5 * g) + (x - lo) * g


def dehiss(x, sr, depth_db=12):
    n = 2048; f, t, Z = sg.stft(x, sr, nperseg=n, noverlap=n * 3 // 4); P = np.abs(Z) ** 2
    P = sg.convolve2d(P, np.ones((3, 5)) / 15, mode='same', boundary='symm')
    floor = np.percentile(P, 12, axis=1, keepdims=True) * 1.5
    keep = np.clip(1 - floor / np.maximum(P, 1e-20), 10 ** (-depth_db / 20), 1)
    keep = np.where(f[:, None] < 420, np.maximum(keep, .8), keep)      # the purr itself never stops, so don't mistake it for noise
    return sg.istft(Z * keep, sr, nperseg=n, noverlap=n * 3 // 4)[1][:len(x)]


def even(x, sr, amount=.45):
    """Ride the level gently: keep the breaths, lose the wandering microphone."""
    e = slow(np.abs(sg.hilbert(band(x, sr, 90, 1500))), sr, 1.2); return x * (e / np.median(e)) ** -amount


def loop(x, sr, fade=.7, least=10.5):
    """Pick the start and length whose two ends sound most alike, then crossfade one into the other."""
    q = sr // 2205; y = band(x, sr, 45, 600)[::q]; r = sr / q; n = int(fade * r); lvl = slow(np.abs(y), r, 2)
    best = (-9,)
    for a in np.arange(.15, 2.2, .05):
        i = int(a * r); A = y[i:i + n]; la = db(lvl[i:i + n]).mean()
        c = sg.correlate(y[i:], A, 'valid'); w = np.sqrt(np.convolve(y[i:] ** 2, np.ones(n), 'valid') * (A @ A)); c = c / np.maximum(w, 1e-12)
        k0 = int(least * r); j = k0 + np.argmax(c[k0:] - .03 * np.abs(db(lvl[i:][k0:len(c)]) - la)); best = max(best, (c[j] + .004 * j / r, c[j], i, j))
    _, match, i, j = best; i *= q; j *= q; f = int(fade * sr); t = np.linspace(0, 1, f)
    a, b = np.sin(t * np.pi / 2), np.cos(t * np.pi / 2); k = 1 / np.sqrt(1 + 2 * a * b * max(match, 0))     # equal power, allowing for how alike they are
    p = x[i:i + j].copy(); p[:f] = (x[i:i + f] * a + x[i + j:i + j + f] * b) * k
    return p, match


if __name__ == '__main__':
    sr, x = wav.read(sys.argv[1]); x = x.astype(float) / 32768; x = x if x.ndim == 1 else x.mean(1)
    x = sg.sosfiltfilt(sg.butter(2, 38, 'highpass', fs=sr, output='sos'), x)
    x = even(dehiss(debump(x, sr), sr), sr)
    x = sg.sosfiltfilt(sg.butter(2, 5200, fs=sr, output='sos'), x)
    p, match = loop(x, sr); n = int(PAD * sr)
    p *= 10 ** (-20 / 20) / p.std(); pk = np.abs(p).max(); p = np.tanh(p / .7) * .7 if pk > .7 else p
    out = np.concatenate([p[-n:], p, p[:n]])
    wav.write(sys.argv[2], sr, np.round(out * 32767).astype(np.int16))
    print(f'loop {len(p) / sr:.4f} s ({len(p)} samples at {sr}), ends match {match:.2f}, peak {db(np.abs(p).max()):.1f} dB, starts {PAD} s in')
