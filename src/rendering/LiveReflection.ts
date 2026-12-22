import * as T from 'three';
export class LiveReflection {
 private target=new T.WebGLCubeRenderTarget(64,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 private probe=new T.CubeCamera(.2,100,this.target);private elapsed=1;private materials=new Map<T.MeshStandardMaterial,T.Texture|null>();private pos=new T.Vector3();
 updates=0;
 update(renderer:T.WebGLRenderer,scene:T.Scene,car:T.Object3D,dt:number){
 this.elapsed+=dt;if(this.elapsed<.5)return;this.elapsed=0;
 car.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial&&!this.materials.has(m)&&m.roughness<.8){this.materials.set(m,m.envMap);m.envMap=this.target.texture;m.envMapIntensity=.45;m.needsUpdate=true;}});
 car.getWorldPosition(this.pos);this.probe.position.copy(this.pos);this.probe.position.y+=.5;
 const visible=car.visible;car.visible=false;try{this.probe.update(renderer,scene);this.updates++;}finally{car.visible=visible;}
 }
 dispose(){for(const [m,map] of this.materials){m.envMap=map;m.needsUpdate=true;}this.materials.clear();this.target.dispose();}
}
