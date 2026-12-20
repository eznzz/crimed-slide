import * as T from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
export function selectLod(eco:boolean,mode:number,distance:number,current:number){
 if(!eco||mode!==0)return 0;
 return current===2?(distance<18?1:2):(distance>22?2:1);
}
export class VehicleLod{
 private entries:{mesh:T.Mesh;levels:T.BufferGeometry[]}[]=[];
 private current=0;
 constructor(private body:T.Group){}
 async prepare(){
  await MeshoptSimplifier.ready;
  const meshes:T.Mesh[]=[];
  this.body.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.SkinnedMesh)&&!Array.isArray(o.material)&&!o.material.transparent&&!(o.material instanceof T.MeshPhysicalMaterial&&o.material.transmission>0)&&!o.geometry.morphAttributes.position?.length)meshes.push(o);});
  for(const mesh of meshes){
   const g=mesh.geometry,p=g.getAttribute('position');
   if(!g.index||g.index.count<300||g.groups.length>1||!p||p.itemSize!==3||g.drawRange.start!==0||g.drawRange.count<g.index.count)continue;
   const indices=Uint32Array.from(g.index.array),vertices=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){vertices[i*3]=p.getX(i);vertices[i*3+1]=p.getY(i);vertices[i*3+2]=p.getZ(i);}
   const levels=[g];
   try{
    for(const ratio of [.45,.15]){
     const [reduced]=MeshoptSimplifier.simplify(indices,vertices,3,Math.max(3,Math.floor(indices.length*ratio/3)*3),.01,['LockBorder']);
     if(reduced.length<3||reduced.length%3!==0||reduced.length>indices.length)throw new Error('Invalid LOD indices');
     const next=new T.BufferGeometry();
     for(const name of Object.keys(g.attributes))next.setAttribute(name,g.getAttribute(name));
     next.setIndex(new T.BufferAttribute(reduced,1));next.boundingBox=g.boundingBox?.clone()??null;next.boundingSphere=g.boundingSphere?.clone()??null;levels.push(next);
    }
    this.entries.push({mesh,levels});mesh.geometry=levels[this.current];
   }catch(e){for(const x of levels.slice(1))x.dispose();console.warn('LOD skipped',e);}
   await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
 }
 update(eco:boolean,mode:number,distance:number){
  const next=selectLod(eco,mode,distance,this.current);
  if(next===this.current)return;this.current=next;
  for(const e of this.entries)e.mesh.geometry=e.levels[next];
 }
}
