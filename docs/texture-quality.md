# Texture quality profiles
Cabin culling is disabled by design. Preserve vehicle visual integrity and independent wheel rig. Existing geometry LOD remains.
Production startup: ?quality=low (256), eco (512, default), full (1024). Missing variants fall back to FULL. KTX2 experimental override remains separate. Q toggles material quality, not texture resolution; changing texture profile requires reload. AdaptiveQuality adjusts render pixel ratio only, after two slow or five fast two-second windows. Physics remains 120 Hz.
CI #91 and Alpha #36 passed before runtime integration. Validate new CI, compare texture profiles, wheel geometry, dashboard readability, cache behavior and FPS on target devices. Critical texture exceptions and runtime texture switching are not implemented.
