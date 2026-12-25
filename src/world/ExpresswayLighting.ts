import * as T from 'three';
import {CHUNK,point,STREET_LIGHT_COLOR,TUNNEL_FIXTURE_SPACING,TUNNEL_FIXTURE_OFFSET,TUNNEL_FIXTURE_HEIGHT,isUnderpassChunk,UNDERPASS_FIXTURE_SPACING,UNDERPASS_FIXTURE_OFFSET,UNDERPASS_FIXTURE_HEIGHT,TUNNEL_DIFFUSER_THICKNESS,UNDERPASS_DIFFUSER_THICKNESS,FIXTURE_SOURCE_GAP} from './ExpresswayProfile';
// Covered luminaires use a downward, road-facing distribution; the old 72° cone
// half-angle caused substantial lateral/ceiling spill on the 6 m mounting height.
export const COVERED_SPOT_HALF_ANGLE=Math.PI/5;
export const OPEN_SPOT_HALF_ANGLE=Math.PI*.32;
const profiles=[
 {color:0xffb35b,ambient:0xb68b60,intensity:330,height:4.1,spacing:8,offset:5.35,fill:.34},
 {color:0xc9f2d4,ambient:0x829f91,intensity:260,height:6.1,spacing:8,offset:3.8,fill:.30},
 {color:0xe8f2ff,ambient:0x9caec4,intensity:220,height:5.4,spacing:8,offset:2.7,fill:.34},
 {color:STREET_LIGHT_COLOR,ambient:0x819bcf,intensity:350,height:7.7,spacing:40,offset:6.25,fill:.25}
].map(p=>({...p,lightColor:new T.Color(p.color),ambientColor:new T.Color(p.ambient)}));
const replacementPanels=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('noisePanels')!=='0';
function zone(s:number){const k=((Math.floor(s/CHUNK)%12)+12)%12;return k<3?(replacementPanels()?3:0):k<5?1:k<8?2:3;}
export const LIGHT_ACTIVATION_SCALE=5;
export function coveredForwardScale(value:string|null){return value==='1'?1:value==='4'?4:3;}
export class ExpresswayLighting{
 private readonly tunnelV2=typeof location!=='undefined'&&new URLSearchParams(location.search).get('tunnelV2')!=='0';
 private readonly detailed=typeof location==='undefined'||new URLSearchParams(location.search).get('roadDetail')!=='0';
 private readonly fixturePools=typeof location==='undefined'||new URLSearchParams(location.search).get('fixturePools')!=='0';
 private readonly forwardScale=coveredForwardScale(typeof location==='undefined'?null:new URLSearchParams(location.search).get('fixtureForward'));
 private readonly tiered=typeof location==='undefined'||new URLSearchParams(location.search).get('fixtureTiers')!=='0';
 private slots=new WeakMap<T.SpotLight,{key:string;gain:number}>();private lastUpdate=0;private lastS=NaN;
 private candidateKey='';private candidates:{s:number;side:number;inside:boolean;covered:boolean;offset:number;height:number;distance:number}[]=[];
 private color=new T.Color();private streetColor=new T.Color(STREET_LIGHT_COLOR);private ambient=new T.Color();
 update(s:number,lights:T.SpotLight[],hemisphere:T.HemisphereLight,cinematic=false,v14=false,forward=0,continuous=true){
 const boundary=Math.round(s/CHUNK)*CHUNK,a=profiles[zone(boundary-1)],b=profiles[zone(boundary+1)],t=T.MathUtils.smoothstep(s,boundary-60,boundary+60);
 const mix=(x:number,y:number)=>T.MathUtils.lerp(x,y,t);
 this.color.copy(this.tunnelV2&&a===profiles[2]?this.streetColor:a.lightColor).lerp(this.tunnelV2&&b===profiles[2]?this.streetColor:b.lightColor,t);this.ambient.copy(a.ambientColor).lerp(b.ambientColor,t);
 hemisphere.color.copy(this.ambient);hemisphere.intensity=mix(a.fill,b.fill);
 const spacing=mix(a.spacing,b.spacing),offset=mix(a.offset,b.offset),height=mix(a.height,b.height);
 // Match the physical lamp positions in ExpresswayRoad.make. Reassign only
 // outside the useful pool radius, fading by distance before switching.
 const direction=forward< -1?-1:1,baseRadius=110*LIGHT_ACTIVATION_SCALE,extended=continuous?baseRadius*this.forwardScale:baseRadius;
 const first=Math.floor((s-(direction<0?extended:baseRadius))/CHUNK),last=Math.floor((s+(direction>0?extended:baseRadius))/CHUNK),key=first+':'+last;
 const candidates=this.candidates;
 if(key!==this.candidateKey){this.candidateKey=key;candidates.length=0;
 for(let id=first;id<=last;id++){
 const inside=zone(id*CHUNK+1)===2,underpass=this.detailed&&isUnderpassChunk(id),count=inside?(this.tunnelV2?CHUNK/TUNNEL_FIXTURE_SPACING:10):underpass?CHUNK/UNDERPASS_FIXTURE_SPACING:4;
 const offset=inside?(this.tunnelV2?TUNNEL_FIXTURE_OFFSET:4.7):underpass?UNDERPASS_FIXTURE_OFFSET:6.25,height=inside?(this.tunnelV2?TUNNEL_FIXTURE_HEIGHT-TUNNEL_DIFFUSER_THICKNESS/2-FIXTURE_SOURCE_GAP:5.5):underpass?UNDERPASS_FIXTURE_HEIGHT-UNDERPASS_DIFFUSER_THICKNESS/2-FIXTURE_SOURCE_GAP:8;
 for(let j=0;j<count;j++){const at=id*CHUNK+(j+.5)*CHUNK/count;for(const side of [-1,1])candidates.push({s:at,side,inside,covered:underpass||(inside&&this.tunnelV2),offset,height,distance:0});}
 }}
 for(const c of candidates)c.distance=Math.hypot(c.s-s,c.offset);
 const activation=(c:typeof candidates[number])=>continuous&&c.covered&&direction*(c.s-s)>0?this.forwardScale:1;
 const eligible=candidates.filter(c=>c.distance<=(continuous?(c.inside?110:80):64)*LIGHT_ACTIVATION_SCALE*activation(c));
 eligible.sort((a,b)=>(a.distance-(continuous?(forward< -1?-1:1)*(a.s-s)*.48:0))-(b.distance-(continuous?(forward< -1?-1:1)*(b.s-s)*.48:0)));
 // Reserve a complete fixture pair for the middle zone only when the
 // player is in a covered section and static road masks are enabled.
 const tiered=continuous&&this.fixturePools&&this.forwardScale>1&&this.tiered&&
 ((this.tunnelV2&&zone(s)===2)||(this.detailed&&isUnderpassChunk(Math.floor(s/CHUNK))));
 let selected=eligible;
 if(tiered&&lights.length>=6){
  const near=eligible.slice(0,lights.length-2),used=new Set(near);
  const middle=eligible.filter(c=>c.covered&&!used.has(c)&&direction*(c.s-s)>=32&&direction*(c.s-s)<=96);
  middle.sort((a,b)=>Math.abs(direction*(a.s-s)-48)-Math.abs(direction*(b.s-s)-48));
  const first=middle[0],pair=first&&middle.find(c=>c.s===first.s&&c.side!==first.side);
  if(first&&pair)selected=[...near,first,pair];
 }
 const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-this.lastUpdate)/1000)),reset=!Number.isFinite(this.lastS)||Math.abs(s-this.lastS)>100;this.lastUpdate=now;this.lastS=s;
 const targets=selected.slice(0,lights.length),identity=(c:typeof candidates[number])=>c.s+':'+c.side+':'+c.height;
 const remaining=targets.filter(c=>!lights.some(l=>this.slots.get(l)?.key===identity(c)));
 lights.forEach(l=>{let slot=this.slots.get(l);let c=targets.find(c=>identity(c)===slot?.key);if(!c&&slot&&!reset&&slot.gain>0){const next=Math.max(0,slot.gain-dt/.35);l.intensity*=next/slot.gain;slot.gain=next;return;}if(!c)c=remaining.shift();if(!c){l.intensity=0;this.slots.delete(l);return;}const key=identity(c);if(!slot||slot.key!==key||reset){slot={key,gain:reset?1:.15};this.slots.set(l,slot);}slot.gain=Math.min(1,slot.gain+dt/.6);const p=point(c.s,c.side*c.offset);l.position.set(p.x,p.y+c.height,p.z);const aim=point(c.s,c.side*c.offset*.65);l.target.position.set(aim.x,aim.y,aim.z);l.target.updateMatrixWorld();l.angle=c.covered?COVERED_SPOT_HALF_ANGLE:OPEN_SPOT_HALF_ANGLE;l.penumbra=.60;const profile=profiles[zone(c.s)];l.color.copy(continuous?(this.tunnelV2&&c.inside?this.streetColor:profile.lightColor):this.color);l.distance=continuous?(c.inside?(this.tunnelV2?32:100):c.covered?30:64):48;l.intensity=slot.gain*(continuous?profile.intensity:mix(a.intensity,b.intensity))*(c.covered?(c.inside?1.7:1.9):1)*(v14?.8:cinematic?1:1)*(1-T.MathUtils.smoothstep(c.distance,(continuous?(c.inside?65:42):32)*LIGHT_ACTIVATION_SCALE*activation(c),(continuous?(c.inside?110:80):64)*LIGHT_ACTIVATION_SCALE*activation(c)));});
 }
}
