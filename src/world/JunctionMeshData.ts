import {junctionDeck} from './JunctionDeck';
import {junctionFurniture} from './JunctionFurniture';
import {junctionStripData,type RoadSampler} from './JunctionStripData';
import {MARK_WIDTH} from './RoadCrossSection';
import type {JunctionSpec} from './JunctionAlignment';
import type {StripData} from './ExpresswayStripData';
export type JunctionMeshData={pavement:StripData[];markings:StripData[]};
/** Isolated render data. Gore is deliberately unpaved until its surface
 * and barrier nose topology are defined. No runtime registration. */
export function junctionMeshData(spec:JunctionSpec,start:number,end:number,point:RoadSampler):JunctionMeshData {
  const finish=spec.start+spec.diverge+spec.cruise+spec.merge;
  if(start<spec.start||end>finish||end<=start) throw new RangeError('Outside junction');
  const pavement=[
    junctionStripData(start,end,s=>junctionDeck(spec,s).main,point),
    junctionStripData(start,end,s=>junctionDeck(spec,s).exit,point)
  ];
  const markings:StripData[]=[];
  const paint:RoadSampler=(s,o)=>{const p=point(s,o);return {...p,y:p.y+.02};};
  for(let s=Math.floor(start/16)*16;s<end;s+=16){
    const a=Math.max(start,s),b=Math.min(end,s+7);
    if(b<=a) continue;
    markings.push(junctionStripData(a,b,t=>{
      const o=junctionFurniture(spec,t).laneDivider;
      return [o-MARK_WIDTH/2,o+MARK_WIDTH/2];
    },paint));
  }
  return {pavement,markings};
}
