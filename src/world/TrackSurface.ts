import {sampleAsphalt,type SurfaceSample} from '../physics/SurfaceModel';
export const TRACK_WIDTH=100,TRACK_LENGTH=160;
export function sampleTrack(x:number,z:number):SurfaceSample{
 if(Math.abs(x)>TRACK_WIDTH/2||Math.abs(z)>TRACK_LENGTH/2)return {friction:.55,wetness:0,roughness:1,waterDepth:0};
 return sampleAsphalt(0);
}
