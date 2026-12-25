# Fleet lighting
Material/node-specific emissive bindings for AE86, RX7, R34, GT3RS. LC500 retains projected lights pending identification of packed lamp materials. Exhaust origin uses rear-low named exhaust mesh bounds when available, otherwise original approximate position. Multiple outlets are not yet separated. Visual calibration pending; 240SX unchanged.

V1 custom calibration: independent rear anchors, surface-depth placement, local terminal exhaust vertex clustering; multiple flame planes share one event and atlas. Smoke and light remain on first outlet. Existing fallback remains when geometry cannot be identified. No per-model visual acceptance yet.

V2–V4 package: ?vehicleCal=1 reports selected lamp and outlet coordinates and sizes. Outlet clustering uses per-group terminal depth and material groups; diameter scales flame width, flash energy divided across outlets. Direction remains rear +Z, smoke remains primary. Actual model inspection and visual calibration pending.

V5: run node scripts/audit-custom-calibration.mjs after npm install. CI uploads custom-calibration.json with eight original GLB candidate inventories. Bounds are approximate aligned ground-relative coordinates, not final rig-local attachment points; names are candidates, not verified emitters. Use report and runtime vehicleCal diagnostics together before authoring overrides.

V6–V8 infrastructure: vehicleCal=1 adds cyan front, red rear, orange exhaust markers; magenta indicates fallback. VehicleCalibration.ts accepts verified body-local overrides, including outlet direction. Registry intentionally empty until actual audit and visual confirmation. Automatic direction remains +Z.
