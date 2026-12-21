import * as T from 'three';
import {cars,importedYawCorrection} from '../vehicle/CarCatalog';
import {alignParkedVehicle} from '../vehicle/AlignParkedVehicle';
import {optimizeBody} from '../vehicle/OptimizeBody';
import {trafficFleet,chooseTraffic,type TrafficEntry} from './TrafficFleet';
import {point} from './ExpresswayProfile';
export const LANES=[-3.7,0,3.7] as const;
export function trafficPose(s:number,lane:number){const p=point(s,LANES[lane]),q=point(s+1,LANES[lane]);return {...p,yaw:Math.atan2(p.x-q.x,p.z-q.z)};}
type Slot={s:number;lane:number;speed:number;entry?:TrafficEntry;color:number;model?:T.Group};
export class ExpresswayTraffic{
 readonly root=new T.Group();private slots:Slot[]=[];private center=NaN;
 private templates=new Map<string,T.Group>();private variants=new Map<string,T.Group>();private pool=new Map<string,T.Group[]>();
 constructor(count=24){for(let i=0;i<count;i++)this.slots.push({s:0,lane:i%3,speed:20,color:0});}
 private release(c:Slot){if(!c.model)return;const key=c.entry!.id+':'+c.color;const list=this.pool.get(key)??[];c.model.removeFromParent();list.push(c.model);this.pool.set(key,list);c.model=undefined;}
 private spawn(c:Slot){this.release(c);c.entry=chooseTraffic(Math.random());c.color=c.entry?Math.floor(Math.random()*c.entry.colors.length):0;c.speed=c.entry?.id==='elf'?18+Math.random()*3:19+Math.random()*8;}
 private attach(c:Slot){if(c.model||!c.entry)return;const base=this.templates.get(c.entry.id);if(!base)return;const key=c.entry.id+':'+c.color;let variant=this.variants.get(key);if(!variant){variant=base.clone(true);const entry=c.entry,materials=new Map<T.Material,T.Material>();variant.traverse(o=>{if(!(o instanceof T.Mesh))return;const paint=(m:T.Material)=>{if(!(m instanceof T.MeshStandardMaterial)||!entry.paint.some(n=>n.toLowerCase()===m.name.toLowerCase()))return m;let v=materials.get(m);if(!v){const copy=m.clone();copy.color.set(entry.colors[c.color]);v=copy;materials.set(m,v);}return v;};o.material=Array.isArray(o.material)?o.material.map(paint):paint(o.material);});this.variants.set(key,variant);}c.model=this.pool.get(key)?.pop()??variant.clone(true);this.root.add(c.model);}
 async loadCivilianModels(load:(file:string)=>Promise<T.Group>){for(const entry of trafficFleet){const car=cars.find(c=>c.id===entry.id)!;try{const model=alignParkedVehicle(await load(car.file),car.length);model.rotation.y=importedYawCorrection(car.id);const root=new T.Group();root.add(model);root.updateMatrixWorld(true);optimizeBody(root);this.templates.set(entry.id,root);}catch(e){console.warn('Traffic model unavailable; slot remains empty',entry.id,e);}}}
 update(s:number,dt:number){if(!Number.isFinite(s))return;const reset=!Number.isFinite(this.center)||Math.abs(s-this.center)>700;this.center=s;this.slots.forEach((c,i)=>{if(reset){c.s=s+35+Math.floor(i/3)*63+(i%3)*17;this.spawn(c);}c.s+=c.speed*Math.min(.1,Math.max(0,dt));if(c.s<s-120){c.s+=Math.ceil((s-120-c.s)/650)*650;this.spawn(c);}if(c.s>s+530){c.s-=Math.ceil((c.s-s-530)/650)*650;this.spawn(c);}this.attach(c);if(c.model){const p=trafficPose(c.s,c.lane);c.model.position.set(p.x,p.y,p.z);c.model.rotation.y=p.yaw;}});}
}
