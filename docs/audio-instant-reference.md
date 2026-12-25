# Instant audio layers / first reference candidate

Scope: **instant** game playback, using the existing Web Audio `DrivingAudio` lifecycle. No separate offline audio pipeline, no replacement of the approved engine baseline and no collision sounds.

## Current reference candidate
- Vehicle: `stock-s15` (Nissan Silvia S15 / SR20). Candidate only; existing engine DSP/bank is reused as-is and **is not certified as an SR20 sample-matched timbre**.
- Layer gain targets (linear, pre-master): engine 1 (unchanged), road .13, tires .30, environment .12. Road/screech gains are driven by speed/surface and wheel slip. Mixer/master mute still covers all.
- Road source: deterministic band-limited synthesized asphalt rumble (looped filtered noise). No paid or external assets. Road grows with speed; none at rest.
- Tire source: optional user-approved `public/audio/tires/skid.ogg`. Absent until upload, so no claimed audible screech.
- Environment source: optional user-approved `public/audio/environment/night_city.ogg`. The current `audio-import/ambience/nightstreet.mp3` is **staged only** and intentionally not auto-published.

## User uploads and import policy
- Source environment: `audio-import/environment/`. Source tire scrub/squeal: `audio-import/tires/`.
- Stage WAV/FLAC/OGG/MP3. Record sample origin/license and check loop boundaries. Copy approved loop audio to runtime paths above (OGG) and listen in browser before declaring accepted. Sources may be large and are never automatically shipped.
- If the game is served from a subpath, URLs resolve from Vite `BASE_URL`.
- On audio unlock, new channels connect to pre-existing master. Missing optional files are nonfatal. `?audio=off` continues to avoid unlocking; KeyM mutes all.
- No change to WASM motor, gearshift, stereo spatial engine source or approved v7 state.

## Acceptance checklist
1. CI `npm test` and `npm run build` pass for this branch.
2. Road level rises gradually above 8 km/h, drops at rest, and reacts to wetness/roughness without clicks.
3. No tire screech at zero speed; increasing controlled slip raises the tire layer once a reviewed asset is available.
4. Environment loop has no noticeable seam; no doubling or clipping; KeyM and `?audio=off` work.
5. Listen to S15 at idle, accelerating, decelerating, sliding, tunnels, camera changes; record short subjective acceptance/adjustments.
6. Verify CPU, levels, no clipping and no regression to engine audio in browser.

Implementation status: review candidate; tests, deployment and subjective listening are **not claimed**.
