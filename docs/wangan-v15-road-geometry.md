# V15 — Road Geometry Reconstruction
- V15.1: common continuous cross-section sampler using ExpresswayProfile.point(s,o), identical boundary samples and normals across 160 m chunks; adaptive subdivision by curvature and grade. Replace overlapping rotated boxes with swept rail and wall meshes.
- V15.2: regenerate barriers, posts, noise screens, shoulders and markings with real offsets, thickness, foundations, drainage and expansion joints. Clarify collision envelope with physical barrier face.
- V15.3: continuous tunnel shell, plinth, ceiling, portals, service recesses, cable trays and lighting; smooth transitions and clearance checks. Regenerate road markings and gantries using the same coordinate frame.
- V15.4: verify seams, normals, UV continuity, no coplanar faces, no gaps on slopes and curves; preserve cooperative streaming, shared materials, bounded draw calls and disposal.
- Acceptance: 120 s matched A/B, 60 FPS target, P95 <=18 ms, P99 <=22 ms, zero post-warmup frames >50 ms. Inspect chunk boundaries and tunnel portals at low and high speed.
- V14.2 follow-up: per-model exhaust outlet calibration, localized wet road reflection (planar or depth-aware SSR), independent city shading, shader prewarm. Cube probe is experimental and disabled by default.
