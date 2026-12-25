import * as T from 'three';
import {CHUNK,point,TUNNEL_FIXTURE_SPACING,TUNNEL_FIXTURE_OFFSET,TUNNEL_FIXTURE_HEIGHT,UNDERPASS_FIXTURE_SPACING,UNDERPASS_FIXTURE_OFFSET,UNDERPASS_FIXTURE_HEIGHT,isUnderpassChunk} from './ExpresswayProfile';
const profiles=[
 {color:0xffb35b,ambient:0xb68b60,intensity:330,height:4.1,spacing:8,offset:5.35,fill:.34},
 {color:0xc9f2d4,ambient:0x829f91,intensity:260,height:6.1,spacing:8,offset:3.8,fill:.30},
 {color:0xe8f2ff,ambient:0x9caec4,intensity:220,height:5.4,spacing:8,offset:2.7,fill:.34},
 {color:0xffdfad,ambient:0x819bcf,intensity:350,height:7.7,spacing:40,offset:6.25,fill:.25}
].map(p=>({...p,lightColor:new T.Color(p.color),ambientColor:new T.Color(p.ambient)}));
const replacementPanels=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('noisePanels')!=='0';
function zone(s:number){const k=((Math.floor(s/CHUNK)%12)+12)%12;return k<3?(replacementPanels()?3:0):k<5?1:k<8?2:3;}
export const LIGHT_ACTIVATION_SCALE=5;
export const FORWARD_BANK_SCALE=3;
export const LIGHT_FADE_IN=.6,LIGHT_FADE_OUT=.35;
export function advanceLightGain(gain:number,dt:number,active:boolean){return T.MathUtils.clamp(gain+Math.max(0,dt)*(active?1/LIGHT_FADE_IN:-1/LIGHT_FADE_OUT),0,1);}
export class ExpresswayLighting{
 private slots=new WeakMap<T.PointLight,{key:string;gain:number}>();private lastUpdate=0;private lastS=NaN;
 private candidateKey='';private candidates:{s:number;side:number;inside:boolean;offset:number;height:number;distance:number}[]=[];
 private color=new T.Color();private ambient=new T.Color();
 update(s:number,lights:T.PointLight[],hemisphere:T.HemisphereLight,cinematic=false,v14=false,forward=0,continuous=true){
 const boundary=Math.round(s/CHUNK)*CHUNK,a=profiles[zone(boundary-1)],b=profiles[zone(boundary+1)],t=T.MathUtils.smoothstep(s,boundary-60,boundary+60);
 const mix=(x:number,y:number)=>T.MathUtils.lerp(x,y,t);
 this.color.copy(a.lightColor).lerp(b.lightColor,t);this.ambient.copy(a.ambientColor).lerp(b.ambientColor,t);
 hemisphere.color.copy(this.ambient);hemisphere.intensity=mix(a.fill,b.fill);
 const spacing=mix(a.spacing,b.spacing),offset=mix(a.offset,b.offset),height=mix(a.height,b.height);
 // Match the physical lamp positions in ExpresswayRoad.make. Reassign only
 // outside the useful pool radius, fading by distance before switching.
 const direction=forward< -1?-1:1,radius=110*LIGHT_ACTIVATION_SCALE,reach=continuous?radius*FORWARD_BANK_SCALE:radius;
 const first=Math.floor((s-(direction<0?reach:radius))/CHUNK),last=Math.floor((s+(direction>0?reach:radius))/CHUNK),key=first+':'+last;
 const candidates=this.candidates;
 if(key!==this.candidateKey){this.candidateKey=key;candidates.length=0;
 for(let id=first;id<=last;id++){
 const inside=zone(id*CHUNK+1)===2,underpass=isUnderpassChunk(id)&& (typeof location==='undefined'||new URLSearchParams(location.search).get('roadDetail')!=='0'),modern=inside&&(typeof location==='undefined'||new URLSearchParams(location.search).get('tunnelV2')!=='0'),count=modern?CHUNK/TUNNEL_FIXTURE_SPACING:inside?10:underpass?CHUNK/UNDERPASS_FIXTURE_SPACING:4;
 for(let j=0;j<count;j++){const at=id*CHUNK+(j+.5)*CHUNK/count;for(const side of [-1,1])candidates.push({s:at,side,inside,offset:modern?TUNNEL_FIXTURE_OFFSET:inside?4.7:underpass?UNDERPASS_FIXTURE_OFFSET:6.25,height:modern?TUNNEL_FIXTURE_HEIGHT-.05:inside?5.5:underpass?UNDERPASS_FIXTURE_HEIGHT-.07:8,distance:0});}
 }}
 for(const c of candidates)c.distance=Math.hypot(c.s-s,c.offset);
 candidates.sort((a,b)=>(a.distance-(continuous?(forward< -1?-1:1)*(a.s-s)*.48:0))-(b.distance-(continuous?(forward< -1?-1:1)*(b.s-s)*.48:0)));
 // Keep local slots and reserve one third of the bank for forward pairs.
 const covered=zone(s)===1||zone(s)===2,step=covered?16:40;
 let targets=candidates.slice(0,lights.length);
 if(continuous&&covered&&lights.length>=6){
  const reserve=2*Math.floor(lights.length/6),near=candidates.slice(0,lights.length-reserve),used=new Set(near);
  const ahead=candidates.filter(c=>!used.has(c)&&direction*(c.s-s)>=step&&direction*(c.s-s)<=step*FORWARD_BANK_SCALE*1.5);
  ahead.sort((a,b)=>Math.abs(direction*(a.s-s)-step*FORWARD_BANK_SCALE)-Math.abs(direction*(b.s-s)-step*FORWARD_BANK_SCALE));
  const far:typeof candidates=[];
  for(const first of ahead){if(far.length>=reserve)break;if(far.includes(first))continue;const pair=ahead.find(c=>c.s===first.s&&c.side!==first.side&&!far.includes(c));if(pair)far.push(first,pair);}
  targets=[...near,...far];for(const c of candidates){if(targets.length>=lights.length)break;if(!targets.includes(c))targets.push(c);}
 }
 const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-this.lastUpdate)/1000)),reset=!Number.isFinite(this.lastS)||Math.abs(s-this.lastS)>100;
 this.lastUpdate=now;this.lastS=s;
 const identity=(c:typeof candidates[number])=>c.s+':'+c.side;
 if(reset)for(const l of lights){this.slots.delete(l);l.intensity=0;}
 const remaining=targets.filter(c=>!lights.some(l=>this.slots.get(l)?.key===identity(c)));
 for(const l of lights){
  let slot=this.slots.get(l),c=targets.find(c=>identity(c)===slot?.key);
  if(!c&&slot&&slot.gain>0){const next=advanceLightGain(slot.gain,dt,false);l.intensity*=next/slot.gain;slot.gain=next;if(next>0)continue;}
  if(!c)c=remaining.shift();
  if(!c){l.intensity=0;this.slots.delete(l);continue;}
  if(!slot||slot.key!==identity(c)){slot={key:identity(c),gain:reset?1:0};this.slots.set(l,slot);}
  slot.gain=advanceLightGain(slot.gain,dt,true);
  const p=point(c.s,c.side*c.offset);l.position.set(p.x,p.y+c.height,p.z);
  const profile=profiles[zone(c.s)];l.color.copy(continuous?profile.lightColor:this.color);l.distance=continuous?(c.inside?100:64):48;
  l.intensity=slot.gain*(continuous?profile.intensity:mix(a.intensity,b.intensity))*(v14?.8:cinematic?1:1)*(1-T.MathUtils.smoothstep(c.distance,(continuous?(c.inside?65:42):32)*LIGHT_ACTIVATION_SCALE,(continuous?(c.inside?110:80):64)*LIGHT_ACTIVATION_SCALE));
 }
 }
}
