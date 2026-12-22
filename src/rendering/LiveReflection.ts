import * as T from 'three';
export class LiveReflection {
 private target=new T.WebGLCubeRenderTarget(64,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 private probe=new T.CubeCamera(.2,100,this.target);private elapsed=1;private last=new T.Vector3(Infinity,0,0);private materials=new Map<T.MeshStandardMaterial,T.Texture|null>();private pos=new T.Vector3();
 updates=0;lastCaptureMs=0;lastCycleMs=0;facesRendered=0;readonly pendingFace=-1;readonly captureMode='synchronous';
 async warm(renderer:T.WebGLRenderer,scene:T.Scene,car:T.Object3D){const visible=car.visible,previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();car.visible=false;try{this.probe.position.copy(car.getWorldPosition(this.pos));this.probe.position.y+=.5;this.probe.updateMatrixWorld(true);renderer.setRenderTarget(this.target,0);for(const camera of this.probe.children)if(camera instanceof T.Camera)await renderer.compileAsync(scene,camera);}finally{renderer.setRenderTarget(previous,face,mip);car.visible=visible;}this.update(renderer,scene,car,3);}
 update(renderer:T.WebGLRenderer,scene:T.Scene,car:T.Object3D,dt:number){
 this.elapsed+=dt;car.getWorldPosition(this.pos);if(this.elapsed<.75||(this.elapsed<3&&this.last.distanceTo(this.pos)<8))return;this.elapsed=0;this.last.copy(this.pos);
 car.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial&&!this.materials.has(m)&&m.roughness<.8){this.materials.set(m,m.envMap);m.envMap=this.target.texture;m.envMapIntensity=.45;m.needsUpdate=true;}});
 car.getWorldPosition(this.pos);this.probe.position.copy(this.pos);this.probe.position.y+=.5;
 const start=performance.now();const visible=car.visible;car.visible=false;try{this.probe.update(renderer,scene);this.updates++;this.facesRendered+=6;}finally{car.visible=visible;this.lastCaptureMs=performance.now()-start;this.lastCycleMs=this.lastCaptureMs;}
 }
 dispose(){for(const [m,map] of this.materials){m.envMap=map;m.needsUpdate=true;}this.materials.clear();this.target.dispose();}
}
