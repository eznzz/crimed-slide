import {prepareStockFC3SPopup} from './StockFC3SPopup';
import {prepareTrafficWheels} from '../world/TrafficWheels';
import {prepareSpiritRMaterials} from './SpiritRMaterials';
import {fitWheel} from './FitWheel';
import {prepareStockAE86Popup} from './StockAE86Popup';
import {previewStockPopup} from './StockPopupPreview';
import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {alignParkedVehicle} from './AlignParkedVehicle';
import type {VehicleRig} from './VehicleRig';
import type {WheelId,WheelMount} from './VehicleSpec';
import {isFwd,importedYawCorrection,type CarProfile} from './CarCatalog';
const ids:WheelId[]=['FL','FR','RL','RR'];
function quadrant(x:number,z:number,mid:number):WheelId{return z<mid?(x<0?'FL':'FR'):(x<0?'RL':'RR');}
function parts(mesh:T.Mesh,mid:number){
 const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);
 const p=g.getAttribute('position'),bins=new Map<WheelId,number[]>();
 for(let i=0;i<p.count;i+=3){const id=quadrant((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,mid);const list=bins.get(id)??[];list.push(i,i+1,i+2);bins.set(id,list);}
 const result=new Map<WheelId,T.BufferGeometry>();
 for(const [id,list] of bins){const out=new T.BufferGeometry();for(const name of Object.keys(g.attributes)){const a=g.getAttribute(name),values:number[]=[];for(const i of list)for(let k=0;k<a.itemSize;k++)values.push(a.getComponent(i,k));out.setAttribute(name,new T.Float32BufferAttribute(values,a.itemSize));}const compact=mergeVertices(out,1e-6);out.dispose();compact.computeBoundingBox();result.set(id,compact);}
 g.dispose();return result;
}
export function bindImportedVehicle(model:T.Group,rig:VehicleRig,car:CarProfile){
 if(car.id==='stock-fd')prepareSpiritRMaterials(model);
 const holder=alignParkedVehicle(model,car.length);holder.name='player-aligned-import';holder.rotation.y=importedYawCorrection(car.id);
 holder.updateMatrixWorld(true);
 if(car.id.startsWith('stock-')){
  // Geometrically split a multi-wheel mesh by actual tire islands rather than relying on mesh names.
  const groups=new Map<WheelId,T.Mesh[]>();
  // Silvia S13 stores both tires on each side inside one GLB mesh. Split along the
  // vehicle's longitudinal midplane before assigning independently rotating wheels.
  if(car.id==='stock-s13'||car.id==='stock-fc3s'){
   const source:T.Mesh[]=[];holder.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)&&(car.id==='stock-fc3s'?/^tire$/i.test(o.material.name):/^(tire|Material\.001)$/i.test(o.material.name)))source.push(o);});
   const mid=new T.Box3().setFromObject(holder,true).getCenter(new T.Vector3()).z;
   for(const mesh of source){mesh.updateWorldMatrix(true,false);const quadrants=parts(mesh,mid);if(quadrants.size<2)continue;
    mesh.removeFromParent();for(const [id,g] of quadrants){const wheel=new T.Mesh(g,mesh.material);wheel.name=car.id+'-'+(/^tire$/i.test(mesh.material instanceof T.Material?mesh.material.name:'')?'tire':'wheel-part')+'-'+id;holder.add(wheel);}
   }
  }
  const allMeshes:T.Mesh[]=[];holder.traverse(o=>{if(o instanceof T.Mesh)allMeshes.push(o);});
  const bounds=new T.Box3().setFromObject(holder,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  const wheelPattern=/wheel|tyre|tire|rim|rubber|tread|disc|disk|hub|rotor/i;
  const bodyPattern=/arch|fender|mudguard|wheel.?well|bumper|chassis|suspension|underbody|door|bonnet|hood|body|exhaust|caliper|brake.?cal/i;
  const sorted=allMeshes.map(mesh=>{const box=new T.Box3().setFromObject(mesh,true),sz=box.getSize(new T.Vector3()),p=box.getCenter(new T.Vector3());
    const name=mesh.name+' '+(Array.isArray(mesh.material)?mesh.material.map(m=>m.name).join(' '):mesh.material.name);
    const good=sz.y>.2&&sz.y<Math.min(1.05,size.y*.75)&&sz.z>.2&&sz.z<Math.min(1.05,size.z*.3)&&sz.x<.9&&Math.abs(p.x-center.x)>size.x*.20&&p.y<bounds.min.y+size.y*.48&&Math.abs(p.z-center.z)>size.z*.14;
    const exactTire=car.id==='stock-ae86'&&/^Object_(4|22|24|68)(?:_\d+)?$/i.test(mesh.name)&&!Array.isArray(mesh.material)&&mesh.material.name==='Material'||car.id==='stock-fc3s'&&!Array.isArray(mesh.material)&&mesh.material.name==='tire';
    const score=(exactTire?16:wheelPattern.test(name)?8:0)+(good?4:0)-(bodyPattern.test(name)?50:0)+Math.min(.5,sz.y);
    return {mesh,box,sz,p,score,good,exactTire};}).filter(v=>v.good&&v.score>0);
  const mid=center.z,clusters=new Map<WheelId,typeof sorted>();
  for(const item of sorted){const id=quadrant(item.p.x,item.p.z,mid),a=clusters.get(id)??[];a.push(item);clusters.set(id,a);}
  const chosen=new Map<WheelId,{center:T.Vector3;radius:number;axis:T.Vector3;objects:T.Mesh[]}>();
  for(const id of ids){const list=clusters.get(id)??[];list.sort((a,b)=>b.score-a.score);
    const main=list[0];if(!main)throw new Error('Stock tire geometry not found: '+car.id+' '+id);
    const selected=list.filter(v=>Math.abs(v.p.z-main.p.z)<.25&&Math.abs(v.p.y-main.p.y)<.22&&(v.score>=main.score-8||((car.id==='stock-ae86'||car.id==='stock-fc3s')&&v.score>0))&&v.sz.y<=main.sz.y*1.35);
    let center=main.p.clone(),radius=Math.max(.16,Math.min(.49,Math.max(main.sz.y,main.sz.z)/2)),axis=new T.Vector3(1,0,0);
    const tire=selected.filter(v=>v.exactTire||/tyre|tire|rubber|tread/i.test(v.mesh.name+' '+(Array.isArray(v.mesh.material)?v.mesh.material.map(m=>m.name).join(' '):v.mesh.material.name))).sort((a,b)=>b.sz.y-a.sz.y)[0]??main;
    const geometry=tire.mesh.geometry.clone();geometry.applyMatrix4(tire.mesh.matrixWorld);try{const fit=fitWheel([geometry],.55);center=fit.center;radius=fit.radius;axis=fit.axis;}catch(e){console.warn('Stock wheel fit fallback',car.id,id,e);}finally{geometry.dispose();}
    chosen.set(id,{center,radius,axis,objects:selected.map(v=>v.mesh)});
  }
  const front=(chosen.get('FL')!.center.z+chosen.get('FR')!.center.z)/2,rear=(chosen.get('RL')!.center.z+chosen.get('RR')!.center.z)/2;
  const fraction=.54,cg=front+(rear-front)*(1-fraction),cgHeight=.52;
  const mounts:WheelMount[]=[],radii=new Map<WheelId,number>();
  for(const id of ids){const group=chosen.get(id)!,w=rig.wheels.get(id)!;w.axis.copy(group.axis);w.steer.position.set(group.center.x,group.center.y-cgHeight,group.center.z-cg);
    const inv=new T.Matrix4().makeTranslation(-group.center.x,-group.center.y,-group.center.z);
    for(const mesh of group.objects){mesh.updateWorldMatrix(true,false);const matrix=inv.clone().multiply(mesh.matrixWorld);mesh.removeFromParent();matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);mesh.matrixAutoUpdate=true;w.spin.add(mesh);}
    radii.set(id,group.radius);mounts.push({id,x:w.steer.position.x,y:w.steer.position.y,z:w.steer.position.z,steer:id.startsWith('F'),driven:['stock-evo6','stock-r34','stock-sti'].includes(car.id)||id.startsWith(isFwd(car.id)?'F':'R')});
  }
  const trial=typeof location!=='undefined'?new URLSearchParams(location.search).get('popupTrial'):null;if(car.id==='stock-ae86')console.info('STOCK_AE86_POPUP',prepareStockAE86Popup(holder));else if(car.id==='stock-fc3s')console.info('STOCK_FC3S_POPUP',prepareStockFC3SPopup(holder));else if(trial!==null)console.info('STOCK_POPUP_PREVIEW',car.id,previewStockPopup(holder,car.id,trial===null?30:Number(trial)));
  holder.position.y-=cgHeight;holder.position.z-=cg;rig.body.add(holder);rig.root.position.y=cgHeight;
  return {mounts,radii,cgHeight,mass:({"stock-z432":1040,"stock-ae86":940,"stock-fc3s":1250,"stock-s13":1150,"stock-nsx":1230,"stock-evo6":1360,"stock-s15":1240,"stock-r34":1560,"stock-sti":1490,"stock-m3":1655,"stock-abarth":1035,"stock-brz":1270} as Record<string,number>)[car.id]??1250,frontWeightFraction:fraction};
 }

 const candidates:{mesh:T.Mesh;tire:boolean;rim:boolean;brake:boolean}[]=[];
 holder.traverse(o=>{if(!(o instanceof T.Mesh))return;const mat=Array.isArray(o.material)?o.material[0]:o.material;const n=o.name.toLowerCase(),m=mat.name.toLowerCase();
 const rules:Partial<Record<CarProfile['id'],[RegExp,RegExp,RegExp]>>={ae86:[/thick_tire/,/changea_rim|change_brake/,/caliper|sk_brake/],rx7:[/^ext_tyres$/,/^vs_rim_|^ext_ap_disc_/,/^ext_ap_caliper$/],r34:[/^ext_tyre$/,/^ext_thread$|^tc-iii$|^ext_wheel_lip_chrome$|^tciiicenter|^tciiinm|^rotor$/,/^endless_calpers$|^endless_logo$/],gt3rs:[/^ext_tyre$/,/^ext_rim_|^rim_chrome$|^ext_disc$/ ,/^ext_wheel_brake_caliper$/]};const rule=rules[car.id];
 const tire=rule?rule[0].test(m):car.id==='s15'?/^tire(?:2)?__spec$/.test(m):/wheel.*(?:tire|tyre)/.test(n);
 const rim=rule?rule[1].test(m):car.id==='s15'?/^blitz(?:03|_bolts|_bolts_gold|_cap)$/.test(m):/wheel.*(?:ssr|vs_kf)/.test(n);
 const brake=rule?rule[2].test(m+' '+n)||rule[2].test(m):car.id==='s15'?m==='rotor':/wheel.*brake/.test(n);
 if(tire||rim||brake)candidates.push({mesh:o,tire,rim,brake});});
 const tires=candidates.filter(c=>c.tire);if(!tires.length)throw new Error('No tire geometry for '+car.id);
 const all=new T.Box3();for(const c of tires)all.union(new T.Box3().setFromObject(c.mesh,true));const mid=all.getCenter(new T.Vector3()).z;
 const boxes=new Map(ids.map(id=>[id,new T.Box3()]));const rims=new Map(ids.map(id=>[id,new T.Box3()]));
 const pending:{id:WheelId;g:T.BufferGeometry;material:T.Material|T.Material[];brake:boolean;tire:boolean}[]=[];
 for(const c of candidates){for(const [id,g] of parts(c.mesh,mid)){if(c.tire)boxes.get(id)!.union(g.boundingBox!);if(c.rim)rims.get(id)!.union(g.boundingBox!);pending.push({id,g,material:c.mesh.material,brake:c.brake,tire:c.tire});}}
 const centers=new Map<WheelId,T.Vector3>(),radii=new Map<WheelId,number>(),axes=new Map<WheelId,T.Vector3>();
 for(const id of ids){const fitted=fitWheel(pending.filter(p=>p.id===id&&p.tire).map(p=>p.g),.5);centers.set(id,fitted.center);radii.set(id,fitted.radius);axes.set(id,fitted.axis);}
 const front=(centers.get('FL')!.z+centers.get('FR')!.z)/2,rear=(centers.get('RL')!.z+centers.get('RR')!.z)/2;
 const rearEngine=car.id==='911'||car.id==='gt3rs';const fraction=rearEngine?.39:car.id==='rx7'?.50:(car.id==='r34')?.57:.54,cg=front+(rear-front)*(1-fraction),cgHeight=rearEngine?.48:.52;
 if(rear-front<1.8||rear-front>3.2)throw new Error('Invalid wheelbase');
 for(const c of candidates)c.mesh.removeFromParent();
 holder.position.y-=cgHeight;holder.position.z-=cg;rig.body.add(holder);rig.root.position.y=cgHeight;
 const mounts:WheelMount[]=ids.map(id=>{const p=centers.get(id)!.clone();p.y-=cgHeight;p.z-=cg;const w=rig.wheels.get(id)!;w.steer.position.copy(p);w.axis.copy(axes.get(id)!);return {id,x:p.x,y:p.y,z:p.z,steer:id.startsWith('F'),driven:car.id==='r34'||id.startsWith(isFwd(car.id)?'F':'R')};});
 for(const part of pending){const p=centers.get(part.id)!;part.g.translate(-p.x,-p.y,-p.z);part.g.computeBoundingSphere();const w=rig.wheels.get(part.id)!;(part.brake?w.steer:w.spin).add(new T.Mesh(part.g,part.material));}
 return {mounts,radii,cgHeight,mass:({ae86:970,rx7:1300,r34:1560,gt3rs:1450,911:1320,s15:1240} as Record<string,number>)[car.id]??1220,frontWeightFraction:fraction};
}
