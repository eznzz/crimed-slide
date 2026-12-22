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
