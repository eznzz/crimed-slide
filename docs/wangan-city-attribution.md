# Wangan city asset
Super Low-poly Background Buildings by Jungle Jim (https://sketchfab.com/jungle_jim), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
Source: https://sketchfab.com/3d-models/super-low-poly-background-buildings-6525f2a9d4a84ab6817e78e50b7b21e5
Runtime modifications: separate groups, omit Building 8, scale and reposition instances, adapt materials for night lighting.

## V16.8 experimental city proxy
`cityProxy=1` replaces each loaded template with a bounds-sized 12-triangle box and a shared procedural night-window atlas. Placement, dimensions, roof beacon/halo and neon algorithms are unchanged. Original mode remains default. The atlas is not a bake of original textures; silhouette details and facade patterns differ. Original GLB is still loaded. `cityStats` reports resident batches, instances and submitted-capacity triangles (before culling), including roof effects. Compare identical route/settings with and without the flag before acceptance.

The proxy now derives up to three stacked rectangular bands from transformed source vertices (12–36 triangles), merging them into one geometry per template. Sparse bands use the original footprint; outer-bound mismatch falls back to one box. This is an approximate silhouette, not a mesh simplifier or exact bake. Roof effects remain unchanged pending visual validation.

V16.8.1 visual correction: user reported overly bright proxy buildings. Dark neutral atlas and non-emissive standard material restore light-dependent shading; occasional window highlights remain a visual target, not a verified result. Roof lights and signs unchanged.

V16.8.2: procedural window contrast restored; a matching linear roughness atlas separates matte walls from smoother glass within the same material and geometry. No environment capture or emissive windows. Actual highlights depend on scene lighting; visual acceptance pending.

V16.9: V16.8.2 facade appearance approved by user; proxy is default, cityProxy=0 retains original mode and legacy signs. Proxy signs use one shared atlas and per-instance UV offsets, six format options and nine approved short labels plus three legacy phrases. Existing placement probability retained. Standalone asset and roof lights remain pending; original GLB still loaded. Visual and performance tests pending.

V16.9.1: proxy short signs scale 4x and long signs 1.2x in both dimensions after roof fit. Original mode unchanged. Roof overhang is intentionally permitted; visual acceptance pending. Previously sub-2m signs can now pass the existing visibility threshold.

V16.10: build generates city-proxy.json using the same Three.js hierarchy/bounds/envelope extraction as runtime, with material texture references removed for Node parsing. Proxy fetches manifest first; cityAsset=0 forces GLB path, cityProxy=0 retains original city. Manifest validation expects eight templates; build and browser parity pending. cityLights=1 optionally uses 6x4 beacon/halo spheres instead of 8x6, preserving radii, materials and placement; default unchanged.

User-approved sole Wangan city baseline: Super Low Poly City V2. Original display mode and source GLB are scheduled for removal once the exact generated manifest is checked in; retain Jungle Jim attribution and CC BY 4.0 notice. No change to approved facade or sign appearance.

V16.10.1: exact manifest from CI 51406085090 is now the sole runtime city asset. Original GLB and generator removed from active tree; attribution retained. Legacy city URL flags no longer select alternate buildings.
