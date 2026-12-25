import * as T from 'three';
export const CAMERA_PRESETS=[
 {height:.04,distance:-2.55,lookY:.10,lookZ:-18,fov:78},
 {height:2.15,distance:5.5,lookY:.45,lookZ:-1.8,fov:58},
 {height:1.25,distance:3.85,lookY:.35,lookZ:-1.6,fov:60},
 {height:1.6,distance:4.7,lookY:.4,lookZ:-2,fov:60},
 {height:.65,distance:-1.35,lookY:.55,lookZ:-20,fov:75}
] as const;
export class RaceCamera{
 private free=false;private lag=new T.Vector3();private previous=new T.Vector3();private delta=new T.Vector3();private lagVelocity=new T.Vector3();setFree(enabled:boolean){this.free=enabled;}
 private pullbackEnabled=false;private pullback=0;private speedLens=0;private shakeTime=0;private roadTravel=0;private rpmShake=.25;
 setPullback(enabled:boolean){this.pullbackEnabled=enabled;}
 private desired=new T.Vector3();private target=new T.Vector3();private look=new T.Vector3();private velocity=new T.Vector3();private q=new T.Quaternion();private initialized=false;private offset=0;private speed=0;private acceleration=0;private kick=0;private ground?:(x:number,z:number)=>number;private length=4.6;private wangan=false;
 setWangan(enabled:boolean){this.wangan=enabled;}
 setGround(fn?:(x:number,z:number)=>number){this.ground=fn;}
 setLength(length:number){this.length=length;}
 private impactAge=1;private impactStrength=0;
 impact(speed:number){if(!Number.isFinite(speed)||speed<1)return;const strength=T.MathUtils.clamp((speed-1)/14,0,1);if(this.impactAge<.12&&strength<this.impactStrength)return;this.impactAge=0;this.impactStrength=strength;this.kick=Math.min(.35,this.kick+speed*.018);}
 private corridor?:(p:T.Vector3)=>boolean;private probe=new T.Vector3();private safe=new T.Vector3();
 setCorridor(fn?:(p:T.Vector3)=>boolean){this.corridor=fn;}
 private anchor=new T.Vector3();private ray=new T.Raycaster();private direction=new T.Vector3();private obstacles:T.Object3D[]=[];
 setObstacles(objects:T.Object3D[]){this.obstacles=objects;}
 reset(){this.lag.set(0,0,0);this.lagVelocity.set(0,0,0);this.pullback=0;this.speedLens=0;this.shakeTime=0;this.roadTravel=0;this.rpmShake=.25;this.initialized=false;this.offset=0;this.speed=0;this.acceleration=0;this.kick=0;this.impactAge=1;this.impactStrength=0;}
 update(camera:T.PerspectiveCamera,root:T.Object3D,mode:number,dt:number,vx:number,vz:number,rpmFraction=1){
 const p=CAMERA_PRESETS[mode]??CAMERA_PRESETS[1],speed=Math.hypot(vx,vz);
 root.updateWorldMatrix(true,false);root.getWorldQuaternion(this.q);
 this.velocity.set(vx,0,vz).applyQuaternion(this.q.invert());
 const dynamic=mode===3,chase=mode>=1&&mode<=3;
 const safeDt=Math.max(.001,Math.min(.1,dt));const accel=this.initialized?T.MathUtils.clamp((speed-this.speed)/safeDt,-12,12):0;this.speed=speed;this.acceleration=T.MathUtils.lerp(this.acceleration,accel,1-Math.exp(-4*safeDt));this.kick*=Math.exp(-(this.wangan?22:9)*safeDt);
 const lateral=chase&&speed>2?T.MathUtils.clamp(this.velocity.x/Math.max(speed,1)*(dynamic?2.8:1.15),-2.1,2.1):0;
 const a=this.initialized?1-Math.exp(-5*Math.max(0,dt)):1;
 this.offset=T.MathUtils.lerp(this.offset,lateral,a);
 const fast=this.wangan?T.MathUtils.smoothstep(speed,50/3.6,280/3.6):0;
 this.speedLens=T.MathUtils.lerp(this.speedLens,fast,1-Math.exp(-3.5*safeDt));
 const pullTarget=this.pullbackEnabled&&this.wangan&&chase?T.MathUtils.clamp(.28*fast+.025*this.acceleration,-.12,.42):0;this.pullback+=(pullTarget-this.pullback)*(1-Math.exp(-3*safeDt));
 const distance=chase&&this.wangan?p.distance*this.length/4.6+this.pullback:chase?p.distance*this.length/4.6+Math.min(.65,speed*.016)+this.acceleration*.025:p.distance*this.length/4.6;
 this.rpmShake+=(.25+.75*T.MathUtils.smoothstep(rpmFraction,.25,.85)-this.rpmShake)*(1-Math.exp(-8*safeDt));this.shakeTime+=safeDt;this.roadTravel+=speed*safeDt;const shake=this.wangan&&chase?T.MathUtils.smoothstep(speed,15/3.6,220/3.6)*this.rpmShake:0;const phase=(this.roadTravel%16)/16;const seam=phase<.22?Math.exp(-phase*24)*Math.sin(phase*75):0;const hoodShake=this.wangan&&mode===4?T.MathUtils.smoothstep(speed,10/3.6,180/3.6)*this.rpmShake:0;const jitterX=hoodShake*.004*Math.sin(this.shakeTime*31);const jitterY=(shake+hoodShake*.65)*(.012*Math.sin(this.shakeTime*47)+.009*Math.sin(this.shakeTime*79)+.035*seam);
 this.desired.set(jitterX+this.offset*(this.wangan?.38:1),this.wangan&&chase?p.height*.60-.08*this.speedLens:p.height+(this.wangan?0:this.kick),distance);if(this.wangan&&chase)this.desired.y+=Math.tan(T.MathUtils.degToRad(2))*distance;root.localToWorld(this.desired);
 this.look.set(chase?-this.offset*.45:0,p.lookY,p.lookZ-(this.wangan&&chase?.45*this.speedLens:0));root.localToWorld(this.look);
 // Follow fixed local poses exactly; only dynamic mode uses positional damping.
 const follow=this.wangan?1:chase?(this.initialized?1-Math.exp(-(this.wangan?22:9)*safeDt):1):1;
 if(this.free&&this.wangan&&chase){if(!this.initialized||this.previous.distanceTo(this.desired)>15){this.lag.set(0,0,0);this.lagVelocity.set(0,0,0);this.target.copy(this.look);}else{this.delta.subVectors(this.desired,this.previous).addScaledVector(new T.Vector3(vx,0,vz),-safeDt);this.lag.sub(this.delta);const decay=Math.exp(-10*safeDt);this.delta.copy(this.lagVelocity).addScaledVector(this.lag,10);this.lag.addScaledVector(this.delta,safeDt).multiplyScalar(decay).clampLength(0,1.15);this.lagVelocity.addScaledVector(this.delta,-10*safeDt).multiplyScalar(decay);}this.previous.copy(this.desired);camera.position.copy(this.desired).add(this.lag);this.target.copy(this.look).addScaledVector(this.lag,.25);}else{camera.position.lerp(this.desired,follow);this.target.lerp(this.look,follow);}
 if(chase&&this.obstacles.length){
 root.getWorldPosition(this.anchor);this.anchor.y+=.45;
 this.direction.subVectors(camera.position,this.anchor);const distance=this.direction.length();
 if(distance>.3){this.ray.set(this.anchor,this.direction.normalize());this.ray.near=.15;this.ray.far=distance;
 const hit=this.ray.intersectObjects(this.obstacles,false)[0];if(hit)camera.position.copy(this.anchor).addScaledVector(this.direction,Math.max(.15,hit.distance-.25));}
 }
 if(this.corridor){
 root.getWorldPosition(this.anchor);this.anchor.y+=.45;
 this.direction.subVectors(camera.position,this.anchor);
 const steps=Math.max(1,Math.ceil(this.direction.length()/.25));
 this.safe.copy(this.anchor);
 if(this.corridor(this.anchor)){for(let i=1;i<=steps;i++){this.probe.copy(this.anchor).addScaledVector(this.direction,i/steps);if(!this.corridor(this.probe))break;this.safe.copy(this.probe);}camera.position.copy(this.safe);}
 }
 camera.position.y=Math.max((this.ground?.(camera.position.x,camera.position.z)??0)+.22,camera.position.y);camera.up.set(0,1,0);camera.lookAt(this.target);if(this.wangan&&(chase||mode===4))camera.rotateX(jitterY*.32);if(hoodShake)camera.rotateZ(hoodShake*.0015*Math.sin(this.shakeTime*23));
 this.impactAge+=safeDt;const age=this.impactAge;if(age<.65){const e=this.impactStrength*Math.exp(-age*8),phase=age*2*Math.PI;camera.rotateX(e*.026*Math.sin(phase*13+.8));camera.rotateY(e*.014*Math.sin(phase*17+1.1));camera.rotateZ(e*.019*Math.sin(phase*11+.5));}
 const fov=this.wangan&&chase?p.fov+26*this.speedLens:p.fov+(chase?Math.min(7,speed*.16):Math.min(5,speed*.12));
 const next=Math.abs(camera.fov-fov)<=.001?fov:T.MathUtils.lerp(camera.fov,fov,this.initialized?(this.wangan&&chase?1-Math.exp(-2.5*safeDt):a):1);
 if(camera.fov!==next){camera.fov=next;camera.updateProjectionMatrix();}
 this.initialized=true;
 }
}
