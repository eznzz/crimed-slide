# CRIMED SLIDE — v0.1.0 alpha candidate

## Launch
Node 22.12+; npm install; npm test; npm run dev.
Production: npm run build; npm run preview.
GitHub Pages: Settings > Pages > Source > GitHub Actions.
The deployment workflow builds the development branch and main. If the github-pages environment restricts branches, allow feature/game-foundation for preview.

## Manual acceptance checklist
- [ ] GLB loads without rig errors; all four wheels are visible and correctly aligned.
- [ ] WASD accelerates, brakes and steers; Space locks rear wheels.
- [ ] R resets car; C cycles chase/cockpit/orbit; M toggles audio; T toggles rig test.
- [ ] Straight acceleration and braking remain stable.
- [ ] Drift entry, countersteer and recovery are controllable.
- [ ] Camera position and windshield visibility are correct.
- [ ] Wet patches, spray, trees and HUD render without errors.
- [ ] Audio starts after interaction and mute works.
- [ ] Record FPS and browser console errors.

## Known limitations
Planar vehicle physics, provisional tuning, simplified suspension and audio, no reverse or manual gearbox, no collision system, no real-time planar reflections, no animated steering wheel. CI success does not establish browser playability.

Feature pushes produce crimed-slide-alpha artifact without automatic Pages deployment. Download from Actions, unzip, serve locally using npx serve . (not file://). For Pages enable GitHub Actions in repository settings, allow intended branch in github-pages environment, then manually dispatch Alpha deployment or merge reviewed PR to main. Deployment remains unverified.


## V18.6 / QA-SUITE-01 — Test suite cleanup (VERIFY)
Owner approved removal of 11 test files following the suite audit, except audio: src/world/JunctionAlignment.test.ts, src/world/JunctionDeck.test.ts, src/world/JunctionFurniture.test.ts, src/world/JunctionMeshData.test.ts, src/world/JunctionStripData.test.ts, src/world/RoadGraph.test.ts, tests/VehicleLod.test.ts, tests/VehicleTexturePool.test.ts, tests/OptimizeBody.test.ts, tests/CabinVisibility.test.ts, tests/RealFleetGeometry.test.ts. All audio tests including MotorV8 and FleetLimiter remain mandatory. Expected 41 of 52 test files remain on this base. Runtime code, asset audits, build and CI commands unchanged. Removed tests remain recoverable from Git history. QA-07 remains nonblocking; comparative optimization runs are deferred. CI and timing verification pending.

## V18.6.1 / QA-SUITE-02 (VERIFY)
Baseline main CI: 52 files / 141 tests, Vitest 14.27s, MotorV8 13.386s, ShadowTile 5.553s. Optimize test harness only: MotorV8 reuses cleared output buffers and parameters, caches redline and checks every sample directly; ShadowTile compares all atlas bytes with native Buffer.compare; SpatialAudio retains independent impulse generation and exact element comparison; PowerLimit retains every RPM check with direct failure. No runtime changes or reduced audio coverage. CI comparison pending. npm cache and worker tuning deferred until isolated timing is available.

## V18.6.2 / QA-SUITE-03 (VERIFY)
Owner supersedes earlier audio-test retention decision: remove audio test files introduced before 2026-12-23 UTC. Git history identifies all five audio-specific files as introduced 2026-12-21: tests/MotorV8.test.ts, tests/Synthesis.test.ts, tests/EngineBank.test.ts, tests/SpatialAudio.test.ts, tests/FleetLimiter.test.ts. EngineProfile and PowerLimit retained because they validate mechanical engine output, not audio. 36 test files expected; audio runtime unchanged. Removed tests recoverable in Git history. V18.6.1 ShadowTile and PowerLimit optimizations retained; removed audio harness optimizations superseded. CI pending.
