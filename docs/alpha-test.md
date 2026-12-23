# NIHONGO RUSH — v0.1.0 alpha candidate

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

Feature pushes produce alpha build artifact without automatic Pages deployment. Download from Actions, unzip, serve locally using npx serve . (not file://). For Pages enable GitHub Actions in repository settings, allow intended branch in github-pages environment, then manually dispatch Alpha deployment or merge reviewed PR to main. Deployment remains unverified.

## Current alpha — NIHONGO RUSH
https://eznzz.github.io/nihongo-rush/ — main V17.0.5 CI and deployment successful; V17.0.6 PR #75 pending. Historical v0.1.0 checklist above is retained for reference, not current acceptance.
