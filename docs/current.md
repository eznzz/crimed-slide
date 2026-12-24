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

### V14.5.5d — Frame Pacing (VERIFY)
Hotfix restored GPU interval means 8.87–8.95ms and three fully passing 10s intervals; 50s sample incomplete, worst frame 3166.9ms, +49 programs in a slow render. Preserve synchronous FULL reflections. Warm representative painted NPC materials through HDR/cube pipeline and execute actual zone render passes before gameplay. Slow-render telemetry separates current-frame reflection CPU and net program growth from main pipeline, rather than relying on stale last-capture timing. Program counts are net changes, not exact compilation timings. Extra startup cost possible; no guarantee all variants are covered. CI and 120s FULL benchmark pending; shadow CPU optimization and V15 deferred.

### V14.5.5e — Shadow CPU Optimization (VERIFY)
V14.5.5d: 160s FULL, six passing windows, shadow peak 18ms, final CPU 24.03ms. Replace all-edge-per-row scanning with edge row ranges and reusable intersection buffers; preserve exact intersection predicate, coverage, max union, tent filter, atlas format/resolution, existing adaptive budget and road mesh. Remove temporary flattened bounds arrays. Report mean projection/raster/filter/mesh CPU stages. Full atlas upload unchanged; no quality reductions. CI, visual comparison and 120s FULL benchmark pending. Target shadow mean <=1.5ms, peak <=3ms, not guaranteed. V15 deferred.

### V14.5.5e.1 — Geometry Projection (BASELINE)
V14.5.5e benchmark: 110s, 8/11 passing, projection dominates shadow CPU. Reuse monotone-chain sort/chain/output workspaces and mask records; skip projections below existing alpha threshold and beyond existing atlas capacity; reuse updated root matrix for center. Preserve all sampled vertices, exact projection formula, hull predicate, mask resolution and filter. Transform and hull substage telemetry added; projection also includes light selection and bounds. No cross-instance proxy sharing or approximate hull caching. CI, contour equivalence and 180s FULL runtime pending. Target projection <=1ms, not measured. V15 deferred.

### Frozen Wangan FULL baseline — 2026-12-22
Canonical runtime baseline: V14.5.5e.1, PR #50, commit 8fbc645a4d9fda160599995e3e4eb47932480d4e, branch `baseline/wangan-v14-5-5e-1`, bundle `index-DH08fH6Z.js`. User requested freeze. Runtime: 17 intervals (~170s), 16 consecutive passing intervals (~160s), three slow frames in first interval only, 733.4ms worst frame, +52 main-pipeline programs, GPU interval means 8.81–9.94ms, scale 1, physics ~120Hz after first interval. All FULL flags true, synchronous reflections. Preserve visual systems and existing adaptive shadow budget. This is a stable gameplay baseline, not full acceptance: 180s test and visual equivalence pending; shadow CPU target unmet, startup shader stall and favicon 404 remain. Defer V14.5.5e.2 convex hull and V14.5.5f submission optimization to technical backlog; V15 requires separate scope approval. No runtime changes in this freeze.

### V15.1a — Shared cross section and graph foundation (VERIFY)
User approved V15 including rare junctions, topology-linked 3/2 lane transitions, purposeful sustained curves (no gratuitous zigzags), worn red anti-skid surface, advance warnings, red-white chevrons, banking, hatched shoulders and anticipatory NPC braking. Shared 3.25m lanes, .925m shoulders, .15m markings and 11.6m deck; traffic centers and render/strip markings aligned. Added pure 2/3-lane taper and directed segment/link validation helpers with unit tests. Runtime remains single three-lane legacy profile: no active branches, lane transitions or alignment reconstruction yet; these require coordinated physics, traffic, camera and streaming migration. FULL baseline untouched. CI and runtime verification pending.

## V18.3 — Frozen system baseline
Owner decision: end experimental optimization. Restore V18.1 runtime behavior from 9cd554cf2b24f18fa8f0d47efa9a9a679cf33e3f (revert V18.2 hull candidate rejection and extended shader warmup). Retain approved visual assets, UI, audio, physics, road and traffic. Shared system baseline applies to all levels without overriding level-specific settings. Wangan measurements support a practical baseline choice, not controlled cross-level acceptance. SHADOW-12 and SHADER-01 deferred; QA-07 remains open, non-blocking for content development. No further speculative optimization; reopen only for critical defects or release acceptance. V18.3 implementation and CI verification pending.

## V19.0 / TUNNEL-01 (VERIFY)
Owner-approved tunnel redesign candidate: default TunnelV2, rollback tunnelV2=0. Existing 160 m chunks, road width, 480 m tunnel cadence, traffic and physics unchanged. New 7.15 m crown, curved shoulders, panel/concrete textures, portal rings, instanced static fans, cabinets, cable runs and neutral LED fixtures. No additional dynamic lights or external assets. Visual acceptance, portal clearance and performance verification pending; frozen V18.6.2 legacy tunnel remains reversible. References: https://www.e-nexco.co.jp/en/activity/word_data/wording/tunnel/ and https://www.shutoko.jp/ss/shutoeco/en/kankyo/teitanso.html . Not a replica of a real tunnel.

## V19.1 / TUNNEL-02 (VERIFY)
Shared deterministic Tokyo-inspired lining and concrete albedo 1024², relief 512², exit sign 512×256. Bump maps instead of separate normal/roughness maps; scalar roughness retained. Approx. 14 MiB RGBA texture storage including mipmaps, no external texture downloads. Correct side-facing exit sign plane and dispose shared resources. Procedural materials are not image-generated photographic assets; visual and GPU validation pending.

