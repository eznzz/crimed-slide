import {CHUNK,HALF_WIDTH,tunnel} from './ExpresswayProfile';
import {junctionDeck,type EdgePair} from './JunctionDeck';
import type {JunctionSpec} from './JunctionAlignment';

// One rare junction per eight tunnel cycles. All boundaries are chunk-aligned.
export const JUNCTION_PERIOD=96*CHUNK;
export const JUNCTION_LENGTH=4*CHUNK;
export function junctionAt(s:number):JunctionSpec|undefined{
 if(!Number.isFinite(s))return undefined;
 const cycle=Math.floor(s/JUNCTION_PERIOD);
 const start=cycle*JUNCTION_PERIOD+CHUNK;
 if(s<start||s>=start+JUNCTION_LENGTH)return undefined;
 return {start,diverge:CHUNK,cruise:2*CHUNK,merge:CHUNK,offset:-24};
}
export function junctionDecksAt(s:number):readonly EdgePair[]{
 const spec=junctionAt(s);
 if(!spec)return [[-HALF_WIDTH,HALF_WIDTH]];
 const d=junctionDeck(spec,s);
 return [d.main,d.exit];
}
export function onJunctionDeck(s:number,o:number):boolean{
 return Number.isFinite(s)&&Number.isFinite(o)&&junctionDecksAt(s).some(([a,b])=>o>=a&&o<=b);
}
export function junctionChunk(id:number):JunctionSpec|undefined{
 if(!Number.isSafeInteger(id))return undefined;
 const a=id*CHUNK;
 const spec=junctionAt(a);
 return spec&&!tunnel(a+1)?spec:undefined;
}

/** Merge touching strips before applying vehicle clearance. */
export function driveIntervals(s:number,clearance:number):EdgePair[]{
 const decks=[...junctionDecksAt(s)].sort((a,b)=>a[0]-b[0]);
 const merged:[number,number][]=[];
 for(const [a,b] of decks){
  const last=merged[merged.length-1];
  if(last&&a<=last[1]+1e-6)last[1]=Math.max(last[1],b);
  else merged.push([a,b]);
 }
 return merged.map(([a,b]):EdgePair=>[Math.min(a+clearance,(a+b)/2),Math.max(b-clearance,(a+b)/2)]);
}
export function clampJunctionOffset(s:number,o:number,previousO:number,clearance:number):number{
 const intervals=driveIntervals(s,clearance);
 const distance=([a,b]:EdgePair,v:number)=>Math.max(a-v,0,v-b);
 const chosen=intervals.reduce((best,next)=>distance(next,previousO)<distance(best,previousO)?next:best);
 return Math.max(chosen[0],Math.min(chosen[1],o));
}
