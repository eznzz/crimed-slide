import * as T from 'three';
type Batch={mesh:T.InstancedMesh;parts:T.Mesh[]};
export class TrafficInstancing{
 private batches=new Map<T.BufferGeometry,Map<T.Material,Batch>>();
 private hidden:T.Mesh[]=[];
 private inverse=new T.Matrix4();
 private matrix=new T.Matrix4();
 private used=new Set<Batch>();
 constructor(private root:T.Group){}
 update(models:readonly T.Group[]){
  for(const part of this.hidden)part.visible=true;
  this.hidden.length=0;this.used.clear();
  for(const map of this.batches.values())for(const batch of map.values()){batch.parts.length=0;batch.mesh.count=0;batch.mesh.visible=false;}
  this.root.updateWorldMatrix(true,false);this.inverse.copy(this.root.matrixWorld).invert();
  for(const model of models){
   model.updateWorldMatrix(true,true);
   model.traverseVisible(o=>{
    if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh||o instanceof T.InstancedMesh||o.morphTargetInfluences||Array.isArray(o.material)||o.material.transparent||o.material.opacity!==1||o.material.alphaTest>0||o.castShadow||o.receiveShadow||o.matrixWorld.determinant()<=0)return;
    let map=this.batches.get(o.geometry);if(!map){map=new Map();this.batches.set(o.geometry,map);}
    let batch=map.get(o.material);
    if(!batch){const mesh=new T.InstancedMesh(o.geometry,o.material,8);mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.root.add(mesh);batch={mesh,parts:[]};map.set(o.material,batch);}
    batch.parts.push(o);this.used.add(batch);
   });
  }
  for(const batch of this.used){
   if(batch.parts.length<2||batch.parts.length>8)continue;
   for(const [i,part] of batch.parts.entries()){this.matrix.multiplyMatrices(this.inverse,part.matrixWorld);batch.mesh.setMatrixAt(i,this.matrix);part.visible=false;this.hidden.push(part);}
   batch.mesh.count=batch.parts.length;batch.mesh.visible=true;batch.mesh.instanceMatrix.needsUpdate=true;
  }
  for(const [geometry,map] of this.batches){for(const [material,batch] of map){if(!this.used.has(batch)){batch.mesh.removeFromParent();batch.mesh.dispose();map.delete(material);}}if(!map.size)this.batches.delete(geometry);}
 }
}
