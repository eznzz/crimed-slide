import * as T from 'three';
export const CAMERA_PRESETS=[
 {height:.04,distance:-2.55,lookY:.10,lookZ:-18,fov:78},
 {height:3.1,distance:5.15,lookY:.25,lookZ:-2.8,fov:65},
 {height:1.05,distance:5.7,lookY:.22,lookZ:-3.2,fov:65},
 {height:1.8,distance:5.45,lookY:.35,lookZ:-3.2,fov:65}
] as const;
export class RaceCamera{
 private desired=new T.Vector3();private target=new T.Vector3();private look=new T.Vector3();private velocity=new T.Vector3();private q=new T.Quaternion();private initialized=false;private offset=0;
 private anchor=new T.Vector3();private ray=new T.Raycaster();private direction=new T.Vector3();private obstacles:T.Object3D[]=[];
 setObstacles(objects:T.Object3D[]){this.obstacles=objects;}
 reset(){this.initialized=false;this.offset=0;}
 update(camera:T.PerspectiveCamera,root:T.Object3D,mode:number,dt:number,vx:number,vz:number){
 const p=CAMERA_PRESETS[mode]??CAMERA_PRESETS[1],speed=Math.hypot(vx,vz);
 root.updateWorldMatrix(true,false);root.getWorldQuaternion(this.q);
 this.velocity.set(vx,0,vz).applyQuaternion(this.q.invert());
 const dynamic=mode===3;
 const lateral=dynamic&&speed>2?T.MathUtils.clamp(this.velocity.x/Math.max(speed,1)*2.8,-2.4,2.4):0;
 const a=this.initialized?1-Math.exp(-5*Math.max(0,dt)):1;
 this.offset=T.MathUtils.lerp(this.offset,lateral,a);
 this.desired.set(this.offset,p.height,p.distance+(dynamic?Math.min(speed*.012,.45):0));root.localToWorld(this.desired);
 this.look.set(dynamic?-this.offset*.3:0,p.lookY,p.lookZ);root.localToWorld(this.look);
 // Follow fixed local poses exactly; only dynamic mode uses positional damping.
 const follow=dynamic?a:1;
 camera.position.lerp(this.desired,follow);this.target.lerp(this.look,follow);
 if(mode!==0&&this.obstacles.length){
 root.getWorldPosition(this.anchor);this.anchor.y+=.45;
 this.direction.subVectors(camera.position,this.anchor);const distance=this.direction.length();
 if(distance>.3){this.ray.set(this.anchor,this.direction.normalize());this.ray.near=.15;this.ray.far=distance;
 const hit=this.ray.intersectObjects(this.obstacles,false)[0];if(hit)camera.position.copy(this.anchor).addScaledVector(this.direction,Math.max(.15,hit.distance-.25));}
 }
 camera.position.y=Math.max(.22,camera.position.y);camera.up.set(0,1,0);camera.lookAt(this.target);
 const fov=p.fov+(dynamic?Math.min(speed*.08,3):0);
 const next=T.MathUtils.lerp(camera.fov,fov,this.initialized?a:1);
 if(Math.abs(camera.fov-next)>.01){camera.fov=next;camera.updateProjectionMatrix();}
 this.initialized=true;
 }
}
