import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {BarrierPlacement} from './BarrierPlacement';
/** One asset owner per road renderer. Dispose chunk instances before asset. */
export class ConcreteBarrierAsset {
  private constructor(private scene:T.Group,private parts:T.Mesh[],private normalization:T.Matrix4,readonly length:number,readonly width:number,readonly height:number){}
  static async load(){
    const {scene}=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'assets/models/concrete_barrier_04.glb');
    scene.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(scene),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
    const parts:T.Mesh[]=[];
    scene.traverse(o=>{if(o instanceof T.Mesh)parts.push(o);});
    if(!parts.length||Math.min(size.x,size.y,size.z)<=0)throw new Error('Invalid concrete barrier asset');
    const alongX=size.x>size.z;
    const normalization=new T.Matrix4().makeRotationY(alongX?-Math.PI/2:0).multiply(new T.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
    return new ConcreteBarrierAsset(scene,parts,normalization,Math.max(size.x,size.z),Math.min(size.x,size.z),size.y);
  }
  instances(placements:readonly BarrierPlacement[]):T.Group{
    const group=new T.Group(),dummy=new T.Object3D(),matrix=new T.Matrix4();
    for(const part of this.parts){
      const mesh=new T.InstancedMesh(part.geometry,part.material,placements.length);
      placements.forEach((p,i)=>{
        dummy.position.set(p.x,p.y,p.z);
        dummy.rotation.set(p.pitch,p.yaw,0,'YXZ');
        dummy.scale.set(1,1,p.length/this.length);
        dummy.updateMatrix();
        matrix.copy(dummy.matrix).multiply(this.normalization).multiply(part.matrixWorld);
        mesh.setMatrixAt(i,matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
      mesh.castShadow=true;mesh.receiveShadow=true;
      group.add(mesh);
    }
    return group;
  }
  dispose(){
    const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
    this.scene.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
    for(const m of materials){for(const v of Object.values(m))if(v instanceof T.Texture)textures.add(v);m.dispose();}
    for(const g of geometries)g.dispose();
    for(const t of textures)t.dispose();
  }
}
