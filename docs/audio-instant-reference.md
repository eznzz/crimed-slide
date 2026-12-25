# Approved audio baseline — Audio Performance V6

Approved by project owner. Reference commit: 1efa3eb7319630fffb97b5e1f751d917b081edf4.
Only the current DrivingAudio graph, DrivingLayers, WheelAudio, CollisionAudio, SpatialAudio, caches and profiler are supported. Player engine audio is not implemented; existing traffic and road synthesis are part of the approved runtime, not legacy engine synthesis.

Runtime recordings: 24 files listed in src/audio/AudioAssetVersions.json. public/audio is the sole canonical recording library. Collision 0.10, exhaust 0.85, environment 0.45, traffic 0.36, tires 0.35, road 0.07, master 0.75. Preserve existing timing, HRTF, tunnel response and exhaust synchronization.

Preload before mission ready; four concurrent loads; revisioned encoded Cache Storage and decoded per-context RAM cache; exact AudioParam deduplication; nearest-four NPC selection and nominal 30/15/10Hz control LOD; reusable exhaust gain pool. Diagnostics: ?audioPerf=1, console Audio performance. PCM statistics exclude graph overhead and generated buffers.

When changing recordings, refresh AudioAssetVersions.json. No legacy audio engines, worklets, WASM builds or experimental libraries in current source or deployment. Git history is retained. CI and in-game verification of cleanup pending. Asset rights remain a release gate.
