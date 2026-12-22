# Wangan V11 — optimization and speed effects roadmap

## Baseline and evidence
User benchmark: ten windows, seven without frames over 50 ms; stable windows approximately 60 FPS, 1% low 56.4–56.7, P95 17.3–17.6 ms, physics 120 Hz, scale 1, traffic enabled. CPU mean 6.6–9.7 ms, GPU mean 6.1–7.3 ms, 448–513 draw calls, 510–562k triangles. Outliers 1984.4, 166.3 and 20700.5 ms; causes unconfirmed. Do not treat tab suspension as a confirmed cause. Preserve stable fog, pavement and camera baseline.

## V11.1.1 — contact shadows
Initialize unused instanced shadow transforms to zero scale; retain body and wheel shadows. Confirm spawn artifact disappears with contactShadows=0 before attributing it conclusively. Validate all maps.

## V11.1.2 — profiling and optimization
Use FPS acceptance tolerance 59.5 for nominal 60 Hz, retain raw metrics. Separate startup from steady state; reset windows on visibility changes, record long tasks and asset/template loading, shader compilation/upload where measurable. Keep visible long stalls in metrics. Inspect draw calls, static batching, material variants, NPC pool and texture/geometry lifetime; optimize only measured bottlenecks. Compare identical 120-second runs, same hardware, resolution, car, route and traffic. Record CPU/GPU, P95/P99, 1% low, slow frames and memory proxies. Targets: FPS >=59.5, 1% low >=50, P95 <=18 ms, P99 <=22 ms, zero frames >50 ms in steady state.

## V11.2 — restore speed perception in independent stages
1. Retain V11.1 FOV 60–72 degrees, smooth transition 90–300 km/h. Validate PR21 steering first.
2. Experimental chase camera pullback: preserve existing low-speed pose, gradually add up to 0.6 m between 90 and 300 km/h, smooth independently of frame rate, retain ground/obstacle constraints and interpolated vehicle attachment. Adjust existing 4.8 m radial cap only as needed for this experiment. No artificial shake or positional lag. Gate with cameraPullback=1, off by default. Values provisional.
3. Experimental peripheral blur: half-resolution buffer per axis, five texture samples as starting point, smooth speed envelope 90–300 km/h, preserve central road and vehicle sharpness (mask or separate composition as needed), avoid HUD blur, no radial streaks or full-screen CSS filter. Gate with speedBlur=1, off by default. Target incremental GPU <=1 ms, measure rather than assume. Dispose render targets on resize/lifecycle; avoid per-frame allocations and shader recompilation.
4. Evaluate subtle peripheral vignette using existing speedFx=1 independently; no shake, abrupt fog or artificial streaks. Test combinations only after individual A/B passes.

## V11.3 — acceptance and rollback
Test steering and countersteer at 100/150/200/250/300 km/h before visual effects. Compare baseline, FOV, pullback, blur and combined configurations independently; include tunnel transitions and NPC spawning. Reject regressions in frame pacing or handling. Keep experimental flags off until accepted. PR21 currently changes handling; this document is a backlog, not evidence that the visual effects or profiler fixes are implemented. No measured blur cost or confirmed stall root cause yet.
