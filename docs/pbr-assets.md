# Photographic PBR asset intake
Use licensed CC0 photographic assets from Poly Haven or ambientCG; retain source URL and license per asset.
Place asphalt basecolor.jpg, normal.jpg, roughness.jpg under public/textures/asphalt; concrete and metal in corresponding directories. Night panorama under public/textures/sky/night.hdr. Proposed names only; files not yet imported.
Base color sRGB, normal and roughness linear, physical repeat scale calibrated from source. Keep unique track art separate from repeating detail. HDRI must match night lighting and be processed once through PMREM. Do not fetch unversioned external textures at runtime.
Contact shadows: shared 128px alpha texture and one instanced draw; approximate ambient occlusion, not directional shadows. Compare ?contactShadows=0 against default.