## V19.2 / TUNNEL-03 (VERIFY)
Add shared 512² procedural metal albedo, deepened portal collars with inner and outer returns, closed lower shell edges, fan mounting plates and static camera-like housings. Extend tunnel gantry suspension to new crown height; legacy height preserved with tunnelV2=0. No new dynamic lights or external assets. Portal approaches/retaining walls and visual lighting calibration remain pending. Main V19.1 CI/deployment still running at branch creation; visual acceptance not established.

## V19.3 / TUNNEL-04 (VERIFY)
Add tapered 24 m approach retaining walls in adjacent open chunks, outside the existing barrier envelope, only at tunnel boundaries. Geometry follows road point() and is streamed/disposed with chunks. No new materials, lights, textures or road/physics changes. V19.2 CI passed before this update; V19.3 CI and visual acceptance pending. Inspect approach overlap with existing underpass/urban assets before accepting.

## V19.4 / TUNNEL-05 (VERIFY)
User reports FPS drops, bright asphalt portal discontinuity and stepped engineering joints. Remove tunnel bump maps and emissive map samples, reduce constant lining emission, replace segmented cable boxes with continuous road-following rectangular strips, align dynamic tunnel light candidates with LED positions and reduce their intensity/range. Preserve asphalt material, outside lighting profiles, physics and legacy tunnelV2=0 lighting. FPS recovery and visual continuity require in-game measurement; root cause not yet profiled.

## V19.5 / TUNNEL-06 (VERIFY)
Match V2 tunnel fixtures, lining emission and dynamic light hue to the existing open-road street-light color #ffdfad. Double fixture spacing from 8 to 16 m in both geometry and light candidate layout (60 rather than 120 fixtures per 480 m tunnel). Preserve two rows, existing intensity/range and legacy tunnelV2=0. Spacing is a visual design choice, not a verified Tokyo engineering standard. FPS regression remains open; no performance recovery claim.

## V19.6 / TUNNEL-07 (VERIFY)
Share fixture spacing, lateral offset and height between tunnel/underpass geometry and dynamic light candidates. Underpass candidates now follow green ceiling fixtures at 8 m, ±3.8 m, 6.14 m; suppress redundant street poles only when roadDetail is enabled. Preserve tunnel 16 m layout, legacy rollback, green hue and existing dynamic light pool size. Active lights remain a subset of visible fixtures. Visual and GPU validation pending.

## V19.7 / TUNNEL-08 (VERIFY)
First fixture integration pass: neutral procedural 128² diffuser texture, expanded tunnel housing and underpass housing/mount, PointLight anchors immediately below diffuser bottom. Retain pool and spacing. Generated concept is visual reference only; production atlas, directional road masks and actual directional lighting remain pending. PointLights are omnidirectional. No FPS claim.

## V19.8 / TUNNEL-09 (VERIFY)
Add procedural 128² soft road light mask, one road-conforming additive batch per covered chunk, aligned with fixture rows and spacing. Reduce covered PointLight intensity by 35% with masks enabled; no new dynamic lights. Rollback fixturePools=0. PointLights remain omnidirectional; ceiling spill is reduced, not eliminated. Production artistic atlas and fixture halo remain pending. GPU/visual validation required.

## V19.9 / TUNNEL-10 (VERIFY)
Procedural 512² neutral housing texture for both covered zones, 128² soft additive downward-facing tunnel halo, shared instanced geometry. No light pool or intensity changes. This is procedural art, not the generated concept atlas; underpass halo and visual matching remain pending. GPU/visual validation required.

## V19.10 / TUNNEL-11 (VERIFY)
Underpass downward-facing green halo uses one instanced plane batch per chunk; both zones share diffuser thickness and source/halo gap constants. Source 10 mm below emitting face, halo 15 mm below. No new dynamic lights or spacing changes. Acceptance: inspect fixture attachment, road mask alignment, portal transitions, ceiling spill and compare identical route/hardware with fixturePools=0 and tunnelV2=0. Procedural textures remain; generated reference atlas not integrated. Visual and GPU acceptance pending.

## V19.11 / TUNNEL-12 (VERIFY)
Covered fixture forward activation envelope x3 by default, x4 via fixtureForward=4, x1 via fixtureForward=1. Extend candidate search in travel direction and filter by actual activation envelope before existing nearest/forward-biased pool ranking. Rear envelope, individual light range, intensity settings and pool size unchanged. This extends eligibility, not guaranteed illuminated distance: dense rows and fixed pool may still limit visible benefit. Compare identical route and hardware; verify reverse direction, transitions, FPS and visible reach.

## V19.12 / TUNNEL-13 (VERIFY)
Actual Expressway pool is six PointLights. Covered zones with static masks and extended activation reserve four nearest ranked lights and one complete forward fixture pair at 32–96 m (target 48 m), falling back to original ranking if no pair. Distant streamed chunks retain static masks and luminous diffusers; no extra lights or streaming range changes. Rollback fixtureTiers=0. This does not guarantee 3–4x visible reach; test near-field brightness, pair switching, shadow behavior and FPS. No measured improvement yet.

## V19.13 / TUNNEL-14 (VERIFY)
Visual rejection of V19.12: abrupt near-field activation and unchanged apparent fixture locations. Preserve six lights, retain matching slot identities, fade out over 350 ms before reassignment and fade in over 600 ms. Reset on large route jumps. Move both fixture rows inward (tunnel 2.65 m, underpass 2.85 m); raise tunnel diffuser to 6.35 m, adjust housing and mount, widen diffusers. Shared anchors update masks and dynamic lights. Strengthen overlapping static road masks (opacity .22, half-length .85 spacing). Candidate visual correction, not verified; check brightness, mounting, streaming, FPS and transitions. No new lights.
