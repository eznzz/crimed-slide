# Audio v8 experimental
Opt in with ?audioEngine=v8. Original v7.2 remains default. Independent synthesis of combustion, resonant exhaust, intake turbulence, mechanical noise and turbo spool; nine profiles preserve existing engine configuration. Additional tire slip, road texture, transmission tone, throttle-lift turbo burst and tunnel delay. No external audio copied. Parameters are provisional, not measured recordings. Listening and performance validation pending.

## v8.1
Combustion pressure envelope, alternating bank stereo for flat-six and V8, additional bass resonance, shift-triggered load reduction and transient, speed-dependent transmission tone and wind. Offline worklet regression renders every profile at 44.1/48 kHz and checks finite bounded non-silent distinct output. Not a subjective listening test. v7 remains default.

## v8.2
Per-cylinder fractional-model fixed sample runner delays (1–3 ms nominal), two collector resonances, independent mono exhaust/intake/mechanical worklet outputs plus legacy stereo mix for regression. Game mixes stems through camera-dependent lowpass and gain. Delay lengths and bank assignments are approximate, not measured manifolds. Smoothing coefficients precomputed per block. v7 unchanged.

## v8.3
Procedural stereo convolution impulse (850 ms, five early reflection taps plus decaying noise), four independent load/slip/speed tire channels, wet road spray, corrected hood (0) versus cockpit (4) filtering and preset-based stereo pan. This is approximate stereo perspective, not world-space HRTF. No measured tunnel IR. v7 remains default.
