# Expressway Run v0.1
Select Expressway Run or ?map=expressway. Endless Shuto/Wangan-inspired three-lane night highway with broad bends, elevation, concrete barriers, urban silhouettes and 480 m tunnel sections every 1920 m. Nine streamed chunks, shared road profile for collision, height and surface. The route is longitudinally endless, not a closed geographical ring or replica of Tokyo. No traffic, junctions or tunnel-specific reflection/audio yet. Visual and performance validation pending.

## Living expressway
24 lightweight procedural traffic vehicles in three lanes, streamed relative to player; sedan/truck silhouettes, headlights and taillights, lit building windows, Japanese Wangan signs and four recycled road lights. Disable traffic with traffic=0. Traffic is visual only, no collision or lane changes yet. No additional GLB downloads.

## Approved Traffic Fleet v2.0
March 19%, Leaf 18%, Alphard 17%, Elf 10%, AE86 4%, empty 32%. 26 approved colors, exact paint material allowlists, shared geometry and cached material variants. Re-roll on slot recycling. No procedural boxes; missing assets leave empty slots. Visual paint acceptance and performance pending.

## V19.0 / TUNNEL-01 (VERIFY)
Owner-approved tunnel redesign candidate: default TunnelV2, rollback tunnelV2=0. Existing 160 m chunks, road width, 480 m tunnel cadence, traffic and physics unchanged. New 7.15 m crown, curved shoulders, panel/concrete textures, portal rings, instanced static fans, cabinets, cable runs and neutral LED fixtures. No additional dynamic lights or external assets. Visual acceptance, portal clearance and performance verification pending; frozen V18.6.2 legacy tunnel remains reversible. References: https://www.e-nexco.co.jp/en/activity/word_data/wording/tunnel/ and https://www.shutoko.jp/ss/shutoeco/en/kankyo/teitanso.html . Not a replica of a real tunnel.

### V19.0.1 / TUNNEL-01
Fix CI TS2345 by explicitly accepting BufferGeometry for instanced engineering elements. Texture budget target: 1024² shared concrete and lining, 512² engineering materials; Tokyo urban expressway aesthetic, no additional dynamic lights. Generated texture assets and visual acceptance pending.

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
