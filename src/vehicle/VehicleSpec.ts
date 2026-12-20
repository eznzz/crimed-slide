// SI units. Provisional tuning, not measured from the supplied mesh.
export const vehicleSpec = {
  mass: 1250, wheelbase: 2.475, frontTrack: 1.46, rearTrack: 1.46,
  wheelRadius: 0.31, cgHeight: 0.52, frontWeightFraction: 0.54,
} as const;
export type WheelId = 'FL' | 'FR' | 'RL' | 'RR';
export interface WheelMount {
  id: WheelId; x: number; y: number; z: number;
  steer: boolean; driven: boolean;
}
// Right-handed coordinates: +Y up, -Z forward, +X right. Origin at CG.
export function wheelMounts(): WheelMount[] {
  const s = vehicleSpec;
  const front = -s.wheelbase * (1-s.frontWeightFraction);
  const rear = s.wheelbase * s.frontWeightFraction;
  const y = s.wheelRadius-s.cgHeight;
  return [
    {id:'FL',x:-s.frontTrack/2,y,z:front,steer:true,driven:false},
    {id:'FR',x:s.frontTrack/2,y,z:front,steer:true,driven:false},
    {id:'RL',x:-s.rearTrack/2,y,z:rear,steer:false,driven:true},
    {id:'RR',x:s.rearTrack/2,y,z:rear,steer:false,driven:true},
  ];
}
