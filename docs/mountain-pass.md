# Mountain Pass prototype
Opt in with ?map=mountain. Independent analytic centerline, height and bank, nine 96m streamed chunks, procedural terrain, instanced trees, asphalt texture, edge lines and provisional rails. Shared surface for rendering and slope gravity; planar chassis approximation, no full vertical wheel dynamics. Arena unchanged. Dry appearance with existing drift grip calibration. No floating origin yet. Reference: https://github.com/imperatoranton/severny-les/blob/main/minus-34.html#L51894-L52088

## Stability patch
Skip chunk bookkeeping until station changes; reject non-finite station; compute bounds during chunk creation; use sky-only PMREM in mountain mode rather than arena reflection capture. Freeze root cause not yet reproduced.

## Freeze diagnostics
?map=mountain&audio=off prevents AudioContext startup. Frame exceptions display the last phase, GPU context loss displays an explicit error. These diagnostics cannot catch a blocked browser process. Station guard prevents unsafe integer iteration at extreme coordinates.
