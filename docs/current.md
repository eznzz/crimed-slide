# Current project baseline — V14.4
Updated 2026-12-22. PR #35 merged (ccb44bb4). This document supersedes conflicting historical subsystem notes; ROADMAP.md tracks outstanding work.

## Runtime
Three.js / TypeScript / Vite; fixed 120 Hz physics, three maps (Industrial Arena, Mountain Pass, Expressway Run). Player fleet: 240SX, 180SX, S15, R34, AE86, RX-7, 911, GT3 RS. Traffic: GTO, Impreza, Altezza, Aristo, Vellfire; five loaded templates, up to eight active models, bounded pools. AI following, braking, lane changes and collision handling implemented; visual and behavioral acceptance pending. Optimized NPC GLBs generated at build; optional KTX2 fallback.

## Wangan rendering
V13–14: streamed road chunks, tunnel zones, city GLB option, chase camera, HDR peripheral blur, grain, zone lighting. V14.2 optional 64px cube reflections on player body; V14.3 movement-aware capture cadence (0.75 s minimum, 8 m movement or 3 s refresh), stable shell strips, experimental NPC lamps and independent unlit city mode. Exact optical anchors and emissive masks not implemented. Road lighting is not full scene reflection; global shadow maps disabled, contact shadows approximate planar decals. NPC shadows and profile-conforming projections pending. Tunnel flicker fix requires visual confirmation.

## V14.4 startup
Default Expressway shaderWarmup=1 gates gameplay until NPC templates, texture uploads, sampled road zones, compileAsync, optional cube capture and first postprocess render complete. Not exhaustive: first NPC attachments and render-target variants can still compile. Progress is stage-based, not time estimate. Existing light budget unchanged; variant reduction pending.

## Latest observed benchmark (user log, 2026-12-22)
Dynamic reflections enabled, cinematic, scale 1. Warmup 18.965 s; vehicle ready 29.529 s from performance time origin. NPC load .708 s, compile .294 s, textures 7.000 s, scene compile .298 s, reflections 8.595 s, postprocess 1.176 s. Programs 194 at ready, 277 after initial slow submissions. Worst slow submission 795.8 ms; first 10 s 52.90 FPS, 1% low 4.74, P99 65.7 ms, six slow frames, max frame 783 ms. Subsequent nine windows: ~60 FPS, P95 17.4–17.5 ms, GPU mean 7.84–8.42 ms, zero frames >50 ms; eight of nine meet all targets. Five templates loaded. Vellfire calibration reports eight clusters; user reports other four models' wheels static and Vellfire wobble. No matched cold/reload A/B yet. These are observed results, not universal guarantees.

## Reproduction
Use map=expressway and same car, route, browser, resolution. Append &cinematic=1&cityBuildings=1&perfTrace=1. Compare shaderWarmup=0/1 and liveReflection=0/1 independently, cold and reload, 120 s after ready. Record warmup, slow render, benchmark logs; target 59.5 FPS, 1% low >=50, P95 <=18 ms, P99 <=22 ms, zero >50 ms frames after ready. Separate startup from steady state. stableShell=0 control; filmGrain=0 isolates geometry flicker; npcLights=1 and cityLight=1 experimental. No claim of passing all gates.

## Next
V14.5: wheel node metadata and four-corner axis calibration; profile-conforming player/NPC shadows; asphalt microstructure, normal/roughness and wetness; localized road reflections; remaining shader variants. V15: continuous road cross-section geometry (see wangan-v15-road-geometry.md). Preserve asset licensing gate and historical audio acceptance requirements.

## V14.5.1 wheel fix — verification pending
Imported Object3D wheel pivots and suffixed spin names accepted; spin metadata persisted in GLB. Candidate clusters constrained by physical corner, four distinct corners required before attaching, largest candidate vertical bounds used as provisional hub Y/Z. No measured per-model hub fit or caliper separation yet. Rebuild NPC assets and verify four animated wheels per model, no wobble or body motion; invalid calibration must remain static rather than rotate incorrect geometry.

