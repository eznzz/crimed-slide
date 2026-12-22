import {taper} from './RoadCrossSection';

export type JunctionSpec = {start:number; diverge:number; cruise:number; merge:number; offset:number};
export type JunctionSample = {offset:number; slope:number; curvature:number};
const smooth = (t:number) => ({value:taper(t), first:30*t*t*(1-t)*(1-t), second:60*t*(1-t)*(1-2*t)});
/** Lateral offset relative to the mainline station, not ramp arc length.
 * Pure prototype: no runtime routing, mesh or collision integration.
 */
export function sampleJunction(spec:JunctionSpec,s:number):JunctionSample {
  const {start,diverge,cruise,merge,offset}=spec;
  if (![start,diverge,cruise,merge,offset,s].every(Number.isFinite) || diverge<=0 || cruise<0 || merge<=0 || offset===0) throw new RangeError('Invalid junction');
  const d=s-start;
  if(d<=0 || d>=diverge+cruise+merge) return {offset:0,slope:0,curvature:0};
  if(d<diverge){
    const q=smooth(d/diverge);
    return {offset:offset*q.value,slope:offset*q.first/diverge,curvature:offset*q.second/(diverge*diverge)};
  }
  if(d<=diverge+cruise) return {offset,slope:0,curvature:0};
  const q=smooth((d-diverge-cruise)/merge);
  return {offset:offset*(1-q.value),slope:-offset*q.first/merge,curvature:-offset*q.second/(merge*merge)};
}
