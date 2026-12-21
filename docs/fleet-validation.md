# Fleet geometry validation
CI reads the five original GLBs with NodeIO, reconstructs world-space position meshes, and exercises the production imported-vehicle binder. Tests verify four wheel assemblies, radii, normalized axes, left/right placement and driven-wheel count. This is geometry-only validation, not a rendered GLTFLoader or texture test.
