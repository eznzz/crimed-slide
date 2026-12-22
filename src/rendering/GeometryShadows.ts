import * as T from 'three';
type P={x:number;z:number};
function hull(p:P[]){p.sort((a,b)=>a.x-b.x||a.z-b.z);const cross=(a:P,b:P,c:P)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);const half=(q:P[])=>{const h:P[]=[];for(const v of q){while(h.length>1&&cross(h[h.length-2],h[h.length-1],v)<=0)h.pop();h.push(v);}h.pop();return h;};return half(p).concat(half(p.reverse()));}
export class GeometryShadows{
 private cache=new WeakMap<T.Object3D,T.Vector3[]>();
 private geometry=new T.BufferGeometry();
 private positions=new Float32Array(65536*3);
 private colors=new Float32Array(65536*4);
 private count=0;
 readonly mesh:T.Mesh;
 private budget=2;
 private frame=0;
 private average=16.7;
 constructor(private debug=false){
 this.geometry.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));
 this.geometry.setAttribute('color',new T.BufferAttribute(this.colors,4).setUsage(T.DynamicDrawUsage));
 this.geometry.setDrawRange(0,0);
 this.mesh=new T.Mesh(this.geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}));this.mesh.frustumCulled=false;this.mesh.renderOrder=5;
 }
 begin(ms:number){this.average+=.025*(Math.min(50,ms)-this.average);if(++this.frame%60===0){if(this.average>19)this.budget=Math.max(0,this.budget-1);else if(this.average<17.3)this.budget=Math.min(2,this.budget+1);}this.count=0;}
 private proxy(root:T.Object3D){let p=this.cache.get(root);if(p)return p;root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();p=[];const v=new T.Vector3(),m=new T.Matrix4();root.traverse(o=>{if(!(o instanceof T.Mesh)||!o.visible)return;const a=o.geometry.getAttribute('position');if(!a)return;m.multiplyMatrices(inverse,o.matrixWorld);const step=Math.max(1,Math.ceil(a.count/256));for(let i=0;i<a.count;i+=step){v.fromBufferAttribute(a,i).applyMatrix4(m);p!.push(v.clone());}});if(p.length>1024){const step=p.length/1024;p=Array.from({length:1024},(_,i)=>p![Math.floor(i*step)]);}this.cache.set(root,p);return p;}
 add(root:T.Object3D,lights:T.PointLight[],ground:(x:number,z:number)=>number,player=false){
 const proxy=this.proxy(root);if(proxy.length<3)return;root.updateWorldMatrix(true,false);const world=proxy.map(v=>v.clone().applyMatrix4(root.matrixWorld));const center=root.getWorldPosition(new T.Vector3());const y=ground(center.x,center.z);
 const emit=(points:P[],alpha:number,cast:boolean)=>{const h=hull(points);if(h.length<3)return;const put=(p:P)=>{const i=this.count++;this.positions.set([p.x,ground(p.x,p.z)+.065,p.z],i*3);this.colors.set(this.debug?(cast?[0,1,1,.65]:[1,0,1,.8]):[0,0,0,alpha],i*4);};for(let i=1;i<h.length-1&&this.count+3<65536;i++){put(h[0]);put(h[i]);put(h[i+1]);}};
 emit(world.map(v=>({x:v.x,z:v.z})),.55,false);
 const nearest=lights.filter(l=>l.intensity>0&&l.position.y-y>2&&l.position.distanceTo(center)<l.distance).sort((a,b)=>a.position.distanceToSquared(center)-b.position.distanceToSquared(center)).slice(0,player?Math.max(1,this.budget):this.budget);
 for(const l of nearest){const projected=world.map(v=>{const k=T.MathUtils.clamp((l.position.y-y)/Math.max(.5,l.position.y-v.y),1,3);return {x:l.position.x+(v.x-l.position.x)*k,z:l.position.z+(v.z-l.position.z)*k};});emit(projected,.32*T.MathUtils.clamp(l.intensity/350*(1-l.position.distanceTo(center)/l.distance),0,1),true);}
 }
 end(){this.geometry.setDrawRange(0,this.count);this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.color.needsUpdate=true;}
}
