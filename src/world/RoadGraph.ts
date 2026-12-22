import type {LaneCount} from './RoadCrossSection';
export type RoadSegment={id:string;length:number;lanes:LaneCount;outgoing:readonly string[]};
export type LaneConnection={from:number;to:number};
export type RoadConnection={from:string;to:string;lanes:readonly LaneConnection[]};
export function validateConnection(a:RoadSegment,b:RoadSegment,c:RoadConnection){return c.from===a.id&&c.to===b.id&&a.outgoing.includes(b.id)&&c.lanes.length>0&&c.lanes.every(l=>Number.isInteger(l.from)&&Number.isInteger(l.to)&&l.from>=0&&l.from<a.lanes&&l.to>=0&&l.to<b.lanes);}
export function mainSegment(index:number,length:number):RoadSegment{return {id:'main:'+index,length,lanes:3,outgoing:['main:'+(index+1)]};}

/** A mainline lane drop must route every removed lane onto a distinct exit.
 * Validate the complete outgoing connection set, not just the mainline link.
 */
export function validateMainlineTransition(source:RoadSegment,main:RoadSegment,exits:readonly RoadSegment[],links:readonly RoadConnection[]):boolean {
  const targets=[main,...exits];
  if(new Set(targets.map(t=>t.id)).size!==targets.length || targets.some(t=>t.id===source.id)) return false;
  if(links.some(l=>{const target=targets.find(t=>t.id===l.to);return !target||!validateConnection(source,target,l);})) return false;
  const through=links.filter(l=>l.to===main.id).flatMap(l=>l.lanes);
  if(new Set(through.map(l=>l.from)).size!==Math.min(source.lanes,main.lanes)||new Set(through.map(l=>l.to)).size!==Math.min(source.lanes,main.lanes)) return false;
  if(source.lanes<=main.lanes) return true;
  const retained=new Set(through.map(l=>l.from));
  for(let lane=0;lane<source.lanes;lane++){
    if(!retained.has(lane)&&!links.some(l=>exits.some(e=>e.id===l.to&&e.outgoing.length>0)&&l.lanes.some(p=>p.from===lane))) return false;
  }
  return true;
}
