# Performance baseline
CI #29: 405071 -> 232416 triangles; 23469088 -> 17688580 bytes before texture compression. Six wheel meshes protected. 24 tests passed; build failed on missing Node types.
Next build caps textures at 1024 pixels per axis and encodes WebP; inspect visual quality, particularly cockpit and alpha textures. Measure FPS and draw calls on target hardware. No browser benchmark yet.

CI #31: 24 tests passed; production build succeeded; WebP GLB 9211004 bytes. Pages build and artifact upload succeeded, deploy failed before recorded steps. Next: meshopt buffer encoding without quantization transform, decoder integration, rolling 240-frame p95 and 1% low telemetry. KTX2 and LOD remain pending.

CI #33: 24 tests passed, production build succeeded, Meshopt GLB 5985520 bytes, 232416 triangles. See [vehicle optimization standard](vehicle-optimization-standard.md).
