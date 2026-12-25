import * as T from 'three';
import {partitionPopupGeometry} from './PopupGeometry';
// Source aligned ground-relative coordinates, before CG shift.
export function prepareStockAE86Popup(holder:T.Group){
 holder.updateWorldMatrix(true,true);
 const meshes:T.Mesh[]=[];holder.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)&&/^Object_(60|61|63|64)(?:_\d+)?$/.test(o.name))meshes.push(o);});
 if(meshes.length!==4)return false;
 const paint:T.Mesh[]=[];holder.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)&&/^Object_62(?:_\d+)?$/.test(o.name)&&/Carpaint/i.test(o.material.name))paint.push(o);});if(paint.length!==1)return false;meshes.push(paint[0]);
 const pending:{mesh:T.Mesh;fixed:T.BufferGeometry;moving:T.BufferGeometry[]}[]=[];
 const cleanup=()=>{for(const p of pending){p.fixed.dispose();p.moving.forEach(g=>g.dispose());}};
 for(const mesh of meshes){let fixed=mesh.geometry;const moving:T.BufferGeometry[]=[];
 for(const side of [-1,1]){const lid=mesh===paint[0];const region=lid?new T.Box3(new T.Vector3(side<0?-.628:.3615,.642,-1.981),new T.Vector3(side<0?-.3615:.628,.7542,-1.783)):new T.Box3(new T.Vector3(side<0?-.63:.36,.45,-2.01),new T.Vector3(side<0?-.36:.63,.74,-1.76));const r=partitionPopupGeometry(fixed,mesh.matrixWorld,region,false,true,lid);if(!r){if(fixed!==mesh.geometry)fixed.dispose();moving.forEach(g=>g.dispose());cleanup();return false;}if(fixed!==mesh.geometry)fixed.dispose();fixed=r.fixed;moving.push(r.moving);}
 pending.push({mesh,fixed,moving});}
 const pivots=[-1,1].map(side=>{const p=new T.Group();p.name='stock-ae86-popup-hinge-'+side; p.position.copy(holder.worldToLocal(new T.Vector3(side*.495,.64,-1.77)));holder.add(p);return p;});
 holder.updateWorldMatrix(true,true);
 for(const p of pending){for(let i=0;i<2;i++){const g=p.moving[i];g.applyMatrix4(pivots[i].matrixWorld.clone().invert().multiply(p.mesh.matrixWorld));const m=new T.Mesh(g,p.mesh.material);m.name=p.mesh.name+'-popup-moving';pivots[i].add(m);}if(p.fixed.getAttribute('position').count)p.mesh.geometry=p.fixed;else{p.fixed.dispose();p.mesh.removeFromParent();}}
 return true;
}
