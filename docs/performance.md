# Performance baseline
CI #29: 405071 -> 232416 triangles; 23469088 -> 17688580 bytes before texture compression. Six wheel meshes protected. 24 tests passed; build failed on missing Node types.
Next build caps textures at 1024 pixels per axis and encodes WebP; inspect visual quality, particularly cockpit and alpha textures. Measure FPS and draw calls on target hardware. No browser benchmark yet.

CI #31: 24 tests passed; production build succeeded; WebP GLB 9211004 bytes. Pages build and artifact upload succeeded, deploy failed before recorded steps. Next: meshopt buffer encoding without quantization transform, decoder integration, rolling 240-frame p95 and 1% low telemetry. KTX2 and LOD remain pending.

CI #33: 24 tests passed, production build succeeded, Meshopt GLB 5985520 bytes, 232416 triangles. See [vehicle optimization standard](vehicle-optimization-standard.md).

CI #37/#39: tests passed (24/26), build blocked by exact protected index ordering check. Replace with canonical oriented triangle multiset (positions rounded to 1e-6 source units), preserving multiplicity and winding, plus world matrix comparison. This allows cyclic index rotations and vertex renumbering but rejects geometric changes. CI pending. Runtime LOD prototype added in 20d5d6e; measured LOD counts pending.

CI #41: 30/30 tests, production build and decoded wheel validation passed; 5985520-byte GLB. Alpha artifact uploaded; deploy failed without accessible job logs. Feature pushes now build downloadable alpha only; deploy on main or explicit workflow_dispatch, with configure-pages diagnostic. First-load service worker registration now has a bounded wait before GLB fetch. Browser verification pending.

CI #43 and Alpha #12 build passed; Pages deploy intentionally skipped. Stabilization: reindex split wheel geometry with full attribute matching; exclude hidden descendants, mirrored transforms and meshes with children from rigid batching; reject unsupported LOD draw ranges and invalid index counts; avoid loading-time adaptive resolution changes; restore world up in orbit. Visual verification pending.

## V16.7 frame pacing diagnostics
Use `perfTrace=1&frameTrace=1` for `Wangan long frame` records above 33.3 ms. The record pairs the callback interval with the preceding callback CPU snapshot, not the current callback. The snapshot is cleared on trace reset; CPU stages are measured subsets and otherCpuMs is a residual, not GPU time. Console logging and snapshot collection may perturb measurements; compare with frameTrace=0. Benchmark framesOver33_3Ms is independent of the legacy slowFrames (>50 ms). GPU query results remain interval aggregates, not frame-correlated. No visual or gameplay changes intended; runtime acceptance pending.

### V16.7.1 bounded frame logging
With frameTrace=1, each benchmark interval logs at most nine initial long frames and one worst-frame record (which may duplicate an initial record). longFrameSeen counts all attributed overruns; longFrameLogged counts emitted detailed records. Reset clears the sample state. Legacy benchmark counters remain unchanged. Other console messages are not capped by this change.

### V16.7.1 draw attribution
Enable `renderTrace=1` alongside perfTrace. On the final frame of each benchmark interval, renderBufferDirect counter deltas are grouped by object ancestry (road, city, npc, player, shadows, effects, other). This is a single-frame sample, not an interval mean; other includes unclassified objects and postprocessing. Calls bypassing renderBufferDirect may be absent; compare bucket totals with renderer.info totals. Reflection draws are included when enabled. No additional passes or visibility changes. The optional wrapper adds CPU overhead; compare with renderTrace=0.

### GPU pass and NPC template audit
`gpuPassTrace=1` replaces whole-frame GPU queries with labeled nonnested queries. `gpu.passes` reports asynchronous sample means and maxima; aggregate gpu.meanMs in this mode is a mean of individual queries, not a frame total. Queue saturation can bias pass sampling; sample counts must be inspected. `npcGeometry` reports template mesh/group/material/geometry counts and raw triangle counts, not visible draw calls. No geometry changes.
