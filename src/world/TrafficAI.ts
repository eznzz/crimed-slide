import {MAIN_LANES} from './RoadCrossSection';
export const LANES=MAIN_LANES;
export type TrafficMode='CRUISE'|'FOLLOW'|'BRAKE'|'OVERTAKE'|'AVOID'|'LANE_CHANGE';
export type TrafficObstacle={s:number;o:number;speed:number;length:number;width:number;lateralSpeed?:number;target?:number;player?:boolean};
export type TrafficDriver={s:number;o:number;lane:number;target:number;speed:number;desired:number;cooldown:number;mode:TrafficMode; lateralVelocity?:number; acceleration?:number; contactTime?:number};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function driveTraffic(c:TrafficDriver,length:number,width:number,obstacles:readonly TrafficObstacle[],dt:number,plan=true){
 dt=clamp(dt,0,.1);c.cooldown=Math.max(0,c.cooldown-dt);c.contactTime=Math.max(0,(c.contactTime??0)-dt);
 const occupies=(b:TrafficObstacle,o:number)=>Math.abs(b.o-o)<(width+b.width)/2+.35||Math.abs(b.o+(b.lateralSpeed??0)*1.5-o)<(width+b.width)/2+.35||(b.target!==undefined&&Math.abs(b.target-o)<(width+b.width)/2+.35);
 const gap=(b:TrafficObstacle)=>b.s-c.s-(length+b.length)/2;
 const front=(o:number)=>{let nearest:TrafficObstacle|undefined;for(const b of obstacles)if(b.s>=c.s&&occupies(b,o)&&(!nearest||b.s<nearest.s))nearest=b;return nearest;};
 const safe=(lane:number)=>{const o=LANES[lane];return obstacles.every(b=>{if(!occupies(b,o))return true;const d=b.s-c.s,half=(length+b.length)/2;return d>=0?d-half>Math.max(9,c.speed*1.1+(c.speed-b.speed)*2): -d-half>Math.max(8,b.speed*.9+(b.speed-c.speed)*2);});};
 const lead=front(c.o),targetLead=front(LANES[c.target]);
 const hazard=lead&&gap(lead)<Math.max(18,c.speed*2.2+Math.max(0,c.speed-lead.speed)*2);
 const changing=c.target!==c.lane;
 if(plan&&(c.contactTime??0)===0&&!changing&&hazard&&c.cooldown===0){
  const choices=[c.lane-1,c.lane+1].filter(l=>l>=0&&l<LANES.length&&safe(l));
  choices.sort((a,b)=>(front(LANES[b])?.s??Infinity)-(front(LANES[a])?.s??Infinity));
  if(choices.length){c.target=choices[0];c.mode=lead.player?'AVOID':'OVERTAKE';}
 }
 if(c.target!==c.lane){
  // Recheck the destination throughout the maneuver; return only if the original lane is safe.
  if(!safe(c.target)&&safe(c.lane))c.target=c.lane;
  if(c.target!==c.lane&&c.mode!=='AVOID'&&c.mode!=='OVERTAKE')c.mode='LANE_CHANGE';
 }
 let desired=c.desired;
 for(const b of [lead,targetLead,front(LANES[c.target])]){
  if(!b)continue;const g=gap(b),safeGap=3+c.speed*1.3;
  desired=Math.min(desired,Math.max(0,b.speed+(g-safeGap)*.55),Math.sqrt(Math.max(0,2*7*Math.max(0,g-2)+Math.max(0,b.speed)**2)));
 }
 const emergency=obstacles.some(b=>occupies(b,c.o)&&b.s>=c.s&&gap(b)<Math.max(3,(c.speed-b.speed)*.8));
 if(emergency&&lead)desired=Math.min(desired,Math.max(0,lead.speed));
 const old=c.speed;const wanted=clamp((desired-c.speed)*1.8,-(emergency?9:4.5),2);c.acceleration=(c.acceleration??0)+clamp(wanted-(c.acceleration??0),-12*dt,8*dt);c.speed=Math.max(0,c.speed+c.acceleration*dt);
 if(c.target===c.lane)c.mode=desired<c.desired-1?(desired<c.speed-2?'BRAKE':'FOLLOW'):'CRUISE';
 const offset=LANES[c.target]-c.o;const recovering=(c.contactTime??0)>0;const lateralTarget=recovering?0:clamp(offset*1.5,-1.65,1.65);c.lateralVelocity=(c.lateralVelocity??0)+clamp(lateralTarget-(c.lateralVelocity??0),-(recovering?1.4:2.8)*dt,(recovering?1.4:2.8)*dt);c.o+=c.lateralVelocity*dt;
 if(Math.abs(LANES[c.target]-c.o)<.025&&Math.abs(c.lateralVelocity)<.1){c.o=LANES[c.target];c.lateralVelocity=0;if(c.lane!==c.target){c.lane=c.target;c.cooldown=2.5;}}
 c.s+=(old+c.speed)*.5*dt;
}
