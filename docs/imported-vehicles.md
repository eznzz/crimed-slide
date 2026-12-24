# Imported vehicles
180SX and 911 use actual wheel mesh names; S15 uses actual material names from GLB. Split indexed triangles into four spatial quadrants after world alignment. Tire and rim bounds define independent pivots and measured radii; brakes steer but do not spin (combined brake meshes are not yet separated into rotor/caliper). Physics uses measured mounts and radii, provisional mass and CG. Axes are initially +X; camber fitting and visual verification pending. Existing 240SX binder unchanged. Lights/exhaust retain generic bounds-based placement.

Stock FD (`stock-fd`): catalog registration only; provisional length 4.285 m and generic stock audio parameters (not a physical cylinder specification). Model-specific calibration, attribution review and visual/runtime verification deferred at user request.

CI validation: MotorV8 test still renders and checks finite audio samples for stock-fd but excludes its placeholder/default shared sound from uniqueness assertion; independent sound integration is explicitly deferred.

## VEH-FD-01 — Spirit R Type A integration (VERIFY)
Asset JSON audit: 29 materials; painted mirrors, spoiler and headlight covers use mazdaM_CarPaint_Max_018, main paint variant mazdaM_CarPaintNormal_Max1. Match paint parameters, preserve mirror glass and trim. Original rim main linear RGB .194132 each, metallic .796955, roughness .400763; retain dark metallic finish, no unverified factory recolor. Tire texture retained, rubber metallic 0 roughness .85. Correct yaw by PI before wheel calibration. Bind exact clear front and red rear lens meshes, exclude painted covers and reflectors; brake response via existing rear material update. Visual verification of lamp positions, pop-up geometry and wheel finish pending. No changes to other cars or frozen engine.

## VEH-LIGHT-01 / VEH-POPUP-01 (VERIFY / OPEN)
L toggles player front beams, bound emissive front materials and rear running lights; default enabled, brake independent. GLB audit: all six assets have zero animation clips. Spirit R separate L/R five-part assemblies with common per-side transforms; NSX-R separate L/R groups and rotated parent transforms; custom AE86 SK_Light_F group six parts, side split not verified; 240SX/180SX two named headlight meshes, independent pivots not verified; stock AE86 no explicit headlight node names, MAT_Lights materials require geometry audit. Mechanical motion remains OPEN pending pivot and geometry calibration; no arbitrary rotation or claim of open default geometry. Existing frozen system retained.

## CTRL-01 / CTRL-02 (VERIFY)
R recovers in place, preserving x/z/yaw and resetting drivetrain, suspension, wheel dynamics and interpolation; no route restart or frame clock reset. Q runtime economy toggle removed; initial quality profile unchanged. HUD replaces Q with L LIGHTS, R RECOVER and current branding. Mechanical popup calibration remains open.

## V18.4 / VEH-POPUP-01 — FD first implementation (VERIFY)
Spirit R uses ten source transform nodes, validated as two five-part assemblies with shared local origins. Candidate open angle -60 degrees about source X; 700 ms smoothstep, initial open, beams bound at open pose and enabled only when fully open. No source GLB edits. Visual calibration required; remaining five models OPEN. No engine optimization.

## V18.4.1 / VEH-POPUP-01 (VERIFY)
Extend source-node popup controller to NSX-R (existing open 24.5-degree transforms), custom AE86 (six shared meshes), 240SX and 180SX (misc_a group). Candidate common-axis pivots and angles require visual validation; protect moving descendants from rigid batching. Shared-mesh front anchors approximate paired positions. Stock GT-Apex remains OPEN: generic Object_50/Object_63 lamp geometry identified, moving covers not isolated. No GLB edits or engine optimization.

## V18.5 / CTRL-03 / PHYS-REV-01 (VERIFY)
R recovers 75 m behind current route projection, centered and tangent-aligned; arena origin fallback. Reverse uses S/brake near standstill, W/throttle brakes reverse, capped 25 km/h; isolated low-speed kinematic branch shared by both physics paths, signed wheel rotation and R HUD. Traffic-safe recovery remains OPEN; reverse lamps and dedicated reverse audio OUT OF SCOPE; no forward tuning changes. VEH-FD-02 remains OPEN: rear lens, cabin red elements and panel seams require material audit. Savanna FC3S joins popup audit alongside GT-Apex.

## V18.5.1 / VEH-FD-02 (VERIFY)
Preserve source tint and opacity on non-headlight clear lenses, including rear outer cover; red inner lens opacity .45 and roughness .18 candidate. FD black plastic trim only: metalness 0, roughness at least .55; original paint unchanged. Source interior materials have no emissive factor; red cabin elements remain OPEN pending texture/visual audit. Reverse lamps and dedicated reverse audio explicitly OUT OF SCOPE by owner decision. FC3S and GT-Apex popup geometry remains OPEN.

## V18.5.2 / VEH-FD-02 (VERIFY)
Owner reports red reflective artifacts near headrests/doors persist with L off. Candidate dielectric calibration for three exact FD interior material names: metalness 0, roughness >= .8, remove metalness map only; preserve base color textures, chrome, geometry and global lighting. Exact offending mesh not established; visual comparison required. Regression test added. FC3S/GT-Apex popup audit remains OPEN.

## V18.5.3 / VEH-FD-02 (VERIFY)
Owner confirmed seat-related artifact in rear view. Candidate depth fix scoped to Interior5_Mesh_007 with exact Interior_Max1 material: alpha cutout .5 rather than BLEND, depth write/test enabled, double-sided. Shared atlas and original color retained; doors and glass unaffected by this depth change. Exact seat submesh and atlas alpha distribution not verified; visual acceptance required. Combined with pending V18.5.2 PR87 rather than conflicting PR.

## V18.5.4 / VEH-FD-02 (VERIFY panel gaps)
Owner visual acceptance: seat artifacts resolved by V18.5.3; rear lamp glass corrected by V18.5.1. Freeze both. White panel gaps persist. Source audit: Engine_Max1 BLEND, metalness .7055, roughness .419; used on inner front fender strips and chassis. Window surround material metalness .7177, roughness 0. Candidate: exact inner fender/chassis engine meshes use alpha cutout .5, depth write/test, metalness 0 and roughness >= .75; exact window surround dielectric roughness .8. Exterior paint, seats, lamp glass and global lighting unchanged. Actual gap cause and alpha distribution not yet confirmed; visual acceptance pending. Regression test added.
