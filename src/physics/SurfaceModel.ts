export interface SurfaceSample {
  friction: number;
  wetness: number;
  roughness: number;
  waterDepth: number; // metres
}
export function sampleAsphalt(wetness: number): SurfaceSample {
  const w = Math.max(0, Math.min(1, wetness));
  return { friction: 0.95 - 0.30 * w, wetness: w, roughness: 0.85 - 0.45 * w, waterDepth: 0 };
}
