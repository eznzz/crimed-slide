# Fleet lighting
Material/node-specific emissive bindings for AE86, RX7, R34, GT3RS. LC500 retains projected lights pending identification of packed lamp materials. Exhaust origin uses rear-low named exhaust mesh bounds when available, otherwise original approximate position. Multiple outlets are not yet separated. Visual calibration pending; 240SX unchanged.

V1 custom calibration: independent rear anchors, surface-depth placement, local terminal exhaust vertex clustering; multiple flame planes share one event and atlas. Smoke and light remain on first outlet. Existing fallback remains when geometry cannot be identified. No per-model visual acceptance yet.

V2–V4 package: ?vehicleCal=1 reports selected lamp and outlet coordinates and sizes. Outlet clustering uses per-group terminal depth and material groups; diameter scales flame width, flash energy divided across outlets. Direction remains rear +Z, smoke remains primary. Actual model inspection and visual calibration pending.

V5: run node scripts/audit-custom-calibration.mjs after npm install. CI uploads custom-calibration.json with eight original GLB candidate inventories. Bounds are approximate aligned ground-relative coordinates, not final rig-local attachment points; names are candidates, not verified emitters. Use report and runtime vehicleCal diagnostics together before authoring overrides.

V6–V8 infrastructure: vehicleCal=1 adds cyan front, red rear, orange exhaust markers; magenta indicates fallback. VehicleCalibration.ts accepts verified body-local overrides, including outlet direction. Registry intentionally empty until actual audit and visual confirmation. Automatic direction remains +Z.

V9 audit evidence: 240SX/180SX tail meshes span both sides; S15 lights_lod0 rear, tail material spans front; RWB lights_lod0 rear and comet_lights front; AE86 shared exhaust material requires SK_Exhaust node; RX7 tailight bilateral; R34 EXT_Lights rear candidates; GT3RS Headlight_led also occurs at rear. Custom anchors split by local vertex side and reject wrong-end candidates. Packed materials remain unchanged. RX7 exhaust identification pending.

V10: terminal slice plane fit estimates modest rearward tilt; degenerate, noisy or steep fits retain +Z. This is a geometric estimate, not verified per-car pipe axis. Synthetic test covers a tilted ring. Actual GLB visual validation pending.

V11: smoke emitted at every detected outlet, following its direction with upward drift; six pooled sprites per outlet (max 24 for automatic detection). Single-outlet behavior retained except explicit zero initial opacity. Multi-outlet opacity divided by sqrt(count). No audio changes. Visual validation pending.

V12 acceptance checklist (each of 8 cars, vehicleCal=1): inspect front and rear markers with lamps on/off, brake on/off, front/rear/side camera; check each outlet flame origin and direction at limiter and throttle lift, smoke origin, no duplicate sound. Record screenshots and fallback markers before filling overrides. R34 audited rear candidates Object_78/84/88/90/92 and front Object_68; custom bounds measured in body-local space. Actual in-game inspection still required.

Stock S1: separate audit scripts/audit-stock-calibration.mjs inventories all 13 stock GLBs including FD, using catalog lengths and yaw corrections. CI artifact stock-calibration.json. Existing rear UV audit covers 12, FD has dedicated material handling. Stock exhaust still uses legacy single-point binding; no runtime changes until evidence is reviewed. Candidate bounds are not final rig-local positions.

Stock S2–S4 partial: audited exhaust material/node allowlist for Evo VI chrome, FD NickelSmooth and BRZ MI_Exhaust_DP.358. Automatic outlet extraction enabled for these bindings; all other stock cars retain legacy fallback. Stock lamp/exhaust debug markers enabled; UV profiles unchanged. Rear-low inventory now includes unnamed parts to identify remaining ten stock exhausts. Geometry candidates are not visual acceptance.

