import {prepareTrafficWheels,animateTrafficWheels} from './TrafficWheels';
import * as T from 'three';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';


import {alignParkedVehicle} from '../vehicle/AlignParkedVehicle';
import {setEconomyMaterials} from '../vehicle/OptimizeBody';
import {paintTrafficBody,trafficPaintSource} from './TrafficPaint';
import {trafficFleet,chooseTraffic,chooseTrafficColor,chooseTownAceColor,type TrafficEntry} from './TrafficFleet';
import {resolveTrafficContact,type ContactState} from './TrafficContact';
import {point,project,HALF_WIDTH} from './ExpresswayProfile';
import {LANES,driveTraffic,type TrafficDriver,type TrafficObstacle} from './TrafficAI';
export {LANES} from './TrafficAI';
export function trafficPose(s:number,lane:number,o:number=LANES[lane],nextO:number=o){const p=point(s,o),q=point(s+1,nextO);return {...p,yaw:Math.atan2(p.x-q.x,p.z-q.z)};}
type Slot=TrafficDriver&{entry?:TrafficEntry;color:number;model?:T.Group;lod?:number;planIn?:number;obstacle?:TrafficObstacle;wheelDistance?:number; impactYaw?:number; impactRate?:number};
const fallbackBounds={length:4.8,width:1.9};
const masses:Readonly<Record<string,number>>={"gto":1710,"impreza":1500,"aristo":1680,"townace":1300,"npr":4200};
const noObstacles:readonly TrafficObstacle[]=[];
export class ExpresswayTraffic{
 readonly root=new T.Group();private slots:Slot[]=[];private center=NaN;
 private bounds=new Map<string,{width:number;length:number}>();private beam=new T.SpotLight(0xffefd8,450,38,.42,.65,2);private loading?:Promise<void>;private templates=new Map<string,T.Group>();private variants=new Map<string,T.Group>();private pool=new Map<string,T.Group[]>();private attachBudget=1;private pooledCount=0;private poolHits=0;private poolMisses=0;private droppedModels=0;private others:TrafficObstacle[]=[];private candidates=0;private queries=0;
 private retiredMaterials=new Set<T.Material>();private disposedMaterials=0;
 private retireVariant(root:T.Group){root.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(trafficPaintSource.has(m))this.retiredMaterials.add(m);});}
 private collectRetired(){for(const m of this.retiredMaterials){m.dispose();this.disposedMaterials++;}this.retiredMaterials.clear();}
 visitShadowModels(visit:(model:T.Group)=>void){for(const c of this.slots)if(c.model)visit(c.model);}
 visitShadows(visit:(x:number,z:number,yaw:number,width:number,length:number)=>void){for(const c of this.slots)if(c.model&&c.entry)visit(c.model.position.x,c.model.position.z,c.model.rotation.y,this.bounds.get(c.entry.id)?.width??1.8,c.entry.length);}
 stats(){let pooled=0,active=0;const lod=[0];for(const list of this.pool.values())pooled+=list.length;for(const slot of this.slots)if(slot.model){active++;if(slot.lod!==undefined)lod[slot.lod]++;}return {active,pooled,lod,poolHits:this.poolHits,poolMisses:this.poolMisses,droppedModels:this.droppedModels,disposedMaterials:this.disposedMaterials,meanCandidates:this.queries?this.candidates/this.queries:0,variants:this.variants.size,templates:this.templates.size};}
 private lampAnchors:Record<string,number[][]>={gto:[[.591,.380,-2.035],[.538,.714,2.134]],impreza:[[.539,.626,-1.956],[.691,.848,1.970]],aristo:[[.72,.62,-2.20],[.73,.69,2.20]],npr:[[.765,.785,-2.799],[.735,.585,2.581]],townace:[[.665,.853,-1.946],[.655,1.49,1.96]]};
 private optics=new WeakMap<T.Group,T.Group>();private groundBeamMaterial?:T.MeshBasicMaterial;
 private glowTexture?:T.DataTexture;private beamTexture?:T.DataTexture;private beamGeometry=new T.PlaneGeometry(1,1);
 private readonly glintView=new T.Vector3();private readonly glintWorld=new T.Vector3();private readonly glintNormal=new T.Vector3();private readonly glintRotation=new T.Quaternion();
 private bindOptics(model:T.Group,id:string){
 const anchors=this.lampAnchors;
 if(!this.glowTexture){const n=64,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2)),i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*Math.exp(-5*r*r)*Math.max(0,1-r*r));}this.glowTexture=new T.DataTexture(data,n,n);this.glowTexture.needsUpdate=true;this.glowTexture.magFilter=T.LinearFilter;this.glowTexture.minFilter=T.LinearFilter;}
 const group=new T.Group();group.name='npc-optical-glints';const pair=anchors[id];if(pair)for(let end=0;end<2;end++){const [x,y,z]=pair[end];for(const side of [-1,1]){const material=new T.SpriteMaterial({map:this.glowTexture,color:end?new T.Color(0xff1910).multiplyScalar(2):0xffffff,opacity:end?.82:.88,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false});const sprite=new T.Sprite(material);// UV-calibrated lamps use a smaller surface clearance than approximate legacy anchors.
 const clearance=(id==='townace'||id==='npr')?.015:.045;sprite.position.set(side*x,y,z+(end?clearance:-clearance));sprite.scale.set(end?(id==='townace'?.15:id==='npr'?.22:.29):.34,end?(id==='townace'?.38:id==='npr'?.12:.20):.23,1);sprite.onBeforeRender=(_renderer,_scene,camera)=>{sprite.getWorldPosition(this.glintWorld);camera.getWorldPosition(this.glintView).sub(this.glintWorld).normalize();model.getWorldQuaternion(this.glintRotation);this.glintNormal.set(0,0,end?1:-1).applyQuaternion(this.glintRotation);const facing=T.MathUtils.smoothstep(this.glintView.dot(this.glintNormal),.05,.65);material.opacity=(end?.82:.88)*facing;};group.add(sprite);}}
 if(pair){if(!this.beamTexture){const n=128,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const t=(y+.5)/n,u=Math.abs((x+.5)/n*2-1),width=.14+.78*t;const fade=Math.sin(Math.PI*t)*Math.exp(-1.5*t);const i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*fade*Math.exp(-4*(u/width)**2)*Math.max(0,1-u/width));}this.beamTexture=new T.DataTexture(data,n,n);this.beamTexture.needsUpdate=true;this.beamTexture.minFilter=T.LinearFilter;this.beamTexture.magFilter=T.LinearFilter;}
 const [x,,z]=pair[0];for(const side of [-1,1]){const m=this.groundBeamMaterial??=new T.MeshBasicMaterial({map:this.beamTexture,color:0xfff3df,opacity:.48,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});const beam=new T.Mesh(this.beamGeometry,m);beam.name='npc-headlight-ground-beam';beam.rotation.x=-Math.PI/2;beam.scale.set(3.2,16,1);beam.position.set(side*x,.035,z-8);group.add(beam);}}
 model.add(group);this.optics.set(model,group);return group;
 }
 constructor(count=12,private npcLights=false){this.beam.visible=npcLights;this.beam.intensity=0;this.root.add(this.beam,this.beam.target);for(let i=0;i<count;i++)this.slots.push({s:0,lane:i%3,speed:20,desired:20,o:LANES[i%3],target:i%3,cooldown:0,mode:'CRUISE',color:0});}
 private variantKey(id:string,color:number,lod:number){return id+':'+((id==='gto'||id==='aristo'||id==='impreza'||id==='townace')?color:0)+':'+lod;}
 private release(c:Slot){if(!c.model)return;const key=this.variantKey(c.entry!.id,c.color,c.lod!);let list=this.pool.get(key);c.model.removeFromParent();if((list?.length??0)<2&&this.pooledCount<12){if(!list){list=[];this.pool.set(key,list);}list.push(c.model);this.pooledCount++;}else{this.droppedModels++;const optics=this.optics.get(c.model);if(optics)for(const o of optics.children)if(o instanceof T.Sprite)o.material.dispose();}c.model=undefined;}
 private spawn(c:Slot){this.release(c);c.entry=chooseTraffic(Math.random());c.color=c.entry?.id==='townace'?chooseTownAceColor(Math.random()):(c.entry?.id==='gto'||c.entry?.id==='aristo'||c.entry?.id==='impreza')?chooseTrafficColor(Math.random()):0;c.speed=19+Math.random()*8;c.desired=c.speed;c.target=c.lane;c.o=LANES[c.lane];c.cooldown=0;c.planIn=Math.random()*.1;c.lod=undefined;c.mode='CRUISE';c.wheelDistance=0;c.lateralVelocity=0;c.acceleration=0;c.contactTime=0;c.impactYaw=0;c.impactRate=0;}
 private attach(c:Slot){if(!c.entry)return;const id=c.entry.id,level=0;if(!this.templates.has(id+':0'))return;if(c.model&&c.lod===level)return;if(this.attachBudget<=0)return;if(c.model)this.release(c);let active=0;for(const slot of this.slots)if(slot.model)active++;if(active>=8)return;const base=this.templates.get(c.entry.id+':'+level)!;c.lod=level;const key=this.variantKey(id,c.color,level);const cached=this.pool.get(key);if(cached?.length){c.model=cached.pop()!;this.pooledCount--;this.poolHits++;if(!cached.length)this.pool.delete(key);this.attachBudget--;this.root.add(c.model);return;}this.poolMisses++;let variant=this.variants.get(key);if(!variant){variant=(id==='gto'||id==='aristo'||id==='impreza'||id==='townace')?cloneSkeleton(base) as T.Group:base;if(id==='gto'||id==='aristo'||id==='impreza'||id==='townace')paintTrafficBody(variant,c.entry.paint,c.entry.colors[c.color],id==='townace'?o=>/^Object_51(?:_\d+)?$/i.test(o.name)||/^Object_28(?:_\d+)?$/i.test(o.geometry.name):undefined);this.variants.set(key,variant);}else{this.variants.delete(key);this.variants.set(key,variant);}while(this.variants.size>24){let evicted=false;for(const [old,v] of this.variants){if(old===key||this.pool.has(old)||this.slots.some(slot=>slot.model&&slot.entry&&this.variantKey(slot.entry.id,slot.color,slot.lod!)===old))continue;this.variants.delete(old);this.retireVariant(v);evicted=true;break;}if(!evicted)break;}c.model=cloneSkeleton(variant) as T.Group;this.attachBudget--;this.root.add(c.model);}
 async warmTemplates(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,progress:(done:number,total:number)=>void,warmPipeline?:()=>Promise<void>){
 const entries=trafficFleet.flatMap(entry=>this.templates.has(entry.id+':0')?Array.from({length:entry.id==='npr'?1:entry.colors.length},(_,color)=>({entry,color})):[]);
 let done=0;for(const {entry,color} of entries){const id=entry.id,key=this.variantKey(id,color,0),base=this.templates.get(id+':0')!;let variant=this.variants.get(key);
 if(!variant){variant=id==='npr'?base:cloneSkeleton(base) as T.Group;if(id!=='npr')paintTrafficBody(variant,entry.paint,entry.colors[color],id==='townace'?o=>/^Object_51(?:_\d+)?$/i.test(o.name)||/^Object_28(?:_\d+)?$/i.test(o.geometry.name):undefined);this.variants.set(key,variant);}
 const copy=cloneSkeleton(variant) as T.Group;const p=point(this.center+18,0);copy.position.set(p.x,p.y,p.z);this.bindOptics(copy,id);const culling=new Map<T.Object3D,boolean>();copy.traverse(o=>{culling.set(o,o.frustumCulled);o.frustumCulled=false;});scene.add(copy);
 try{await renderer.compileAsync(copy,camera,scene);copy.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Sprite)for(const m of Array.isArray(o.material)?o.material:[o.material])for(const value of Object.values(m))if(value instanceof T.Texture)renderer.initTexture(value);});if(warmPipeline)await warmPipeline();renderer.render(scene,camera);}
 finally{scene.remove(copy);for(const [o,value] of culling)o.frustumCulled=value;if(this.pooledCount<12){let list=this.pool.get(key);if(!list){list=[];this.pool.set(key,list);}list.push(copy);this.pooledCount++;}else{const optics=this.optics.get(copy);if(optics)for(const o of optics.children)if(o instanceof T.Sprite)o.material.dispose();}}
 progress(++done,entries.length);await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));}
 }
 loadCivilianModels(load:(file:string)=>Promise<T.Group>){return this.loading??=this.loadTemplates(load);}
 private async loadTemplates(load:(file:string)=>Promise<T.Group>){try{const response=await fetch(import.meta.env.BASE_URL+'models/npc-original-optics-report.json');if(response.ok){const report=await response.json();for(const entry of trafficFleet){const row=report.find((r:{name:string})=>r.name===entry.file.replace(/\.glb$/,''));if(entry.id==='npr'||entry.id==='townace'||!row?.symmetricCandidatePairs?.front||!row?.symmetricCandidatePairs?.rear)continue;const c=row.unverifiedLampCandidates;this.lampAnchors[entry.id]=['front','rear'].map(end=>{const l=c[end+'Left'].center,r=c[end+'Right'].center;return [(Math.abs(l[0])+Math.abs(r[0]))/2,(l[1]+r[1])/2,(l[2]+r[2])/2];});}}}catch(e){console.warn('NPC optics audit unavailable',e);}for(const level of [0]){const pending=[...trafficFleet];while(pending.length){const score=(id:string)=>{let nearest=Infinity;for(const slot of this.slots)if(slot.entry?.id===id)nearest=Math.min(nearest,Math.abs(slot.s-this.center));return nearest;};pending.sort((a,b)=>score(a.id)-score(b.id));const entry=pending.shift()!;while(typeof document!=='undefined'&&document.hidden)await new Promise<void>(resolve=>setTimeout(resolve,250));const car=entry;try{const loaded=await load(car.file.replace(/\.glb$/,'-npc-lod'+level+'.glb'));let calibrated=false;loaded.traverse(o=>{if(o.userData.npcCalibrated)calibrated=true;});const model=calibrated?loaded:alignParkedVehicle(loaded,car.length);if(!calibrated)model.rotation.y=['gto','impreza'].includes(car.id)?0:Math.PI;const root=new T.Group();root.add(model);root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());if(!this.bounds.has(entry.id))this.bounds.set(entry.id,{width:size.x,length:car.length});if(level<2&&!calibrated){const count=prepareTrafficWheels(root,entry.id);console.info('NPC wheel calibration',entry.id,level,count);if(count<4)console.warn('NPC wheel geometry requires separation',entry.id,level,count);}setEconomyMaterials(root,true);this.templates.set(entry.id+':'+level,root);await new Promise<void>(resolve=>setTimeout(resolve,80));}catch(e){console.warn('Traffic model unavailable; slot remains empty',entry.id,e);}}}}
 private mass(c:Slot){return masses[c.entry?.id??'']??1500;}
 private contactState(c:Slot):ContactState{const p=trafficPose(c.s,c.lane,c.o),loc=project(p.x,p.z);return {x:p.x,z:p.z,yaw:p.yaw+(c.impactYaw??0),vx:loc.nz*c.speed+loc.nx*(c.lateralVelocity??0),vz:-loc.nx*c.speed+loc.nz*(c.lateralVelocity??0),yawRate:c.impactRate??0};}
 private applyContact(c:Slot,q:ContactState,width:number,impact:number){const next=project(q.x,q.z);c.s=next.s;c.o=Math.max(-HALF_WIDTH+width/2,Math.min(HALF_WIDTH-width/2,next.o));c.speed=Math.max(0,q.vx*next.nz-q.vz*next.nx);c.lateralVelocity=q.vx*next.nx+q.vz*next.nz;c.impactRate=q.yawRate;if(impact>.1){c.contactTime=.8;c.cooldown=1.5;}}
 collide(q:ContactState,length:number,mass=1500){let hit=0;const player=project(q.x,q.z);for(const c of this.slots){if(!c.model||!c.entry||Math.abs(c.s-player.s)>12||Math.abs(c.o-player.o)>5)continue;const b=this.bounds.get(c.entry.id);if(!b)continue;const npc=this.contactState(c),x=npc.x,z=npc.z;const impact=resolveTrafficContact(q,length,1.85,npc,b.length,b.width,c.speed,npc,mass,this.mass(c));if(impact>0||npc.x!==x||npc.z!==z)this.applyContact(c,npc,b.width,impact);hit=Math.max(hit,impact);}return hit;}
 private collideFleet(){for(let i=0;i<this.slots.length;i++){const a=this.slots[i];if(!a.model||!a.entry)continue;const da=this.bounds.get(a.entry.id)??fallbackBounds;for(let j=i+1;j<this.slots.length;j++){const b=this.slots[j];if(!b.model||!b.entry||Math.abs(a.s-b.s)>12||Math.abs(a.o-b.o)>4)continue;const db=this.bounds.get(b.entry.id)??fallbackBounds,qa=this.contactState(a),qb=this.contactState(b),x=qa.x,z=qa.z;const hit=resolveTrafficContact(qa,da.length,da.width,qb,db.length,db.width,b.speed,qb,this.mass(a),this.mass(b));if(hit>0||qa.x!==x||qa.z!==z){this.applyContact(a,qa,da.width,hit);this.applyContact(b,qb,db.width,hit);}}}}

 private updateLights(){
 for(const c of this.slots)if(c.model&&c.entry&&!this.optics.has(c.model))this.bindOptics(c.model,c.entry.id);
 }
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
  this.candidates=0;this.queries=0;
  for(const c of this.slots){
   if(!c.entry)continue;
   const others=this.others;{others.length=0;for(const b of this.slots)if(b!==c&&b.model)others.push(obstacle(b));if(player)others.push(player);others.push(...staticObstacles);}this.candidates+=others.length;this.queries++;
   const d=dimensions(c);
   if(!c.model&&Math.abs(c.s-s)<=240&&others.some(b=>Math.abs(b.s-c.s)<(b.length+d.length)/2+4&&Math.abs(b.o-c.o)<(b.width+d.width)/2+.4)){c.s+=c.speed*Math.min(.1,Math.max(0,dt));continue;}
   const previousS=c.s,previousO=c.o;c.planIn=(c.planIn??0)-Math.min(.1,Math.max(0,dt));const plan=c.planIn<=0;if(plan)c.planIn+=.1;driveTraffic(c,d.length,d.width,others,dt,plan);c.o=Math.max(-HALF_WIDTH+d.width/2,Math.min(HALF_WIDTH-d.width/2,c.o));
   c.wheelDistance=(c.wheelDistance??0)+Math.hypot(c.s-previousS,c.o-previousO);if(Math.abs(c.s-s)<=240)this.attach(c);
   if(c.model){c.impactRate=((c.impactRate??0)-(c.impactYaw??0)*5*dt)*Math.exp(-3*dt);c.impactYaw=Math.max(-.65,Math.min(.65,(c.impactYaw??0)+c.impactRate*dt));if((c.lod??3)<2)animateTrafficWheels(c.model,c.wheelDistance??0,Math.max(-.25,Math.min(.25,Math.atan2(c.o-previousO,Math.max(.01,c.s-previousS)))));}
  }
  this.collideFleet();for(const c of this.slots)if(c.model){const p=trafficPose(c.s,c.lane,c.o,c.o+(c.lateralVelocity??0)/Math.max(1,c.speed));c.model.position.set(p.x,p.y,p.z);c.model.rotation.y=p.yaw+(c.impactYaw??0);}
  this.updateLights();this.collectRetired();
 }
}
