# Wangan visual acceptance — 2026-12-23

User accepted 19 of 20 checklist items. This is feature acceptance, not a new measured performance baseline.

## Accepted defaults
- Continuous concrete barriers; noise panels with geometric corrugation; street_light.glb; removal of legacy rails and floating reflectors.
- PBR microstructure with protected roughness; wear and repairs; cracks and bitumen seams; expansion joints; drainage strips and grates; worn white markings; arrows between joints; no diagonal shoulder markings.
- Neutral five-model traffic palette (30/25/20/20/5); original headlamp and tail lamp emissive materials; stronger brake lights.
- Dynamic tire marks, drift smoke, speed-dependent peripheral blur with sharp center.

Launch: `?map=expressway`. Diagnostic opt-outs: `smoothBarriers=0&noisePanels=0`, `pbrAsphalt=0`, `asphaltWear=0`, `tireFx=0`, `speedBlur=0`. Noise panels require the concrete barrier profile, so disable both barrier flags to restore legacy rails.

## Not accepted
Original asphalt texture rendering and opacity restoration remain under review. Existing implementation is retained for diagnosis, not declared accepted. No change to cinematic, liveReflection, cityLight or npcLights defaults. No exits, junctions or donor GLB barriers. No new performance or visual equivalence claim.
