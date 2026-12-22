# Wangan V10 — Performance Cleanup

## Asset replacement (approved)
Replace Isuzu Elf (69,031 source triangles) and Nissan Laurel C35 (39,646 triangles, 1,762 nodes) with lighter vehicles. Preserve a Japanese commercial vehicle and sedan role where practical. Replacement models are not yet selected; remove originals now; replacements will be added after validation. Target 8,000–15,000 triangles per vehicle, preferably fewer than 20 mesh primitives, shared opaque materials, four independently rotating wheels with correct pivots, correct scale and orientation, and documented redistribution rights. Inspect native LODs before generating any. Do not generate three levels by default. GTO and Aristo already have fewer than 9,000 source triangles; evaluate reuse of original geometry.

## Cleanup and future optimization backlog
Remove experimental dynamic NPC instancing, spatial indexing for eight active NPCs, procedural proxies, GPU warmup scheduling, coupled scene-detail adaptation and full-screen blur from the baseline. Retain static batching, collision broad phase, fixed-step physics, profiling and basic resolution adaptation. Revisit building detail generation (avoid allocating hidden geometry), worker streaming, wheel calibration and per-model LOD only after profiling. Keep original assets and Git history. Do not restore experimental systems without independent A/B evidence.

## Acceptance
Compare identical 120-second runs on the same hardware, resolution, vehicle and traffic conditions. Record FPS, 1% low, P95/P99, CPU/GPU timings, draw calls, triangles, memory and frames over 50 ms. Validate wheel rotation, collisions, appearance, asset loading and CI. Targets: 60 FPS, 1% low >=50, P95 <=18 ms, P99 <=22 ms; these are goals, not measured results. Replacement assets must pass visual and functional checks before inclusion.

## Fleet cleanup update
Elf and Laurel removed from active fleet and asset build lists. Elf also removed from player catalog. Leaf removed from player catalog and asset build; not part of Wangan NPC fleet. Five NPC types remain; preserve 58% occupied-slot probability by scaling selection over 76 weight units (44/76).
Lexus LC 500 (lc500) removed from player catalog, asset build and chassis calibration by user request.
