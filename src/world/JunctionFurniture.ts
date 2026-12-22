import {junctionDeck,type EdgePair} from './JunctionDeck';
import {LANE_WIDTH,SHOULDER} from './RoadCrossSection';
import type {JunctionSpec} from './JunctionAlignment';
export type StationPoint={s:number;o:number};
export type Hatch=readonly [StationPoint,StationPoint];
export type JunctionFurniture={outerBarriers:readonly number[];innerBarriers:readonly number[];laneDivider:number;gore:EdgePair};
const BARRIER_CLEARANCE=1.2;
/** Design clearance, not a regulatory standard. Inner barriers are absent
 * near both noses; outer boundaries remain continuous through the junction.
 */
export function junctionFurniture(spec:JunctionSpec,s:number):JunctionFurniture {
  const d=junctionDeck(spec,s),side=Math.sign(spec.offset);
  const gap=d.gore[1]-d.gore[0];
  return {outerBarriers:[Math.min(d.main[0],d.exit[0]),Math.max(d.main[1],d.exit[1])],
    innerBarriers:gap>=BARRIER_CLEARANCE?[d.gore[0],d.gore[1]]:[],
    laneDivider:-side*LANE_WIDTH/2,gore:d.gore};
}
/** Centerlines of diagonal paint strokes, clipped to the gore at each
 * endpoint. The caller must supply a paved gore surface before rendering.
 * Stations are globally anchored so chunk boundaries do not reset spacing.
 */
export function goreHatches(spec:JunctionSpec,start:number,end:number):Hatch[]{
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<start||end-start>10000) throw new RangeError('Invalid hatch extent');
  const result:Hatch[]=[];
  for(let s=Math.ceil(start/4)*4;s+2<=end;s+=4){
    const a=junctionDeck(spec,s).gore,b=junctionDeck(spec,s+2).gore;
    if(a[1]-a[0]<.6||b[1]-b[0]<.6) continue;
    const inset=Math.min(.15,SHOULDER);
    result.push([{s,o:a[0]+inset},{s:s+2,o:b[1]-inset}]);
  }
  return result;
}
