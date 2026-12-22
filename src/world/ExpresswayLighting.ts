import * as T from 'three';
import {CHUNK,point} from './ExpresswayProfile';
const profiles=[
 {color:0xffb35b,ambient:0xb68b60,intensity:330,height:4.1,spacing:8,offset:5.35,fill:.34},
 {color:0xc9f2d4,ambient:0x829f91,intensity:260,height:6.1,spacing:8,offset:3.8,fill:.30},
 {color:0xe8f2ff,ambient:0x9caec4,intensity:220,height:5.4,spacing:8,offset:2.7,fill:.34},
 {color:0xffdfad,ambient:0x819bcf,intensity:350,height:7.7,spacing:40,offset:6.25,fill:.25}
].map(p=>({...p,lightColor:new T.Color(p.color),ambientColor:new T.Color(p.ambient)}));
const replacementPanels=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('noisePanels')!=='0';
function zone(s:number){const k=((Math.floor(s/CHUNK)%12)+12)%12;return k<3?(replacementPanels()?3:0):k<5?1:k<8?2:3;}
export class ExpresswayLighting{
 private lastUpdate=0;private assignments=new WeakMap<T.PointLight,string>();private color=new T.Color();private ambient=new T.Color();
 update(s:number,lights:T.PointLight[],hemisphere:T.HemisphereLight,cinematic=false,v14=false,forward=0,continuous=true){
 const now=performance.now(),dt=this.lastUpdate?Math.min(.1,(now-this.lastUpdate)/1000):1/60;this.lastUpdate=now;
 const boundary=Math.round(s/CHUNK)*CHUNK,a=profiles[zone(boundary-1)],b=profiles[zone(boundary+1)],t=T.MathUtils.smoothstep(s,boundary-60,boundary+60);
 const mix=(x:number,y:number)=>T.MathUtils.lerp(x,y,t);
 this.color.copy(a.lightColor).lerp(b.lightColor,t);this.ambient.copy(a.ambientColor).lerp(b.ambientColor,t);
 hemisphere.color.copy(this.ambient);hemisphere.intensity=mix(a.fill,b.fill);
 const spacing=mix(a.spacing,b.spacing),offset=mix(a.offset,b.offset),height=mix(a.height,b.height);
 // Match the physical lamp positions in ExpresswayRoad.make. Reassign only
 // outside the useful pool radius, fading by distance before switching.
 const direction=forward< -1?-1:1,lead=continuous?T.MathUtils.clamp(Math.abs(forward)*5.4,72,450):0;
 const candidates:{s:number;side:number;inside:boolean;distance:number}[]=[];
 for(let id=Math.floor((s-Math.max(160,direction<0?lead+80:160))/CHUNK);id<=Math.floor((s+Math.max(160,direction>0?lead+80:160))/CHUNK);id++){
 const inside=zone(id*CHUNK+1)===2,count=inside?10:4;
 for(let j=0;j<count;j++){const at=id*CHUNK+(j+.5)*CHUNK/count;for(const side of [-1,1])candidates.push({s:at,side,inside,distance:Math.hypot(at-s,inside?4.7:6.25)});}
 }
 const score=(c:typeof candidates[number])=>c.distance-(continuous?(c.s-s)*direction*.22:0);
 candidates.sort((a,b)=>score(a)-score(b));
 const local=candidates.slice(0,Math.max(0,lights.length-2));const upcoming=candidates.filter(c=>!local.includes(c)&&c.inside&&(c.s-s)*direction>0&&(c.s-s)*direction<lead+40).sort((a,b)=>a.distance-b.distance);const selected=[...local,...upcoming,...candidates.filter(c=>!local.includes(c)&&!upcoming.includes(c))].slice(0,lights.length),key=(c:typeof candidates[number])=>`${c.s}:${c.side}`;const pending=selected.filter(c=>!lights.some(l=>this.assignments.get(l)===key(c)));
 lights.forEach((l)=>{const c=selected.find(c=>key(c)===this.assignments.get(l))??pending.shift();if(!c){l.intensity=0;return;}const id=key(c);if(this.assignments.get(l)!==id){l.intensity=0;this.assignments.set(l,id);}const p=point(c.s,c.side*(c.inside?4.7:6.25));l.position.set(p.x,p.y+(c.inside?5.5:8),p.z);const profile=profiles[zone(c.s)];l.color.copy(continuous?profile.lightColor:this.color);l.distance=continuous?(c.inside?Math.max(100,lead+40):64):48;const target=(continuous?profile.intensity:mix(a.intensity,b.intensity))*(v14?.8:cinematic?1:1)*(1-T.MathUtils.smoothstep(c.distance,continuous?(c.inside?Math.max(65,lead):42):32,continuous?(c.inside?Math.max(110,lead+50):80):64));l.intensity=T.MathUtils.lerp(l.intensity,target,1-Math.exp(-dt/(target>l.intensity?(local.includes(c)?.10:.45):.25)));});
 }
}