## V14.5.1a — targeted axle fit (VERIFY)
User visual acceptance: GTO, Impreza, Aristo rotate correctly; Altezza and Vellfire rotate with wobble. Altezza front wheels are pre-steered in source. Added referenced-vertex covariance axis estimation and oriented bounds center/radius for these two models only, neutralized fitted Altezza front steering, persisted axle metadata. Fit is heuristic, not circle regression; rejected fits retain prior behavior. Exact hub measurements, caliper separation, asset rebuild and 360-degree visual validation remain pending.

## V14.5.2 — asphalt microstructure (VERIFY)
V14.5.1a user visual acceptance: all five NPC models now rotate correctly across the two test rounds; caliper separation and automated geometry checks remain open. V14.5.2 adds deterministic 256² tileable normal and roughness textures, approximately 8 mm aggregate cell spacing, 0.5 m repeat, mipmaps, anisotropy 4 and dielectric metalness 0. Existing albedo retained. Default on; pbrAsphalt=0 restores previous material. Macro wetness, tire wear refinement and localized lighting remain pending. Compare identical route/camera with pbrAsphalt=0/1; inspect close-up and distant shimmer, GPU and startup timings. No CI or visual acceptance yet.

## V14.5.3a — anchored lamps and contact decals (VERIFY)
User accepted V14.5.2 asphalt; reported persistent moving left light pool and missing player shadow. Default zone lighting now selects two fixed lamp positions matching road fixture spacing; distance fade, but nearest-pair switches can still pop. Contact decals double-sided, raised to 0.10 m, enlarged, render order 5; active NPC slots 40+ rebuilt each frame. Planar tangent approximation remains, not full profile-conforming mesh. No global shadow maps. Widths approximate. Localized wet reflections and vehicle light projections pending. CI and visual acceptance pending.

## V14.5.3b — hybrid shadow diagnostic (VERIFY)
V14.5.3a visual rejection: missing shadows and late lamp activation. New rounded rectangular opacity texture, width multiplier 2.2, length 1.45, corrected pitch sign, magenta contactShadowDebug=1, up to two approximate directional decals per vehicle using active lamp positions. Six dynamic lamps instead of two, range 48 m, distance fade 32–64 m. Still planar decals and approximate vehicle dimensions; no static 160–240 m lighting, no exact silhouettes or seamless lamp reassignment. GPU cost may increase; CI and visual tests pending.

## V14.5.3c — geometry-derived shadow prototype (VERIFY)
V14.5.3b debug screenshots confirm player/NPC decals visible but oversized and independent. New default Wangan batch uses cached root-local sampled mesh vertices (max 1024 per root), convex hull of vertical and lamp projections, one dynamic vertex-color mesh, max 65536 vertices. Frame-time EMA adjusts directional count 0–2 every 60 frames; player retains at least one candidate. Debug magenta contact/cyan cast; geometryShadows=0 legacy. Convex hull is not exact silhouette, cached wheels do not articulate, hard edges and overlapping alpha remain; road height sampled at hull vertices only. Static far lighting pending. CI and runtime performance unverified.

## V14.5.3d — unified vehicle shadow mask (VERIFY)
PR42 remains open; extend it rather than stack a dependent PR. Per-vehicle contact and light-projected convex contours are rasterized into scanline coverage with max alpha, emitted as non-overlapping runs in the existing batch. Player grid 0.10 m; NPC 0.14/0.24 m depending on adaptive budget, bounded 256x256 and 65536 batch vertices. Unified magenta debug. No double alpha within a vehicle; overlap between vehicles remains. Grid edges, convex approximation, hard alpha transitions, CPU cost and buffer exhaustion need validation. Static distant lighting pending. CI/runtime unverified.

## V14.5.4 — shadow smoothing and camera corridor (VERIFY)
User confirms unified shadows work. Filter combined max-alpha mask with separable tent and linear texture filtering, 512x512 RGBA atlas, 16 slots, player 128px, NPC 96/64px adaptive, road grid <=1.5m nominal, one batch. Camera boom sampled every 0.25m against road corridor, lateral margin .45m, tunnel ceiling 5.25m, all modes, cameraCollision=0 A/B. Existing arena raycast retained. Corridor is conservative analytic approximation, not arbitrary mesh or NPC collision; invalid anchor and near-plane clipping require tests. Atlas upload and CPU filter cost unmeasured; CI/runtime pending. Continuous distant road lighting remains pending.

