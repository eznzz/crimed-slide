# Audio Engine v6
Default replacement: continuous six-cylinder firing phase RPM/20, independent body/exhaust/intake filters, randomized overlapping short PCM texture grains from Supra bank. No repeating WAV sources in engine path. Existing event audio and exhaust callback retained. Original engine bank module remains unused for rollback/reference. Independent implementation inspired by the supplied architecture audit, not original code. Provisional mix and anchors; listening and performance validation pending.

V6.1: Honda K20A default, four-cylinder firing RPM/30, seven provisional PCM regions from four original WAVs. Increased recorded texture contribution and retained more low-frequency content. Anchor RPM estimates from periodicity and assumed harmonic order, not measured engine telemetry. Vehicle physics and limiter unchanged.

V6.2: PCM-only when recordings are loaded, synthetic fallback only; bounded correlation search aligns grain starts with active grain, unchanged 45–80 ms duration and 18–30 ms interval, unchanged playback rate. DC removal instead of source high-pass, attenuation-only normalization, wide output bandwidth, no tanh, near-peak compression. Suspension spring +10% (35200 N/m), damping +5% (3570 N s/m). Listening and driving validation pending.

V6.3: Nissan RB26DETT default PCM profile, provisional regions from original 15/03/10 WAVs, six-cylinder fallback and correlation search period. High Fidelity DSP unchanged. Torque curve increased approximately 8% in mid/high RPM, peak 367 Nm vs 340 Nm. Suspension unchanged. RPM regions require listening calibration.

## V7 independent harmonic synthesis
Reference: https://github.com/imperatoranton/severny-les/blob/main/minus-34.html#L59327-L59687 . Reimplements the harmonic-table interpolation and resonant exhaust approach independently; coefficients are provisional, not copied. No PCM grains in active engine. Stereo delay, smoothed RPM/load, separate exhaust resonators. Gear shift sound removed. Gearbox uses shaft RPM, shift torque cut, rev matching and cooldown. Full reference mixer/EQ and effects parity not yet implemented.