Stock S5–S7 partial: S15 Object_225 NickelSmooth and M3 Object_122 NickelSmooth.001 added to exact allowlist. Z432 Object_84, S13 Object_256 and NSX Object_141 are candidates only. Terminal vertex-cell audit covers merged underbody geometry; cells are not pipe centers. Seven stock models retain legacy fallback. Existing lamp UV profiles unchanged pending visual evidence.

Stock S8–S10 partial: trial exact bindings Z432 Object_84 Vehicle_Exterior_mm_ext, S13 Object_256 Material.004, NSX Object_141 Metal. M3 bank split only when terminal gap exceeds 8 mm and both spans exceed 25 mm; actual four-outlet result unverified. FC3S/STI merged rear kit candidates not enabled. Existing UV profiles unchanged.

Stock S11–S13 partial: FC3S RearKit FCMAT_Details_MAT_237 and STI RearKit sub_1MAT_Details_MAT_069 enabled as trials, not verified emitters. Rear override now takes precedence over stock UV; diagnostic logs distinguish override, stock-uv, geometry and fallback. AE86/R34/Abarth retain legacy exhaust. Existing UV values unchanged.

VeilSide custom rx7 only: mirror exhaust anchor and direction across local X=0, including legacy fallback. Flame, smoke, light and debug marker share corrected anchor. Stock FD unchanged. Fix diagnostic stock scope TS2304. Visual confirmation pending.

Stock S14–S16 partial: trial AE86 Object_44 MAT_Details_Chassis_0000.035 and R34 Object_29 Base_Material1. Abarth remains fallback because merged geometry is ambiguous. Exhaust diagnostic now reports actual count, source and fallback coordinates, plus VeilSide mirror flag. Candidate bindings do not guarantee detected outlets.

Stock S17–S19 partial: integration test runs production exhaustOutlets against all 13 aligned source GLBs and logs STOCK_OUTLETS counts/positions/directions/diameters. This is source geometry validation, not optimized runtime or visual validation. Abarth remains fallback; stock UV unchanged.

Stock S20–S22 partial: source audit found FC3S/R34/STI/BRZ four candidates each; restrict to measured lateral regions (2/1/1/2 respectively), normalized by model length. M3 four outlets confirmed in source test. Assert counts for 11 models; AE86 and Abarth unresolved. No UV or audio changes.

S23–S25 partial: stock count assertions 11/11 passed. Custom source GLB integration audit added; reports raw extraction before runtime VeilSide mirror. AE86/Abarth stock unresolved; no new coordinates invented.

S26–S28 partial: six custom counts locked; GT3 RS trial terminal-gap splitting, custom rear-low and terminal vertex inventory added for unnamed RX7 geometry. No new guessed anchors; mirror retained. CI pending.

S29–S31 partial: GT3 RS two tips confirmed by source audit. VeilSide Object_108/material positive-X candidate from terminal audit; exact binding trial, mirror legacy fallback only. Source test asserts one positive-X outlet. Visual right-side confirmation still required.

S32–S34 partial: VeilSide source outlet +0.5451 X, 0.3215 ground-relative Y, 2.2202 Z, diameter 0.1137 m confirmed. Abarth base-material trial restricted to lateral regions; targeted terminal slice inventory for unresolved AE86/Abarth. Visual acceptance pending.

S35–S37 partial: trial AE86 Object_43 and Abarth coloured material terminal windows based on logged vertex patches. Shared material patches may be bumper geometry; visual validation mandatory. No claim of final calibration.

S38–S40 partial: observed AE86 one and Abarth two terminal candidates in Alpha test logs; stale predicate assertion caused failure. Update unit and stock count assertions; visual gate remains mandatory for shared-material candidates.

S41–S43 partial: catalog-driven stock optics audit includes FD and front neutral-color candidate sampling; report contains per-side front/rear clusters. Material and color heuristics can miss clear lenses or packed textures; no runtime calibration changes yet.

S44–S46 partial: source UV candidates used for trial front anchors S13/Evo6/S15/R34/STI/M3, holder offset applied as for rear UV. Popup handling retained; no rear changes because dominant sample cells are not necessarily lamp centers. Diagnostics distinguish stock UV and fallback. Visual validation pending.

