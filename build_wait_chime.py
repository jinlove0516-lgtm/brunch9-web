#!/usr/bin/env python3
"""브런치나인 키핑 웨이팅 — 손님 호출음 chime.wav 생성기 (0원 · 표준 라이브러리만)

산출물: points/wait/chime.wav (22,050Hz · 16bit PCM · mono · 약 2.6초)
  · 밝은 카페 진동벨/딩-동 호출음: D 메이저 아르페지오 A5(880Hz) → D6(1174.66Hz) → F#6(1479.98Hz)
  · 위 3음을 0.72초 간격으로 3회 반복(차임벨 3타) → 놓치기 쉬운 1.3초 문제 해소
  · 차임벨 배음(1x·2x·3x·4.2x) + 지수 감쇠 엔벨로프 + 소프트 리미터(tanh) + 피크 정규화(0.95)
  · 금지 BGM 아님 — 브런치나인 자체 합성 효과음(저작권 0).

실행: python3 build_wait_chime.py
"""
import math
import struct
import wave
from pathlib import Path

SR = 22050
DUR = 2.60  # seconds (about 2.5~2.6s)
OUT = Path(__file__).resolve().parent / "points" / "wait" / "chime.wav"

# D major arpeggio (bright, bell-like)
NOTES = [880.00, 1174.66, 1479.98]  # A5, D6, F#6
NOTE_OFFSETS = [0.00, 0.14, 0.28]   # within one repeat
REPEAT_AT = [0.00, 0.72, 1.44]      # 3 repeats

# (ratio, amplitude, decay seconds)
PARTIALS = [
    (1.0, 1.00, 0.62),
    (2.0, 0.34, 0.40),
    (3.0, 0.17, 0.28),
    (4.2, 0.08, 0.16),   # inharmonic bell shimmer
]


def note_sample(freq, t, dur):
    """Bell-like tone at time t since note start (0..dur)."""
    if t < 0 or t >= dur:
        return 0.0
    attack = 0.004
    env_attack = min(1.0, t / attack) if attack > 0 else 1.0
    v = 0.0
    for ratio, amp, decay in PARTIALS:
        f = freq * ratio
        if f >= SR / 2 - 200:
            continue
        # exponential decay envelope per partial
        v += amp * math.sin(2.0 * math.pi * f * t) * math.exp(-t / decay)
    return v * env_attack


def main():
    n = int(round(SR * DUR))
    buf = [0.0] * n
    for rep in REPEAT_AT:
        for freq, off in zip(NOTES, NOTE_OFFSETS):
            start = rep + off
            s0 = int(round(start * SR))
            # render until tail below audible (~1.2s)
            tail = 1.25
            m = int(round(tail * SR))
            for i in range(m):
                idx = s0 + i
                if idx >= n:
                    break
                buf[idx] += note_sample(freq, i / SR, tail)

    # normalize peak and soft-limit for loudness / no clipping
    peak = max(abs(x) for x in buf) or 1.0
    drive = 1.35
    norm = [math.tanh((x / peak) * drive) / math.tanh(drive) for x in buf]
    peak2 = max(abs(x) for x in norm) or 1.0
    gain = 0.95 / peak2

    # fade-out last 40ms to avoid click, tiny fade-in 8ms
    fade_in = int(SR * 0.008)
    fade_out = int(SR * 0.040)
    pcm = bytearray()
    for i, x in enumerate(norm):
        g = gain
        if i < fade_in:
            g *= i / fade_in
        if i >= n - fade_out:
            g *= max(0.0, (n - 1 - i) / fade_out)
        s = int(round(max(-1.0, min(1.0, x * g)) * 32767))
        pcm += struct.pack("<h", s)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(pcm))

    # report metrics
    samples = struct.unpack("<%dh" % n, bytes(pcm))
    f = [s / 32768.0 for s in samples]
    peak_out = max(abs(x) for x in f)
    rms_all = math.sqrt(sum(x * x for x in f) / n)
    # RMS over the first 2.0s (where the 3 repeats live)
    k = int(SR * 2.0)
    rms_active = math.sqrt(sum(x * x for x in f[:k]) / k)
    db = lambda v: 20 * math.log10(max(v, 1e-9))
    print(f"wrote {OUT} ({OUT.stat().st_size:,} bytes · {n} samples · {DUR}s · {SR}Hz 16bit mono)")
    print(f"peak={peak_out:.3f} ({db(peak_out):.1f} dBFS)  rms_all={db(rms_all):.1f} dBFS  rms_2s={db(rms_active):.1f} dBFS")


if __name__ == "__main__":
    main()