### Wangan canonical environment and camera
User-approved city GLB `super_low-poly_background_buildings.glb` is the sole Wangan building source, default enabled; procedural box buildings removed from ExpresswayRoad, no fallback on asset failure. City base offset -5m, partial recognized templates accepted. Canonical Wangan camera: RaceCamera mode 3 default, free lag enabled by default independently of cinematic, existing pullback and speed lens retained, corridor protection enabled; hood mode 4 adds subtle speed-dependent vibration. User designates this camera family as reference for Wangan; new collision and vibration changes require runtime regression testing. Legacy freeCamera=0 and cameraCollision=0 remain diagnostic switches. CI and asset visibility pending verification.

### Continuous lighting and performance audit (VERIFY)
Open road asphalt uses persistent emissive lamp footprints at 40m spacing, streamed with road chunks; tunnel baked lighting retained. Six dynamic lights remain, forward-biased selection, 64m range, lamp-local zone color. Pool reassignment still possible; baked footprints are not physical reflections. continuousLighting=0 disables new behavior. perfTrace adds meanShadowCpuMs/maxShadowCpuMs and last reflectionCaptureMs. Compare 120s after warmup on identical route/car/resolution with full features, shadows off, live reflection off, continuous lighting off, camera collision off; record cold startup separately. Targets 59.5fps+, 1% low >=50, P95 <=18ms, P99 <=22ms, no >50ms frames. Runtime and CI not verified.

### V14.5.5a — FULL shader pipeline stabilization (VERIFY)
FULL is the sole acceptance configuration; STANDARD/MINIMAL deferred. Benchmark showed 208→331 programs, 9.89s render stall, reflection capture 1.83s, 100% scale. Warm actual cube/HDR/postprocess targets and sample four road zones with relocated car/camera and zone lighting. No quality reductions. Startup may increase; runtime compilation not guaranteed eliminated, NPC variants and program eviction remain to investigate. Incremental cube capture is next. CI/runtime pending.

### V14.5.5b — Shadow Atlas CPU optimization (VERIFY)
FULL benchmark: mean shadow CPU per interval 2.75–9.50ms, peak 17.3ms. Reuse world/projected vertex buffers, initialize invariant colors once, sample unique road grid vertices rather than each triangle corner, upload only used position/UV ranges. Preserve existing mask resolution, filtering, alpha union and adaptive budget. Full RGBA atlas upload and hull sorting remain. Target mean <=1.5ms, peak <=3ms, not measured yet. Next: incremental reflection capture and residual shader stalls. FULL only; STANDARD/MINIMAL deferred.

### V14.5.5c — Incremental reflections (VERIFY)
User confirms PBR asphalt visible; preserve material. FULL only. Runtime cube capture uses one face per frame, fixed probe origin per cycle, two 64px HalfFloat cube targets, publish only after six faces with mipmaps and PMREM refresh. Startup warmup remains synchronous. Log face count, pending face, cycle CPU time and graphics configuration (flags, not material validation). Tradeoffs: additional cube memory, temporal mismatch between faces, final PMREM cost; residual shader stalls not solved. CI and runtime pending.

### V14.5.5c-hotfix — Restore FULL baseline (VERIFY)
V14.5.5c failed runtime acceptance: 1/14 passing intervals, worst frame 3917.3ms, GPU interval mean up to 32.33ms. Restore V14.5.5b single-target synchronous CubeCamera capture, retain FULL configuration and cycle telemetry; reflectionCaptureMode=synchronous, facesRendered counts six per completed capture including warmup, pendingFace=-1. No quality changes. Root cause unconfirmed; differing scene complexity and cache state preclude controlled attribution. CI and 120s FULL benchmark required before further optimization.
