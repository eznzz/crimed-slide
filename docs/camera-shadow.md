# Camera and shadows
Five modes via C: bumper, chase far, chase near, action, hood. Independent Heat-inspired behavior: speed FOV, acceleration distance, lateral velocity offset, damped follow, impact kick, terrain floor and existing obstacle ray. Contact shadows use one instanced mesh, body and four wheel patches, slope-aligned on mountain. No shadow maps. Camera settings UI and visual verification pending.

V16.11: temporal hull ordering uses bounded insertion repair with stable native-sort fallback; scratch clearing limited to active rows. No changes to shadow resolution, projection or alpha. `shadowOptimize=0` restores previous path for controlled comparison. Full atlas upload remains unchanged; performance and visual acceptance pending.

V16.11.1 benchmark logs shadowOptimize and browser viewport/visibility events. Adjacent long frames are counted within 1s of latest event, not removed from raw statistics. Existing visibility reset unchanged. Event counts span emitted intervals, including discarded partial windows; correlation does not establish cause.

## V18.0
Shadow tile filtering separates gutter and interior writes with unchanged tent kernel and rounding. Empty frames skip atlas upload in optimized mode. Reference filter remains available with shadowOptimize=0. Byte parity tests cover all three tile sizes; performance not yet measured.

## V18.1
Contact cache hits refresh only contour vertices in optimized mode; misses and rollback refresh all samples. Hull comparator and cross predicate are shared functions with identical arithmetic. Temporal hull coordinate parity test added. Point-light projection and adaptive budget unchanged; runtime savings unmeasured.

## V18.2
Strict interior rejection using an inscribed quadrilateral and scale-aware roundoff margin reduces hull sort input. Degenerate cases retain full input. Reference mode remains shadowOptimize=0. Tests compare contour coordinates including large translations. Runtime and visual parity pending.
