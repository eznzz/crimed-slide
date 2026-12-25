import * as T from 'three';
import {partitionPopupGeometry} from './PopupGeometry';
// Source aligned ground-relative coordinates, before CG shift.
export function prepareStockFC3SPopup(holder:T.Group){
 holder.updateWorldMatrix(true,true);
 const meshes:T.Mesh[]=[];holder.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)&&/frontkit/i.test(o.name)&&/097|098|100/.test(o.name)&&/^(FCMAT_Lights_150|light_glass|FCMAT_Details_MAT_237)$/.test(o.material.name))meshes.push(o);});
 if(meshes.length!==3)return false;
 const pending:{mesh:T.Mesh;fixed:T.BufferGeometry;moving:T.BufferGeometry[]}[]=[];
 const cleanup=()=>{for(const p of pending){p.fixed.dispose();p.moving.forEach(g=>g.dispose());}};
 for(const mesh of meshes){let fixed=mesh.geometry;const moving:T.BufferGeometry[]=[];
 for(const side of [-1,1]){const region=new T.Box3(new T.Vector3(side<0?-.71:.39,.45,-2),new T.Vector3(side<0?-.39:.71,.74,-1.68));const r=partitionPopupGeometry(fixed,mesh.matrixWorld,region,true);if(!r){if(fixed!==mesh.geometry)fixed.dispose();moving.forEach(g=>g.dispose());cleanup();return false;}if(fixed!==mesh.geometry)fixed.dispose();fixed=r.fixed;moving.push(r.moving);}
 pending.push({mesh,fixed,moving});}
 const pivots=[-1,1].map(side=>{const p=new T.Group();p.name='stock-fc3s-popup-hinge-'+side; p.position.copy(holder.worldToLocal(new T.Vector3(side*.55,.63,-1.70)));holder.add(p);return p;});
 holder.updateWorldMatrix(true,true);
 for(const p of pending){for(let i=0;i<2;i++){const g=p.moving[i];g.applyMatrix4(pivots[i].matrixWorld.clone().invert().multiply(p.mesh.matrixWorld));const m=new T.Mesh(g,p.mesh.material);m.name=p.mesh.name+'-popup-moving';pivots[i].add(m);}if(p.fixed.getAttribute('position').count)p.mesh.geometry=p.fixed;else{p.fixed.dispose();p.mesh.removeFromParent();}}
 return true;
}