S47–S49 partial: fixed front trials Z432 (mean adjacent cells), Abarth (upper candidate), BRZ (more forward candidate); FD rear trial uses rear-facing red cluster rather than strongest lateral cluster. FD/NSX animated geometry retained; stock AE86/FC3S lack popup binding and need separate source assembly audit. Visual acceptance pending.

S50–S52 partial: stock calibration report includes popup assembly inventory for AE86/FC3S/NSX/FD. Local TRS and aligned origins are source data, not verified hinge axes. No animation changes until evidence is reviewed.

S53–S55 partial: connected-component audit welds coincident source positions at 10 micrometer aligned quantization, unions triangle connectivity and reports front component bounds. Shared material meshes may contain fixed and moving parts; no runtime changes until component review.

S56–S58 partial: mirrored component matching reports left/right bounds and maximum mirror error, plus a trial rear-edge point (not a verified hinge). AE86 Object_60/61/63 and FC3S frontkit 097/098/100 are candidate assemblies; paint panels and motion clearance remain unresolved.

S59–S61 partial: PopupGeometry utility partitions complete triangles in a supplied reference frame, rejects crossing triangles and unsupported multi-material/skinned/morph geometry. Synthetic tests only; no runtime binding. Candidate boxes do not prove moving panel membership.

S62–S64 partial: StockPopupAudit.test.ts reconstructs indexed source primitives with position/normal/UV, aligns catalog length, tests candidate side regions and reports accepted/rejected partitions. This is not optimized runtime validation; no hinge activation.

S65–S67 partial: AE86 source partitions conserve 2082 moving triangles per side across four candidate meshes. FC3S region trials rejected; connected mode selects only whole welded components fully contained in the candidate region. Synthetic regression added; source results pending. No runtime hinge.

S68–S70 partial: FC3S source connected partition accepts light, glass and detail candidates (931 triangles per side), rejects orange glass. Trial pivots AE86 (+/-0.495,0.64,-1.77), FC3S (+/-0.55,0.63,-1.70) in aligned ground-relative meters; sweep bounds at +/-15/30/45 degrees are diagnostic only, not clearance validation.

S71–S73 partial: experimental ?popupTrial=30 (degrees clamped +/-45) previews candidate sections only, before CG translation. All required mesh partitions must succeed before replacement. Source pose remains default. This is a static diagnostic, not a complete popup animation; optimized asset compatibility and visual clearance unverified.

Stock AE86 trial: source pose treated as open; -45 degrees closed, 700ms interpolation via L. Two pivots built before CG shift; sequential partition permits empty fixed remainder. Painted lid/clearance and runtime acceptance pending. Savanna unchanged.

AE86 geometry and beam zones visually accepted by user. Dedicated moving reflector/lens material binding added; front emission acceptance pending.

## Approved stock AE86 optics baseline
User confirmed all works after bafa4d7: geometry and lids, +45-degree opening, L animation, road beam zones, visible front emission. Preserve these settings; no further changes without regression evidence or explicit request. Savanna retains its earlier visual acceptance.

S89–S91 trial: NSX moving reflector emission explicit, rear sprite normalized Y .193→.183; FD opening 60→45 degrees. User accepted NSX geometry; new settings pending visual review.

S92–S94: NSX projector inverse-luminance emissive mask trial; FD opening 30 degrees. Visual acceptance pending.

FD rear glint trial: normalized anchor [.137,.188,.4742], size .22×.12 m, moves from bumper toward circular lamps; screenshot-based estimate pending visual verification.

## Fleet white front glints (trial)
All 21 player cars receive two white additive radial sprites at existing front anchors, offset forward .045 m, size .18×.13 m, opacity .65. Visibility follows headlight enable and popup readiness. Existing anchor accuracy and depth occlusion require per-car visual validation; NPC optics unchanged.

FC3S correction: default static +30-degree popup preview, isolated moving reflector/lens materials and explicit main lamp anchors. Dynamic closure is not implemented in this package; visual validation pending.

