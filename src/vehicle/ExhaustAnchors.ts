import * as T from 'three';
function materialsMatch(o:T.Mesh,name:string){return (Array.isArray(o.material)?o.material:[o.material]).some(m=>m.name.toLowerCase()===name);}
export type ExhaustOutlet={position:T.Vector3;diameter:number;direction:T.Vector3};
export function exhaustOutlets(body:T.Object3D,car:string):ExhaustOutlet[]{
 body.updateWorldMatrix(true,true);const inverse=body.matrixWorld.clone().invert(),bounds=new T.Box3(),candidates:T.Vector3[]=[];
 body.traverse(o=>{if(!(o instanceof T.Mesh))return;for(let p:T.Object3D|null=o;p;p=p.parent)if(p.name==='calibration-debug')return;const p=o.geometry.getAttribute('position');if(!p)return;const m=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld),v=new T.Vector3();if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox)bounds.union(o.geometry.boundingBox.clone().applyMatrix4(m));
 const named=(name:string)=>/^(exh1|exh2|exhw|exhaust|ext_exhaust|ae86mi_exhaust1|exh_hks)$/.test(name.toLowerCase());const node=/exhaust|muffler|tailpipe/.test(o.name.toLowerCase());if(car==='ae86'&&!/sk_exhaust_/i.test(o.name))return;
 const add=(start:number,count:number)=>{const index=o.geometry.index;for(let i=start;i<Math.min(start+count,index?.count??p.count);i++){v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(m);if(Number.isFinite(v.x+v.y+v.z))candidates.push(v.clone());}};
 if(car==='911'&&!materialsMatch(o,'exhaust'))return;
 if(Array.isArray(o.material)){for(const g of o.geometry.groups)if(named(o.material[g.materialIndex??0]?.name??'')||node)add(g.start,g.count);}else if(named(o.material.name)||node)add(0,o.geometry.index?.count??p.count);
 });
 if(bounds.isEmpty())return [];
 const length=bounds.max.z-bounds.min.z,low=candidates.filter(v=>v.z>bounds.max.z-Math.min(.65,length*.16)&&v.y<bounds.min.y+.65).sort((a,b)=>a.x-b.x);
 const groups:T.Vector3[][]=[];for(const v of low){const g=groups[groups.length-1];if(!g||v.x-g[g.length-1].x>.045)groups.push([v]);else g.push(v);}
 const result:ExhaustOutlet[]=[];
 for(const g of groups){let end=-Infinity;for(const v of g)end=Math.max(end,v.z);const rim=g.filter(v=>v.z>=end-.035),b=new T.Box3().setFromPoints(rim),size=b.getSize(new T.Vector3());if(rim.length<3||size.x<.025||size.y<.025||size.x>.35||size.y>.35)continue;const position=b.getCenter(new T.Vector3());position.z=end+.008;result.push({position,diameter:Math.max(.04,Math.min(.22,(size.x+size.y)/2)),direction:new T.Vector3(0,0,1)});}
 return result.slice(0,4);
}
export function exhaustAnchors(body:T.Object3D,car:string){return exhaustOutlets(body,car).map(o=>o.position);}
