# V12 — Physical acoustic rendering
Status: implementation started; targets are provisional, not measured results.
Baseline: baseline/audio-v11-1; V11 improved timbre, V11.1 introduced flatness, artifacts, excessive level and inaudible pops according to playtest.

## Architecture
Preserve SR20DET gas exchange, ignition and vehicle physics. Preserve approved tunnel impulse, RT60 4.2 s, wet 2.6, LP 6800 Hz and dry blend. No recorded engine loops.
One pressure model drives eight logical sources: combustion, block, manifold, tailpipe, valve train, intake/turbo, backfire, body radiation. Sources are correlated by physical events, not eight arbitrary oscillators. Each has a causal transfer function, bounded event variation, material damping and radiation geometry. Use linear Float32 stems, no per-stem clipping; nonlinear pressure radiation only where justified.
Spectral calibration bands: 25–60, 60–160, 160–400, 400–1200, 1200–3500, 3500–10000 Hz. Do not force equal energy; compare by RPM/load with reference recordings. Avoid continuous hiss and independent tonal whine.
Backfire: independent bus, pressure transient, broadband body, decaying turbulent tail and spatial reflections; preserve audible 150–1500 Hz content on small speakers, avoid pure subbass and clicks. Trigger logic initially unchanged.
Spatial: source positions in vehicle coordinates transformed to world coordinates, listener camera orientation, distance/directivity, stereo equal-power or HRTF mode, physically motivated early reflections. No arbitrary duplicated delay widening; keep bass coherent, verify mono downmix. Tunnel remains separate.
Gain staging: target normal peaks -12 to -6 dBFS, final ceiling -1 dBFS, zero clipped samples; gentle 1.5–2:1 compression only when needed. Measure final mix, not just WASM. 48 kHz reference; support actual AudioContext rate.
## Packages
- V12.0: first linear gain-stage and transient repair, then eight-source ABI and pressure transfer functions.
- V12.1: camera-relative source positions and stereo propagation; preserve tunnel.
- V12.2: automated reference calibration, performance and listening tests; generalize engine profiles.
## Acceptance
Render idle 813/850, 1500, 3000, 4500, 6000, 7500 RPM at multiple loads, sweeps, lift-off, limiter and tunnel. Export individual stems and final stereo mix. Measure RMS, peak/true peak, crest factor, band energy, harmonic orders, autocorrelation, envelope variability, compression reduction, stereo correlation, mono fold-down, backfire audibility and render deadline. Compare with archive audio-import/good Car Sounds.zip (I4 bank_086/sound_002.wav idle). Match operating condition and level before comparison; reference is not playback material. Record results before claiming realism. Listening acceptance by user; no claim of measured fidelity before tests.

## Implementation increment V12.0
Seven continuous linear WASM sources plus independent WebAudio backfire bus. New eight-plane ABI (mix + seven sources); legacy four-plane ABI retained. Initial source-specific bandwidth and static stereo placement; camera-relative propagation and calibration remain pending. Coefficients are experimental.

## V12.1 initial spatial implementation
Camera-relative equal-power panning, bounded distance attenuation, source directionality and distance-dependent lowpass. Approximate front-engine source layout scaled by vehicle length; not measured mesh coordinates. Backfire follows tailpipe position at emission. Existing tunnel unchanged. No HRTF, explicit interaural delays or new early reflections yet.

## V12.1 ground reflection and stereo metering
One weak image-source ground path per continuous source, delay from excess geometric path / 343 m/s, band-limited 240–2400 Hz, suppressed inside tunnel. Local road height approximated from car root unless supplied. Stereo analyser reports L/R RMS, correlation and mono RMS. No claim of measured phase compatibility yet.

## V12.2 diagnostic package
CI renders eight float WAV planes at eight operating points, measures band energy, RMS, peak, crest factor, DC, over-full-scale samples and idle-period correlation; logs source-sum error and average WASM block time. Reference I4 idle read from archive when present. Raw WASM only; browser final mix, backfire, sweeps and spatial acceptance remain pending.