Fleet glint correction: independent front-emissive mesh bounds per side, no beam-anchor fallback. Packed/unidentified optics intentionally omit new glints until calibrated; all 21 require visual verification.

FC3S dynamic hinge trial and shared front beam/glint origin. Unidentified front optics retain fallback beam only; no fabricated glint. Painted FC3S lids and per-car positions still require visual verification.

## FLEET-FRONT-01 — shared optical origin
Priority: explicit body-local override, existing AE86/FC3S popup anchor, audited stock UV candidate, then side-specific emissive bounds. All qualified origins drive both sprite and beam exactly; generic fallback remains beam-only. UV and FC3S coordinates are trials, not visual acceptance. Diagnostics report actual beam coordinates, glint presence and source; front size overrides are honored. Popup open-pose binding and readiness gating unchanged. Preserve approved AE86 geometry and calibrated road-beam zone; verify visual parity. Packed custom optics still require source-specific calibration. CI and all 21 visual checks pending.

## FLEET-FRONT-02 — packed candidate trial and regression coverage
RWB wing_LF/RF_ok + comet_lights and R34 Object_68 + EXT_Lights_Alfa.001 are existing audit bindings. Their front-side geometry can supply the shared origin when emissive geometry is absent; packed textures are not made emissive. These are geometry trials, not verified UV projector centers. FC3S explicit glint anchor requires a bound popup. Synthetic VehicleLights tests cover shared positions, calibrated size, packed rejection, L and popup readiness; actual model placement and CI pending. No new guessed coordinates for unresolved cars.

## FLEET-FRONT-03 — unresolved front geometry audit
Custom audit now reports front terminal vertex cells (10 cm XYZ grid, lateral and height filters) for named and unnamed primitives. These are source-pose geometry candidates, not UV emitter identification or visual calibration. S15 Object_64 tail spans a broad front region; no guessed center assigned. FC3S explicit popup beam coordinates now require successful hinge binding, matching glint qualification. Regression test covers missing hinges. Previous package CI and Alpha passed; new package pending.

## FLEET-FRONT-04 — custom S15 restricted front trial
CI source audit found symmetric Object_64/tail cells at x .603–.698 m (absolute), y .453–.500 m, z -1.896–-1.840 m. Restrict candidate vertices to rounded enclosing bounds in aligned holder coordinates. Use shared beam/glint origin only when matching geometry exists; retain fallback otherwise. No whole-atlas emission. This is a geometric trial, not confirmation of the working projector UV. Synthetic test rejects unrelated vertices; actual model visual acceptance pending.

## FLEET-FRONT-05 — source fleet coverage
The source GLB test reconstructs hierarchy and indexed geometry, aligns each catalog model, prepares AE86/FC3S partitions and binds production VehicleLights. Reports per-car beam/glint counts and positions, asserts matching white glints. This is a geometry-only audit: texture maps, runtime loader naming, optimized assets and full rig CG/wheel processing are not reproduced. Missing glints are reported for follow-up, not treated as visual acceptance. CI pending.

## FLEET-FRONT-06 — build repair
FRONT-04 runtime tests passed; TypeScript build rejected replacement of inferred BoxGeometry in the S15 test. Explicit BufferGeometry mesh type resolves the mismatch without changing production optics. New CI pending.

## FLEET-FRONT-07 — source audit coordinate parity
FRONT-05 reported 20/21 paired glints and successful AE86/FC3S partition preparation. S15 lacked glints in that reconstruction. The test placed normalization translation on the holder, whereas production uses an inner pivot and reserves holder translation for CG. Replace test alignment with production alignParkedVehicle and importedYawCorrection. No runtime calibration changes; rerun required to distinguish audit artifact from real missing coverage.

