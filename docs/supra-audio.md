# Supra audio baseline
Default: supra-bank, original multi-cycle WAV loops, unity playback at anchor RPM, no Shonen EQ. `?audio=shonen` preserves previous algorithm; `?audio=synth` selects fallback. RPM anchors provisional; loop audibility and timbre require listening tests. No vehicle physics changes. Tire slip remains disabled.

V0.2: three offset voices per RPM anchor, normalized seam envelopes; limiter event triggers audio burst and exhaust flash. Exhaust position provisional from body bounds. No physics changes.

V0.3: six offset voices per anchor (30 total), normalized seam envelopes, exact piecewise playback rate to keep phase tracking aligned. Same recordings and RPM anchors; not independent recordings.

V0.4: four voices per anchor (20 total), pitch multiplier 1.08, unchanged RPM anchors and backfire. Reduced overlap after audible repetition feedback.
