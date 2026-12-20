# Performance baseline
CI #29: 405071 -> 232416 triangles; 23469088 -> 17688580 bytes before texture compression. Six wheel meshes protected. 24 tests passed; build failed on missing Node types.
Next build caps textures at 1024 pixels per axis and encodes WebP; inspect visual quality, particularly cockpit and alpha textures. Measure FPS and draw calls on target hardware. No browser benchmark yet.