## FLEET-FRONT-08 — lock source coverage baseline
FRONT-07 CI (51950961463) confirmed all 21 source models have two white glints with coincident beam origins. S15 now reports x approximately ±.6504, y .4766, z -1.911 m in aligned ground-relative source coordinates. Both stock partition preparations succeeded. Promote coverage, bilateral placement, unique pairing, forward/down aim and preparation success to regression assertions. No runtime optics changes. This does not certify texture emission, projector placement or in-game appearance. New CI pending.

## FLEET-FRONT-09 — front switching lifecycle
Source fleet test now exercises VehicleLights.toggle/update for all 21 cars with a mocked clock. Seven expected popup cars must remain dark until fully open, including reversal halfway through closing; fixed lights must switch immediately. Both glints and beams are checked at each stage. This tests the lighting controller, not browser keyboard dispatch or texture emission. CI pending.

## FLEET-FRONT-10 — keyboard guard
Extract the existing L key predicate without changing browser behavior. Test single press, repeat, modifiers, other keys and editable target filtering using a stub. Actual browser dispatch and textured emission remain unverified. CI pending.

## FLEET-FRONT-11 — FD audit hierarchy repair
FRONT-09 failed stock-fd readiness. Source audit confirms five named parent assemblies per side, each with a single mesh leaf. The test created an extra group for every leaf, causing ten candidates per side and rejection by the production binder. Reconstruct FD single-primitive leaves as direct Mesh objects, preserving local transforms. Keep strict lifecycle assertions and existing opening angle. CI pending; browser behavior not yet verified.

## FLEET-FRONT-12 — emission lifecycle audit
FRONT-11 CI and Alpha succeeded. Source fleet audit now records active warm-white/white emissive material counts and checks their on/off state throughout the existing toggle and popup reversal cycle. Zero emitters are reported rather than silently promoting packed atlases to emission. Source reconstruction lacks actual texture maps, so this is a material-state test, not a visual emission certification. New CI pending.

## FLEET-FRONT-13 — material metadata fidelity
FRONT-12 CI passed: 10/21 models reported active white emitters. Zero-count models: custom S15, 911, R34; stock Z432, S13, S15, R34, STI, M3, Abarth, BRZ. Previous reconstruction omitted texture presence, alpha mode and emissive factors, which can suppress native-map classification. Preserve these source metadata using empty Three textures as presence markers, not decoded pixels. Re-run lifecycle audit before deciding on runtime changes. No visual acceptance or atlas-wide emission implied.

## FLEET-FRONT-14 — distinguish source emission from controlled emission
FRONT-13 failed on custom AE86 after source emissive factors were restored. Snapshot material identities before binding and classify only newly created white emitter materials for lifecycle assertions. This excludes unchanged source emission without disabling the checks for controller-created emitters. Source emission itself remains a separate visual audit concern. CI pending.

## FLEET-FRONT-15 — candidate localization
FRONT-14 CI/Alpha passed. Controlled emission detected on 12/21 models. Remaining: custom S15, 911, R34; stock Z432, S13, S15, R34, M3, Abarth. For these models report mesh/material names, map presence and vertex counts within 18 cm of each beam origin. This is a geometric shortlist, not proof of optical surface identity; no atlas emission enabled. CI pending.

## FLEET-FRONT-16 — candidate extent qualification
FRONT-15 CI passed. Stock S15 Object_152/160 and M3 Object_184/190 have side-specific front candidates. Custom R34 Object_60/70/74/76 chrome meshes have native emissive maps; their actual emitting texels remain unverified. RWB comet_lights is packed. Extend candidate report with total vertex count, full body-local XYZ bounds and UV bounds. Proximity alone does not qualify whole-mesh emission. No runtime change; CI pending.

## FLEET-FRONT-17 — localized UV qualification
FRONT-16 CI/Alpha passed. S15 Object_152/160 each spans approximately 0.48 m laterally and UV U 0.008–0.979; M3 Object_184/190 spans approximately 0.37 m and nearly full UV square. Separate front meshes do not establish that all texels are emitters. Report UV bounds within 10 cm of each optical origin, alongside full bounds. This is diagnostic only; no visual acceptance or runtime emission change.
