import {prepareTrafficWheels,animateTrafficWheels} from './TrafficWheels';
import {TrafficSpatialIndex} from './TrafficSpatialIndex';
import {trafficProxy} from './TrafficProxy';
import * as T from 'three';
import {TrafficInstancing} from './TrafficInstancing';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {paintTrafficBody,trafficPaintSource} from './TrafficPaint';

import {alignParkedVehicle} from '../vehicle/AlignParkedVehicle';
import {setEconomyMaterials} from '../vehicle/OptimizeBody';
import {trafficFleet,chooseTraffic,type TrafficEntry} from './TrafficFleet';
import {resolveTrafficContact,type ContactState} from './TrafficContact';
import {point,project,HALF_WIDTH} from './ExpresswayProfile';
import {LANES,driveTraffic,type TrafficDriver,type TrafficObstacle} from './TrafficAI';
export {LANES} from './TrafficAI';
export function trafficPose(s:number,lane:number,o:number=LANES[lane],nextO:number=o){const p=point(s,o),q=point(s+1,nextO);return {...p,yaw:Math.atan2(p.x-q.x,p.z-q.z)};}
type Slot=TrafficDriver&{entry?:TrafficEntry;color:number;model?:T.Group;lod?:number;planIn?:number;obstacle?:TrafficObstacle;wheelDistance?:number; impactYaw?:number; impactRate?:number};
const fallbackBounds={length:4.8,width:1.9};
const noObstacles:readonly TrafficObstacle[]=[];
export class ExpresswayTraffic{
 readonly root=new T.Group();private slots:Slot[]=[];private center=NaN;
 private bounds=new Map<string,{width:number;length:number}>();private beam=new T.SpotLight(0xffefd8,450,38,.42,.65,2);private loading?:Promise<void>;private templates=new Map<string,T.Group>();private variants=new Map<string,T.Group>();private pool=new Map<string,T.Group[]>();private attachBudget=1;private others:TrafficObstacle[]=[];private spatial=new TrafficSpatialIndex();private spatialEnabled=true;private candidates=0;private queries=0;
 setSpatialEnabled(enabled:boolean){this.spatialEnabled=enabled;}private instancing=new TrafficInstancing(this.root);private instanceModels:T.Group[]=[];private detailScale=1;private retiredMaterials=new Set<T.Material>();private disposedMaterials=0;
 private retireVariant(root:T.Group){root.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(trafficPaintSource.has(m))this.retiredMaterials.add(m);});}
 private collectRetired(){for(const m of this.retiredMaterials){m.dispose();this.disposedMaterials++;}this.retiredMaterials.clear();}private proxyEnabled=true;
 setProxyEnabled(enabled:boolean){this.proxyEnabled=enabled;}private lodCamera?:T.PerspectiveCamera;private lodHeight=0;private lodPosition=new T.Vector3();private lodForward=new T.Vector3();
 setLodView(camera:T.PerspectiveCamera,height:number){this.lodCamera=camera;this.lodHeight=height;camera.getWorldDirection(this.lodForward);}
 private projectedLod(c:Slot,fallback:number){const camera=this.lodCamera;if(!camera||!this.lodHeight)return fallback;const p=point(c.s,c.o);this.lodPosition.set(p.x,p.y+1,p.z).sub(camera.position);const depth=this.lodPosition.dot(this.lodForward);if(depth<=0)return fallback;const length=this.bounds.get(c.entry!.id)?.length??4.8;const pixels=length*this.lodHeight/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(1,depth));const high=(c.lod===0?100:130)/this.detailScale,medium=(c.lod===2?48:36)/this.detailScale;const proxy=(c.lod===3?24:16)/this.detailScale;return pixels>=high?0:pixels>=medium?1:this.proxyEnabled&&Math.abs(c.s-this.center)>130&&pixels<proxy?3:2;}
 setDetailScale(scale:number){this.detailScale=Math.max(.65,Math.min(1,scale));}
 stats(){let pooled=0,active=0;const lod=[0,0,0,0];for(const list of this.pool.values())pooled+=list.length;for(const slot of this.slots)if(slot.model){active++;if(slot.lod!==undefined)lod[slot.lod]++;}return {active,pooled,lod,disposedMaterials:this.disposedMaterials,meanCandidates:this.queries?this.candidates/this.queries:0,variants:this.variants.size,templates:this.templates.size};}
 constructor(count=12){this.beam.visible=false;this.root.add(this.beam,this.beam.target);for(let i=0;i<count;i++)this.slots.push({s:0,lane:i%3,speed:20,desired:20,o:LANES[i%3],target:i%3,cooldown:0,mode:'CRUISE',color:0});}
 private release(c:Slot){if(!c.model)return;const key=c.entry!.id+':'+c.color+':'+c.lod;const list=this.pool.get(key)??[];c.model.removeFromParent();if(list.length<2){let count=0;for(const v of this.pool.values())count+=v.length;if(count<12){list.push(c.model);this.pool.set(key,list);}}c.model=undefined;}
 private spawn(c:Slot){this.release(c);c.entry=chooseTraffic(Math.random());c.color=c.entry?Math.floor(Math.random()*c.entry.colors.length):0;c.speed=c.entry?.id==='elf'?18+Math.random()*3:19+Math.random()*8;c.desired=c.speed;c.target=c.lane;c.o=LANES[c.lane];c.cooldown=0;c.planIn=Math.random()*.1;c.lod=undefined;c.mode='CRUISE';c.wheelDistance=0;c.lateralVelocity=0;c.acceleration=0;c.contactTime=0;c.impactYaw=0;c.impactRate=0;}
 private attach(c:Slot){if(!c.entry)return;const distance=Math.abs(c.s-this.center);const fallback=distance<(c.lod===0?45:35)*this.detailScale?0:distance<(c.lod===2?90:110)*this.detailScale?1:2;const wanted=this.projectedLod(c,fallback);const level=[wanted,1,2,0].find(l=>this.templates.has(c.entry!.id+':'+l));if(level===undefined)return;if(c.model&&c.lod===level)return;if(this.attachBudget<=0)return;if(c.model)this.release(c);let active=0;for(const slot of this.slots)if(slot.model)active++;if(active>=8)return;const base=this.templates.get(c.entry.id+':'+level)!;c.lod=level;const key=c.entry.id+':'+c.color+':'+level;const cached=this.pool.get(key);if(cached?.length){c.model=cached.pop()!;if(!cached.length)this.pool.delete(key);this.attachBudget--;this.root.add(c.model);return;}let variant=this.variants.get(key);if(!variant){variant=cloneSkeleton(base) as T.Group;paintTrafficBody(variant,level===3?[c.entry.paint[0]??'proxy-body']:c.entry.paint,c.entry.colors[c.color]);this.variants.set(key,variant);}else{this.variants.delete(key);this.variants.set(key,variant);}if(this.variants.size>24){for(const [old,v] of this.variants){if(old===key||this.pool.has(old)||this.slots.some(slot=>slot.model&&slot.entry?.id+':'+slot.color+':'+slot.lod===old))continue;this.variants.delete(old);this.retireVariant(v);break;}}c.model=cloneSkeleton(variant) as T.Group;this.attachBudget--;this.root.add(c.model);}
 loadCivilianModels(load:(file:string)=>Promise<T.Group>,warm?:(root:T.Group)=>Promise<void>){return this.loading??=this.loadTemplates(load,warm);}
 private async loadTemplates(load:(file:string)=>Promise<T.Group>,warm?:(root:T.Group)=>Promise<void>){for(const level of [1,2,0]){const pending=[...trafficFleet];while(pending.length){const score=(id:string)=>{let nearest=Infinity;for(const slot of this.slots)if(slot.entry?.id===id)nearest=Math.min(nearest,Math.abs(slot.s-this.center));return nearest;};pending.sort((a,b)=>score(a.id)-score(b.id));const entry=pending.shift()!;while(typeof document!=='undefined'&&document.hidden)await new Promise<void>(resolve=>setTimeout(resolve,250));const car=entry;try{const model=alignParkedVehicle(await load(car.file.replace(/\.glb$/,'-npc-lod'+level+'.glb')),car.length);model.rotation.y=['elf','altezza','impreza','gto'].includes(car.id)?0:Math.PI;const root=new T.Group();root.add(model);root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());if(!this.bounds.has(entry.id))this.bounds.set(entry.id,{width:size.x,length:car.length});if(level<2){const count=prepareTrafficWheels(root,entry.id);console.info('NPC wheel calibration',entry.id,level,count);if(count<4)console.warn('NPC wheel geometry requires separation',entry.id,level,count);}setEconomyMaterials(root,true);if(warm){try{await warm(root);}catch(e){console.warn('NPC shader warmup failed',e);}}this.templates.set(entry.id+':'+level,root);if(level===1&&this.proxyEnabled){const proxy=trafficProxy(entry.id,car.length,size.x,entry.paint[0]??'proxy-body');if(warm){try{await warm(proxy);}catch(e){console.warn('NPC proxy warmup failed',e);}}this.templates.set(entry.id+':3',proxy);}await new Promise<void>(resolve=>setTimeout(resolve,80));}catch(e){console.warn('Traffic model unavailable; slot remains empty',entry.id,e);}}}}
 private mass(c:Slot){return ({gto:1710,laurel:1450,impreza:1500,altezza:1360,aristo:1680,vellfire:2100,elf:3500} as Record<string,number>)[c.entry?.id??'']??1500;}
 private contactState(c:Slot):ContactState{const p=trafficPose(c.s,c.lane,c.o),loc=project(p.x,p.z);return {x:p.x,z:p.z,yaw:p.yaw+(c.impactYaw??0),vx:loc.nz*c.speed+loc.nx*(c.lateralVelocity??0),vz:-loc.nx*c.speed+loc.nz*(c.lateralVelocity??0),yawRate:c.impactRate??0};}
 private applyContact(c:Slot,q:ContactState,width:number,impact:number){const next=project(q.x,q.z);c.s=next.s;c.o=Math.max(-HALF_WIDTH+width/2,Math.min(HALF_WIDTH-width/2,next.o));c.speed=Math.max(0,q.vx*next.nz-q.vz*next.nx);c.lateralVelocity=q.vx*next.nx+q.vz*next.nz;c.impactRate=q.yawRate;if(impact>.1){c.contactTime=.8;c.cooldown=1.5;}}
 collide(q:ContactState,length:number,mass=1500){let hit=0;const player=project(q.x,q.z);for(const c of this.slots){if(!c.model||!c.entry||Math.abs(c.s-player.s)>12||Math.abs(c.o-player.o)>5)continue;const b=this.bounds.get(c.entry.id);if(!b)continue;const npc=this.contactState(c),x=npc.x,z=npc.z;const impact=resolveTrafficContact(q,length,1.85,npc,b.length,b.width,c.speed,npc,mass,this.mass(c));if(impact>0||npc.x!==x||npc.z!==z)this.applyContact(c,npc,b.width,impact);hit=Math.max(hit,impact);}return hit;}
 private collideFleet(){for(let i=0;i<this.slots.length;i++){const a=this.slots[i];if(!a.model||!a.entry)continue;const da=this.bounds.get(a.entry.id)??fallbackBounds;for(let j=i+1;j<this.slots.length;j++){const b=this.slots[j];if(!b.model||!b.entry||Math.abs(a.s-b.s)>12||Math.abs(a.o-b.o)>4)continue;const db=this.bounds.get(b.entry.id)??fallbackBounds,qa=this.contactState(a),qb=this.contactState(b),x=qa.x,z=qa.z;const hit=resolveTrafficContact(qa,da.length,da.width,qb,db.length,db.width,b.speed,qb,this.mass(a),this.mass(b));if(hit>0||qa.x!==x||qa.z!==z){this.applyContact(a,qa,da.width,hit);this.applyContact(b,qb,db.width,hit);}}}}

 update(s:number,dt:number,player?:TrafficObstacle,staticObstacles:readonly TrafficObstacle[]=noObstacles){
  if(!Number.isFinite(s))return;this.attachBudget=1;
  const reset=!Number.isFinite(this.center)||Math.abs(s-this.center)>700;this.center=s;
  this.slots.forEach((c,i)=>{
   if(reset){c.s=s-100+(i+.5)*620/this.slots.length;c.lane=i%3;this.spawn(c);}
   if(!reset&&c.s<s-120){c.s+=Math.ceil((s-120-c.s)/650)*650;this.spawn(c);}
   else if(!reset&&c.s>s+530){c.s-=Math.ceil((c.s-s-530)/650)*650;this.spawn(c);}
   if(Math.abs(c.s-s)>240)this.release(c);
  });
  const dimensions=(c:Slot)=>this.bounds.get(c.entry?.id??'')??fallbackBounds;
  const obstacle=(c:Slot):TrafficObstacle=>{const b=c.obstacle??(c.obstacle={s:0,o:0,speed:0,length:0,width:0});const d=dimensions(c);b.s=c.s;b.o=c.o;b.speed=c.speed;b.lateralSpeed=c.lateralVelocity??0;b.target=LANES[c.target];b.length=d.length;b.width=d.width;return b;};
  this.spatial.clear();this.candidates=0;this.queries=0;for(const b of this.slots)if(b.model)this.spatial.add(obstacle(b));if(player)this.spatial.add(player);for(const b of staticObstacles)this.spatial.add(b);
  for(const c of this.slots){
   if(!c.entry)continue;
   const others=this.others;if(this.spatialEnabled){this.spatial.query(c.s,c.speed,dimensions(c).length,others,c.obstacle);}else{others.length=0;for(const b of this.slots)if(b!==c&&b.model)others.push(obstacle(b));if(player)others.push(player);others.push(...staticObstacles);}this.candidates+=others.length;this.queries++;
   const d=dimensions(c);
   if(!c.model&&Math.abs(c.s-s)<=240&&others.some(b=>Math.abs(b.s-c.s)<(b.length+d.length)/2+4&&Math.abs(b.o-c.o)<(b.width+d.width)/2+.4)){c.s+=c.speed*Math.min(.1,Math.max(0,dt));continue;}
   const previousS=c.s,previousO=c.o;c.planIn=(c.planIn??0)-Math.min(.1,Math.max(0,dt));const plan=c.planIn<=0;if(plan)c.planIn+=.1;driveTraffic(c,d.length,d.width,others,dt,plan);c.o=Math.max(-HALF_WIDTH+d.width/2,Math.min(HALF_WIDTH-d.width/2,c.o));
   c.wheelDistance=(c.wheelDistance??0)+Math.hypot(c.s-previousS,c.o-previousO);const hadModel=!!c.model;if(Math.abs(c.s-s)<=240)this.attach(c);
   if(c.model){if(this.spatialEnabled){const b=obstacle(c);if(!hadModel)this.spatial.add(b);}const nextO=c.o+(c.o-previousO)/Math.max(.1,c.speed*Math.max(.001,dt));const p=trafficPose(c.s,c.lane,c.o,nextO);c.model.position.set(p.x,p.y,p.z);c.impactRate=((c.impactRate??0)-(c.impactYaw??0)*5*dt)*Math.exp(-3*dt);c.impactYaw=Math.max(-.65,Math.min(.65,(c.impactYaw??0)+c.impactRate*dt));c.model.rotation.y=p.yaw+c.impactYaw;if((c.lod??3)<2)animateTrafficWheels(c.model,c.wheelDistance??0,Math.max(-.25,Math.min(.25,Math.atan2(c.o-previousO,Math.max(.01,c.s-previousS)))));}
  }
  this.collideFleet();for(const c of this.slots)if(c.model){const p=trafficPose(c.s,c.lane,c.o,c.o+(c.lateralVelocity??0)/Math.max(1,c.speed));c.model.position.set(p.x,p.y,p.z);c.model.rotation.y=p.yaw+(c.impactYaw??0);}
  this.instanceModels.length=0;for(const c of this.slots)if(c.model)this.instanceModels.push(c.model);this.instancing.update(this.instanceModels);this.collectRetired();
 }
}
