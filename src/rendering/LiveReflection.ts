import * as T from 'three';
export class LiveReflection {
 private makeTarget(){return new T.WebGLCubeRenderTarget(64,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});}
 private target=this.makeTarget();private staging=this.makeTarget();
 private probe=new T.CubeCamera(.2,100,this.staging);
 private elapsed=1;private last=new T.Vector3(Infinity,0,0);private pos=new T.Vector3();
 private materials=new Map<T.MeshStandardMaterial,{map:T.Texture|null,intensity:number}>();
 private face=-1;private captureMs=0;
 updates=0;lastCaptureMs=0;lastCycleMs=0;facesRendered=0;
 get pendingFace(){return this.face;}
 private bind(car:T.Object3D){car.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial&&!this.materials.has(m)&&m.roughness<.8){this.materials.set(m,{map:m.envMap,intensity:m.envMapIntensity});m.envMap=this.target.texture;m.envMapIntensity=.45;m.needsUpdate=true;}});}
 private publish(){const old=this.target;this.target=this.staging;this.staging=old;this.probe.renderTarget=this.staging;this.target.texture.needsPMREMUpdate=true;for(const m of this.materials.keys())m.envMap=this.target.texture;this.updates++;}
 private position(car:T.Object3D){car.getWorldPosition(this.pos);this.last.copy(this.pos);this.probe.position.copy(this.pos);this.probe.position.y+=.5;this.probe.updateMatrixWorld(true);}
 async warm(renderer:T.WebGLRenderer,scene:T.Scene,car:T.Object3D){
 const visible=car.visible,previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();car.visible=false;
 try{this.position(car);this.probe.coordinateSystem=renderer.coordinateSystem;this.probe.updateCoordinateSystem();renderer.setRenderTarget(this.staging,0);for(const camera of this.probe.children)if(camera instanceof T.Camera)await renderer.compileAsync(scene,camera);this.probe.update(renderer,scene);this.publish();this.bind(car);this.elapsed=0;this.face=-1;}finally{renderer.setRenderTarget(previous,face,mip);car.visible=visible;}
 }
 update(renderer:T.WebGLRenderer,scene:T.Scene,car:T.Object3D,dt:number){
 this.elapsed+=dt;this.bind(car);car.getWorldPosition(this.pos);
 if(this.face<0){if(this.elapsed<.75||(this.elapsed<3&&this.last.distanceTo(this.pos)<8))return;this.elapsed=0;this.position(car);if(this.probe.coordinateSystem!==renderer.coordinateSystem){this.probe.coordinateSystem=renderer.coordinateSystem;this.probe.updateCoordinateSystem();}this.face=0;this.captureMs=0;}
 const start=performance.now(),visible=car.visible,previous=renderer.getRenderTarget(),oldFace=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),xr=renderer.xr.enabled,captureTarget=this.staging,generate=captureTarget.texture.generateMipmaps;
 try{car.visible=false;renderer.xr.enabled=false;this.staging.texture.generateMipmaps=this.face===5;renderer.setRenderTarget(this.staging,this.face);renderer.render(scene,this.probe.children[this.face] as T.Camera);this.facesRendered++;this.face++;if(this.face===6){this.publish();this.face=-1;}}
 finally{captureTarget.texture.generateMipmaps=generate;renderer.setRenderTarget(previous,oldFace,mip);renderer.xr.enabled=xr;car.visible=visible;this.lastCaptureMs=performance.now()-start;this.captureMs+=this.lastCaptureMs;if(this.face<0)this.lastCycleMs=this.captureMs;}
 }
 dispose(){for(const [m,original] of this.materials){m.envMap=original.map;m.envMapIntensity=original.intensity;m.needsUpdate=true;}this.materials.clear();this.target.dispose();this.staging.dispose();}
}
