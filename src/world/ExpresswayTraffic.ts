import * as T from 'three';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {paintTrafficBody} from './TrafficPaint';
import {cars,importedYawCorrection} from '../vehicle/CarCatalog';
import {alignParkedVehicle} from '../vehicle/AlignParkedVehicle';
import {optimizeBody} from '../vehicle/OptimizeBody';
import {trafficFleet,chooseTraffic,type TrafficEntry} from './TrafficFleet';
import {resolveTrafficContact,type ContactState} from './TrafficContact';
import {point} from './ExpresswayProfile';
export const LANES=[-3.7,0,3.7] as const;
export function trafficPose(s:number,lane:number){const p=point(s,LANES[lane]),q=point(s+1,LANES[lane]);return {...p,yaw:Math.atan2(p.x-q.x,p.z-q.z)};}
type Slot={s:number;lane:number;speed:number;entry?:TrafficEntry;color:number;model?:T.Group};
export class ExpresswayTraffic{
 readonly root=new T.Group();private slots:Slot[]=[];private center=NaN;
 private bounds=new Map<string,{width:number;length:number}>();private beam=new T.SpotLight(0xffefd8,450,38,.42,.65,2);private loading?:Promise<void>;private templates=new Map<string,T.Group>();private variants=new Map<string,T.Group>();private pool=new Map<string,T.Group[]>();
 constructor(count=24){this.beam.visible=false;this.root.add(this.beam,this.beam.target);for(let i=0;i<count;i++)this.slots.push({s:0,lane:i%3,speed:20,color:0});}
 private release(c:Slot){if(!c.model)return;const key=c.entry!.id+':'+c.color;const list=this.pool.get(key)??[];c.model.removeFromParent();if(list.length<2)list.push(c.model);this.pool.set(key,list);c.model=undefined;}
 private spawn(c:Slot){this.release(c);c.entry=chooseTraffic(Math.random());c.color=c.entry?Math.floor(Math.random()*c.entry.colors.length):0;c.speed=c.entry?.id==='elf'?18+Math.random()*3:19+Math.random()*8;}
 private attach(c:Slot){if(c.model||!c.entry)return;const base=this.templates.get(c.entry.id);if(!base)return;const key=c.entry.id+':'+c.color;let variant=this.variants.get(key);if(!variant){variant=cloneSkeleton(base) as T.Group;paintTrafficBody(variant,c.entry.paint,c.entry.colors[c.color]);this.variants.set(key,variant);}c.model=this.pool.get(key)?.pop()??(cloneSkeleton(variant) as T.Group);this.root.add(c.model);}
 loadCivilianModels(load:(file:string)=>Promise<T.Group>){return this.loading??=this.loadTemplates(load);}
 private async loadTemplates(load:(file:string)=>Promise<T.Group>){for(const entry of trafficFleet){const car=cars.find(c=>c.id===entry.id)!;try{const model=alignParkedVehicle(await load(car.file),car.length);model.rotation.y=importedYawCorrection(car.id)+(car.id==='ae86'?0:Math.PI);const root=new T.Group();root.add(model);root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());this.bounds.set(entry.id,{width:size.x,length:size.z});for(const side of [-1,1])for(const rear of [false,true]){const lamp=new T.Mesh(new T.BoxGeometry(Math.min(.22,size.x*.13),.10,.035),new T.MeshBasicMaterial({color:rear?0xff2415:0xfff1cf}));lamp.position.set(center.x+side*size.x*.35,b.min.y+size.y*(entry.id==='elf'?.23:.43),rear?b.max.z+.015:b.min.z-.015);root.add(lamp);}optimizeBody(root);this.templates.set(entry.id,root);}catch(e){console.warn('Traffic model unavailable; slot remains empty',entry.id,e);}}}
 collide(q:ContactState,length:number){let hit=0;for(const c of this.slots){if(!c.model||!c.entry)continue;const b=this.bounds.get(c.entry.id);if(!b)continue;const p=trafficPose(c.s,c.lane);hit=Math.max(hit,resolveTrafficContact(q,length,1.85,p,b.length,b.width,c.speed));}return hit;}
 update(s:number,dt:number){if(!Number.isFinite(s))return;const reset=!Number.isFinite(this.center)||Math.abs(s-this.center)>700;this.center=s;this.slots.forEach((c,i)=>{if(reset){c.s=s-100+(i+.5)*620/this.slots.length;this.spawn(c);}c.s+=c.speed*Math.min(.1,Math.max(0,dt));if(!reset&&c.s<s-120){c.s+=Math.ceil((s-120-c.s)/650)*650;this.spawn(c);}else if(!reset&&c.s>s+530){c.s-=Math.ceil((c.s-s-530)/650)*650;this.spawn(c);}if(c.entry&&this.slots.some(other=>other!==c&&other.entry&&other.lane===c.lane&&Math.abs(other.s-c.s)<12)){if(!c.model)c.entry=undefined;}this.attach(c);if(c.model){const p=trafficPose(c.s,c.lane);c.model.position.set(p.x,p.y,p.z);c.model.rotation.y=p.yaw;}});const nearest=this.slots.filter(c=>c.model&&Math.abs(c.s-s)<55).sort((a,b)=>Math.abs(a.s-s)-Math.abs(b.s-s))[0];this.beam.visible=!!nearest;if(nearest){const p=trafficPose(nearest.s,nearest.lane),q=point(nearest.s+24,LANES[nearest.lane]);this.beam.position.set(p.x,p.y+.65,p.z);this.beam.target.position.set(q.x,q.y,q.z);}}
}
