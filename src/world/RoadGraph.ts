import type {LaneCount} from './RoadCrossSection';
export type RoadSegment={id:string;length:number;lanes:LaneCount;outgoing:readonly string[]};
export type LaneConnection={from:number;to:number};
export type RoadConnection={from:string;to:string;lanes:readonly LaneConnection[]};
export function validateConnection(a:RoadSegment,b:RoadSegment,c:RoadConnection){return c.from===a.id&&c.to===b.id&&a.outgoing.includes(b.id)&&c.lanes.length>0&&c.lanes.every(l=>Number.isInteger(l.from)&&Number.isInteger(l.to)&&l.from>=0&&l.from<a.lanes&&l.to>=0&&l.to<b.lanes);}
export function mainSegment(index:number,length:number):RoadSegment{return {id:'main:'+index,length,lanes:3,outgoing:['main:'+(index+1)]};}
