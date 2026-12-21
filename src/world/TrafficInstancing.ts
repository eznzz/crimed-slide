import * as T from 'three';
import {trafficPaintSource} from './TrafficPaint';
type Batch={mesh:T.InstancedMesh;owned:boolean;lastUsed:number};
export class TrafficInstancing{
 private batches=new Map<T.BufferGeometry,Map<T.Material,Batch>>();
 private groups=new Map<T.BufferGeometry,Map<T.Material,T.Mesh[]>>();
 private hidden:T.Mesh[]=[];
 private inverse=new T.Matrix4();private matrix=new T.Matrix4();
 private used=new Set<Batch>();private frame=0;private readonly retention=120;private readonly idleLimit=64;private candidates=new WeakMap<T.Group,T.Mesh[]>();
 constructor(private root:T.Group){}
 update(models:readonly T.Group[]){
  for(const part of this.hidden)part.visible=true;
  this.hidden.length=0;this.used.clear();this.frame++;for(const map of this.groups.values())for(const parts of map.values())parts.length=0;
  this.root.updateWorldMatrix(true,false);this.inverse.copy(this.root.matrixWorld).invert();
  for(const model of models){
   model.updateWorldMatrix(true,true);
   let candidates=this.candidates.get(model);if(!candidates){candidates=[];model.traverse(o=>{
    if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh||o instanceof T.InstancedMesh||o.children.length||o.morphTargetInfluences||Array.isArray(o.material)||o.material.transparent||o.material.opacity!==1||o.material.alphaTest>0||o.castShadow||o.receiveShadow )return;candidates!.push(o);});this.candidates.set(model,candidates);}
   for(const o of candidates){let visible=true;for(let p:T.Object3D|null=o;p&&p!==model.parent;p=p.parent)if(!p.visible){visible=false;break;}if(!visible||o.matrixWorld.determinant()<=0||Array.isArray(o.material))continue;
    const key=trafficPaintSource.get(o.material)??o.material;
    let map=this.groups.get(o.geometry);if(!map){map=new Map();this.groups.set(o.geometry,map);}
    let parts=map.get(key);if(!parts){parts=[];map.set(key,parts);}parts.push(o);
   }
  }
  for(const [geometry,groups] of this.groups)for(const [key,parts] of groups){
   if(parts.length<2||parts.length>8)continue;
   const painted=parts.every(p=>trafficPaintSource.has(p.material as T.Material));
   if(!painted&&parts.some(p=>p.material!==key))continue;
   let map=this.batches.get(geometry);if(!map){map=new Map();this.batches.set(geometry,map);}
   let batch=map.get(key);
   if(batch&&batch.owned!==painted){batch.mesh.removeFromParent();batch.mesh.dispose();if(batch.owned)(batch.mesh.material as T.Material).dispose();map.delete(key);batch=undefined;}
   if(!batch){const material=painted?key.clone():key;if(painted)(material as T.MeshStandardMaterial).color.set(0xffffff);const mesh=new T.InstancedMesh(geometry,material,8);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.root.add(mesh);batch={mesh,owned:painted,lastUsed:this.frame};map.set(key,batch);}
   for(let i=0;i<parts.length;i++){const part=parts[i];this.matrix.multiplyMatrices(this.inverse,part.matrixWorld);batch.mesh.setMatrixAt(i,this.matrix);if(painted)batch.mesh.setColorAt(i,(part.material as T.MeshStandardMaterial).color);part.visible=false;this.hidden.push(part);}
   batch.mesh.count=parts.length;batch.mesh.visible=true;batch.mesh.instanceMatrix.needsUpdate=true;if(batch.mesh.instanceColor)batch.mesh.instanceColor.needsUpdate=true;batch.lastUsed=this.frame;this.used.add(batch);
  }
  let idle=0;for(const [geometry,map] of this.batches){for(const [key,batch] of map){if(!this.used.has(batch)){batch.mesh.visible=false;batch.mesh.count=0;if(this.frame-batch.lastUsed>this.retention||++idle>this.idleLimit){batch.mesh.removeFromParent();batch.mesh.dispose();if(batch.owned)(batch.mesh.material as T.Material).dispose();map.delete(key);}}}if(!map.size)this.batches.delete(geometry);}
  for(const [geometry,map] of this.groups){for(const [key,parts] of map)if(!parts.length&&!this.batches.get(geometry)?.has(key))map.delete(key);if(!map.size)this.groups.delete(geometry);}
 }
}
