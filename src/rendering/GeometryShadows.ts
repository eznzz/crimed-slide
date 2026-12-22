import * as T from 'three';
type P={x:number;z:number};
function hull(p:P[]){p.sort((a,b)=>a.x-b.x||a.z-b.z);const cross=(a:P,b:P,c:P)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);const half=(q:P[])=>{const h:P[]=[];for(const v of q){while(h.length>1&&cross(h[h.length-2],h[h.length-1],v)<=0)h.pop();h.push(v);}h.pop();return h;};return half(p).concat(half(p.reverse()));}
export class GeometryShadows{
 private cache=new WeakMap<T.Object3D,T.Vector3[]>();
 private geometry=new T.BufferGeometry();
 private positions=new Float32Array(65536*3);
 private colors=new Float32Array(65536*4);
 private count=0;
 private mask=new Float32Array(256);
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
 const masks:{poly:P[];alpha:number}[]=[{poly:hull(world.map(v=>({x:v.x,z:v.z}))),alpha:.55}];
 const nearest=lights.filter(l=>l.intensity>0&&l.position.y-y>2&&l.position.distanceTo(center)<l.distance).sort((a,b)=>a.position.distanceToSquared(center)-b.position.distanceToSquared(center)).slice(0,player?Math.max(1,this.budget):this.budget);
 for(const l of nearest){const projected=world.map(v=>{const k=T.MathUtils.clamp((l.position.y-y)/Math.max(.5,l.position.y-v.y),1,3);return {x:l.position.x+(v.x-l.position.x)*k,z:l.position.z+(v.z-l.position.z)*k};});const alpha=.55*T.MathUtils.clamp(l.intensity/350*(1-l.position.distanceTo(center)/l.distance),0,1);if(alpha>.015)masks.push({poly:hull(projected),alpha});}
 const all=masks.flatMap(m=>m.poly);if(!all.length)return;
 const minX=Math.min(...all.map(p=>p.x)),maxX=Math.max(...all.map(p=>p.x)),minZ=Math.min(...all.map(p=>p.z)),maxZ=Math.max(...all.map(p=>p.z));
 const step=Math.max(player?.10:this.budget===2?.14:.24,(maxX-minX)/256,(maxZ-minZ)/256);
 const cols=Math.min(256,Math.ceil((maxX-minX)/step)),rows=Math.min(256,Math.ceil((maxZ-minZ)/step));
 const put=(x:number,z:number,a:number)=>{const i=this.count++;this.positions.set([x,ground(x,z)+.065,z],i*3);this.colors.set(this.debug?[1,0,1,a]:[0,0,0,a],i*4);};
 // Scanline union: each cell receives the maximum coverage, never additive overlap.
 for(let row=0;row<rows;row++){this.mask.fill(0,0,cols);const z=minZ+(row+.5)*step;
 for(const {poly,alpha} of masks){let lo=Infinity,hi=-Infinity;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];if((a.z<=z&&b.z>z)||(b.z<=z&&a.z>z)){const x=a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z);lo=Math.min(lo,x);hi=Math.max(hi,x);}}if(lo>hi)continue;const from=Math.max(0,Math.ceil((lo-minX)/step-.5)),to=Math.min(cols-1,Math.floor((hi-minX)/step-.5));for(let j=from;j<=to;j++)this.mask[j]=Math.max(this.mask[j],alpha);}
 for(let j=0;j<cols;){const a=this.mask[j];let k=j+1;while(k<cols&&this.mask[k]===a)k++;if(a>0&&this.count+6<=65536){const x0=minX+j*step,x1=minX+k*step,z0=minZ+row*step,z1=z0+step;put(x0,z0,a);put(x1,z0,a);put(x1,z1,a);put(x0,z0,a);put(x1,z1,a);put(x0,z1,a);}j=k;}
 }
 }
 end(){this.geometry.setDrawRange(0,this.count);this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.color.needsUpdate=true;}
}
