# APEX Motorworks — recorded engine audio

These are edited excerpts from real vehicle recordings, not manufacturer-matched
recordings of every configurable engine. Engine families use pitch, load filters
and loop crossfades; the electric motor remains synthesized.

| Shipped file | Recording and author | License | Edit |
| --- | --- | --- | --- |
| touring-idle.wav / touring-load.wav | [Damaged muffler, accelerations while parked — Joseph SARDIN / BigSoundBank, sound 0675](https://bigsoundbank.com/damaged-muffler-accelerations-parked-car-s0675.html) | CC0 | 2.2–3.6 s / 20.0–20.8 s, mono loop, filtering, normalization |
| boxer-idle.wav / boxer-load.wav | [WRX – Exhaust sounds — ulose2piranha, Freesound 273334](https://freesound.org/people/ulose2piranha/sounds/273334/) | CC0 | Public HQ preview; 3.5–4.9 s / 10.3–10.95 s, mono loop, filtering, normalization |
| sport-load.wav | [Acceleration Aston Martin — Joseph SARDIN / BigSoundBank, sound 0600](https://bigsoundbank.com/acceleration-aston-martin-s0600.html) | CC0 | 2.15–2.75 s, mono loop, filtering, normalization |
| backfire.wav | [S012 Engine Backfire Mono — Pól, Freesound 385935](https://freesound.org/people/P%C3%B3l/sounds/385935/) | CC0 | Public HQ preview, mono, short fades, normalization |

Sources and CC0 declarations checked 2026-12-01. CC0 license:
https://creativecommons.org/publicdomain/zero/1.0/

All six files are 24 kHz mono PCM16. Loops use a 45 ms seam crossfade;
playback blends idle / loaded / high-speed layers. Downloads are requested only
when entering a driving session, decoded once, and reused across resets.
Transient playback is limited to six simultaneous voices.

Reproduce the edits with `python scripts/prepare-audio.py /path/to/originals`.
This requires the downloaded WAV files named 0675.wav, 0600.wav, wrx.wav, pop.wav.
