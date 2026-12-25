import * as T from 'three';
export function localMeshBounds(body:T.Object3D){
 body.updateWorldMatrix(true,true);
 const inverse=body.matrixWorld.clone().invert(),result=new T.Box3(),matrix=new T.Matrix4(),v=new T.Vector3();
 body.traverse(o=>{if(!(o instanceof T.Mesh))return;for(let p:T.Object3D|null=o;p;p=p.parent)if(p.name==='calibration-debug')return;const pos=o.geometry.getAttribute('position');if(!pos)return;matrix.multiplyMatrices(inverse,o.matrixWorld);for(let i=0;i<pos.count;i++)result.expandByPoint(v.fromBufferAttribute(pos,i).applyMatrix4(matrix));});
 return result;
}