## V13.0 primary excitation prototype
Preserve baseline/v12-coast-approved and tunnel. New per-cylinder exhaust-event bipolar pressure excitation, separate structural transient and event-gated turbulence; damped modes 105/330/760/1450 Hz. Reduce legacy narrowband pressure in active regimes only; smoothly return to legacy coast above 1800 RPM with closed throttle. Coefficients and modal frequencies are experimental, not measured SR20 transfer functions. Existing diagnostic workflow must measure before acceptance. Backfire redesign remains separate.

## V13.2 independent backfire prototype and diagnostic coverage
Backfire now uses bipolar pressure pulse, three damped pipe modes (65–85,145–180,290–360 Hz), event-gated low-band turbulence, 1050 Hz output lowpass and .48–.70 s buffer. No recorded playback. Added coast and reference acceleration operating points to diagnostics. V13.1 numerical calibration pending completed V13 render metrics; no claim of matched timbre. Tunnel unchanged.

## V13.2.1 gain staging correction
Playtest reports excessive level and distortion. V13 raw peak at 813/3000/7500 RPM .116/.539/.769 vs V12 .018/.148/.581. Active motor bus gain reduced from .85–1.50 to .28–.38 before dry/wet split, closed-throttle coast above 1800 RPM retains previous gain. Tunnel transfer, master and backfire unchanged. This is provisional headroom correction, not proof of clipping or natural timbre; final stereo peak and compressor reduction must be measured.

## V14 coast-derived acoustic baseline
User requests all engine timbre and levels derived from approved coast. Restore renderer from 9f7b2f19 (remove V13 independent excitation); retain its gas pressure, travelling-wave and radiation paths in every regime. Add small pressure-derived nonlinear texture only under drive, reduce secondary mechanical/intake layers, and use shared stem peak-envelope gain with 3 ms attack/250 ms release, blended out in coast. Active browser gain .85–.95, coast original. Backfire peak .30 instead of .82, natural distance attenuation, interval .22–.50 s. These are provisional settings; envelope is not a hard peak limiter. Coast steady-state equivalence and final mix require verification. Tunnel unchanged.

## V14.1 distinct loaded timbre
Keep V14 coast branch and gain unchanged. Under load excite broad damped modes 115/390/1050 Hz from actual travelling pressure and band differences; reduce dominant fundamental paths, add load-dependent growl and RPM-dependent metallic radiation. No separate periodic excitation. Active gain .85–1.07 and shared envelope target .12–.26; provisional, not hard ceiling. Coast additions fade to zero with existing 85 ms time constant. Backfire and tunnel unchanged. Verify spectrum, output levels and coast equivalence.

## Permanent baseline: silent collisions
Collision/impact audio is intentionally absent. Never restore it when restoring an older sound system. Keep DrivingAudio.impact as a no-op; CI regression test enforces this. Historical commits themselves remain immutable.
## V15 recorded sprite pilot
Use existing provisional shonen-bank recorded segments, full multi-cycle loops with 18 ms seam overlap, RPM crossfade and bounded playback rate. No single-cycle extraction. Active engine uses recorded bank; approved coast retains WASM source buses. Recorded composite routed from tailpipe position through existing distance, air filter, motor dry/wet tunnel path; no fake independent stems. Existing backfire unchanged. Bank anchors provisional, not verified SR20 recordings. No automatic active synth fallback. Pilot only; more RPM/load anchors and ground reflection for sprite needed.

## V15.1 cleanup
Backup baseline/pre-v15-1-cleanup. Runtime road/tyre/wind noise nodes and unreachable legacy branches removed; coast WASM and tunnel final routing retained. EngineBank reduced to sprite helpers. Source WAVs and old Supra bank moved out of public into audio-import; original blobs preserved. Historical docs archived in docs/archive/audio. Existing spectral diagnostics retained because they measure approved coast; old unused diagnostic scripts and MotorTexture retained pending complete dependency verification. Collision no-op remains permanent.
