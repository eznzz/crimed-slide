import * as T from 'three';
import {partitionPopupGeometry} from './PopupGeometry';
// Opt-in static pose preview before CG translation; never alters normal binding.
export function previewStockPopup(holder:T.Group,car:string,angle:number){
 if(!['stock-ae86','stock-fc3s'].includes(car)||!Number.isFinite(angle)||angle===0)return false;
 holder.updateWorldMatrix(true,true);
 const ae=car==='stock-ae86',meshes:T.Mesh[]=[];
 holder.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)&&(ae?/^Object_(60|61|63|64)(?:_\d+)?$/.test(o.name):/frontkit/i.test(o.name)&&/097|098|100/.test(o.name)&&/^(FCMAT_Lights_150|light_glass|FCMAT_Details_MAT_237)$/.test(o.material.name)))meshes.push(o);});
 if(meshes.length!==(ae?4:3))return false;
 const pending:{mesh:T.Mesh;fixed:T.BufferGeometry;moving:T.BufferGeometry[]}[]=[];
 const cleanup=()=>{for(const p of pending){p.fixed.dispose();for(const g of p.moving)g.dispose();}};
 for(const mesh of meshes){let fixed=mesh.geometry;const moving:T.BufferGeometry[]=[];
 for(const side of [-1,1]){const x=ae?[.36,.63]:[.39,.71],z=ae?[-2.01,-1.76]:[-2,-1.68],region=new T.Box3(new T.Vector3(side<0?-x[1]:x[0],.45,z[0]),new T.Vector3(side<0?-x[0]:x[1],.74,z[1]));const r=partitionPopupGeometry(fixed,mesh.matrixWorld,region,!ae);if(!r){if(fixed!==mesh.geometry)fixed.dispose();moving.forEach(g=>g.dispose());cleanup();return false;}if(fixed!==mesh.geometry)fixed.dispose();fixed=r.fixed;
 const pivot=new T.Vector3(side*(ae?.495:.55),ae?.64:.63,ae?-1.77:-1.70),world=new T.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z).multiply(new T.Matrix4().makeRotationX(T.MathUtils.degToRad(T.MathUtils.clamp(angle,-45,45)))).multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));r.moving.applyMatrix4(mesh.matrixWorld.clone().invert().multiply(world).multiply(mesh.matrixWorld));moving.push(r.moving);}
 pending.push({mesh,fixed,moving});}
 for(const p of pending){p.mesh.geometry=p.fixed;for(const g of p.moving){const m=new T.Mesh(g,p.mesh.material);m.name=p.mesh.name+'-popup-preview';p.mesh.add(m);}}
 return true;
}
