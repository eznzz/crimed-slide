# World Audio V1
Recorded ambience and skid loops; traffic pass-by one-shots triggered on approach, maximum four voices. Shared dry/tunnel mixer. Engines and generated road noise disabled. Original pass-by pitch retained pending listening; continuous spatial tracking, loop boundaries and calibration pending. No approved reference vehicle yet.

Initial World Audio mix (linear gains): master .75, environment .20, tires .35 (slip-modulated), traffic .30 per pass-by (recorded envelope), tunnel wet send .30 and dry .75 at full blend; road, engine, collisions and exhaust disabled. Environment loop enabled with .3 s gain time constant; no seam crossfade yet. Listening and level calibration pending.

Traffic V2 supersedes one-shots: strongest-window provisional 650 ms loop with 60 ms seam crossfade, mono downmix, nearest four NPCs within 45 m, continuous gain/pan and release. Source not auditioned; no extra Doppler. Slot IDs persist across frames but may be recycled.

Traffic V3 supersedes V2 loop: original recording plays once per encounter, rate .15–4 follows estimated closest approach and exit; RMS peak is provisional. No independent Doppler or pitch-preserving stretch. Listening pending.

Traffic V4 supersedes V3: procedural triangle/sine motor and filtered broadband noise, four pooled sources, approximate relative radial Doppler, 45 m range, existing mixer/tunnel. Reference WAVs are listening targets, not runtime samples; coefficients provisional, not verified against reference waveforms.

V5: model-linked HRTF emitters in listener-relative coordinates, speed-driven source tone, two provisional vehicle classes, no artificial Doppler. Ambient gain .45 independent of driving-active gate; master mute still applies. Listening pending.

Road & Tire V1: four wheel voices with stereo left/right pan (not full 3D), rolling noise and slip resonant noise/tone. No recorded skid playback. Surface roughness and wetness influence synthesis. Gains provisional; no audition yet.

Road & Tire V2: centered road noise at .07, no wheel-load modulation of rolling bed; skid noise shaped by approximate six-band energy analysis of original recording, no pure tone or sample playback. Calibration fallback uses provisional EQ. Listening pending.

V3 road: mono source duplicated to both channels, speed from hypot(vx,vz). Traffic gain .36. Skid: original WAV downmixed, energetic windows up to 180 ms, 50% overlap triangular crossfades, four wheel voices, slip-controlled gain. No full sprite repeats or pitch stretching. Window selection automatic, audition pending.

Tire Contact V1: randomized grain duration and non-repeating adjacent window selection; wheelspin speed proxy enables audio near standstill. Approved gains unchanged.

Tire V5: randomized source spans 45–100% of up to 480 ms, recent-window exclusion, playback rate driven by approximate longitudinal/lateral slip speed, 0.78–1.40 before jitter. Gain staging unchanged.

Collision V1: boom + metalgong one-shot; tomb randomized overlapping grains during contact. Road tangent speed and side; NPC approximate scrape; arena impacts only. Collision gain .32 provisional.

Collision V2: triangle body resonance, filtered noise transient, damped gong and bass; continuous bandpass friction noise mixed with tomb. Existing collision gain retained. Road contact FX uses approximate boundary position.

Collision V3: reduced scrape, impact ducking, boosted low/body and gong onset compensation. Road FX origin uses oriented vehicle collision footprint; height remains approximate. Line streaks replace square points.

Collision V4: one composite PCM buffer per impact, speed-dependent modal decay and noise with onset-aligned gong; scrape gains .07/.05, 550ms ducking. Candidate only.

Collision FX V5 uses public/textures/collision-atlas.png, 4x4 UV tiles; audio unchanged.

V6.0: recorded-only collision playback, optional impact_light_1..4.wav / impact_medium_1..4.wav / impact_heavy_1..4.wav under public/audio/collisions. Gong fallback until recordings supplied; tomb remains quiet granular playback. No per-impact PCM creation.

Collision simplified: fixed-rate gong and quiet tomb loop with contact fade. Exhaust Flame V1 silent until source recording supplied.

Exhaust uses single-shot.mp3 predecoded on unlock, triggered by ExhaustFlame.onFire; world bus gain .35, max six voices. No synthesis.

Exhaust V1.2 supersedes previous MP3: single-shot_low.wav, unity playback rate, same fire callback, first frame preserved, non-overlapping flame events. Existing gain and voice cap retained.

Collision V7 supersedes simplified gong: six banks, thresholds 3/8 m/s, no immediate repeat per bank, gain .32, scrape .0224, no synthesis or LFE. NPC/arena direction unavailable, frontal fallback. Original assets retained.

Latest audition balance: collision .20 (scrape .014), exhaust bus .55; supersedes prior gain values.

Approved exhaust reference is single_shot_low.mp3, replacing all earlier exhaust recordings. Gain .55, unity rate and flame callback unchanged.

Exhaust visual refinement: smoke only on fire events, pooled sprites, 320ms lifetime, peak opacity coefficient .13; flame first eighth attack and last quarter release. No audio changes.

Audio performance V1: mission-local AudioCache deduplicates fetch/decode, max four concurrent jobs, 15s fetch timeout, failed entries evicted. Mission waits for audio preparation; audio=off skips preload. NPC spatial updates 30Hz, wheel/impact timing unchanged.

Latest audition: collision .10, scrape .007, exhaust .85. Perceived loudness not yet measured.

Audio Performance V2: exact-target automation deduplication (no quantization), reusable 4096-sample meter arrays, allocation-free grain index selection, Audio cache ready console statistics (recorded decoded PCM only). Gains unchanged.

Audio Performance V3: bounded nearest-four NPC selection preserves 60m HRTF range, 30Hz updates and voice limit; reusable exhaust gain pool and shared impact gain preserve original gain values. Buffer sources remain single-use per Web Audio API.

Audio Performance V4: AudioAssetVersions.json maps runtime recordings to Git blob SHA; update this manifest whenever recordings change. PersistentAudioCache uses revisioned same-origin requests, Cache Storage fallback and per-path old revision cleanup. PCM remains mission-local. Browser storage eviction is possible.

Audio Performance V5: trafficUpdateInterval selects nominal control cadence by squared distance; new voices and nearer-tier promotions update immediately. Actual cadence is bounded by the outer 30Hz scan and frame timing. No DSP voice reduction or HRTF downgrade.

Audio Performance V6: append audioPerf=1 to mission URL; inspect console 'Audio performance' JSON every ~2s. Timing measures synchronous JS control work, not audio rendering thread. Cache bytes exclude generated noise/IR and graph overhead; wheel mono bytes reported separately. NPC counts represent assigned voices, not audibility. No mix changes.
