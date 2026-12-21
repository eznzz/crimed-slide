import {sampleAsphalt,type SurfaceSample} from '../physics/SurfaceModel';
export const TRACK_WIDTH=100,TRACK_LENGTH=160;
export function sampleTrack(x:number,z:number):SurfaceSample{
 if(Math.abs(x)>TRACK_WIDTH/2||Math.abs(z)>TRACK_LENGTH/2)return {friction:.55,wetness:0,roughness:1,waterDepth:0};
 return sampleAsphalt(0);
}

// Legacy wet handling, independent of dry visual surface.
export function sampleHandlingTrack(x:number,z:number):SurfaceSample{
 if(Math.abs(x)>TRACK_WIDTH/2||Math.abs(z)>TRACK_LENGTH/2)return {friction:.42,wetness:.55,roughness:1,waterDepth:0};
 const field=Math.sin(x*.31)*Math.cos(z*.23)+.35*Math.sin(x*.83+z*.49);
 const wetness=Math.max(.35,Math.min(1,.72+.25*field));
 const waterDepth=Math.max(0,field-.75)*.008;
 const s=sampleAsphalt(wetness);
 return {...s,waterDepth,roughness:waterDepth>0?.12:s.roughness,friction:s.friction*(1-Math.min(.12,waterDepth*20))};
}
