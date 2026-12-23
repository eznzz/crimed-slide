import * as T from 'three';
import {filterShadowTile} from './ShadowTile';
import {repairHullOrder} from './ShadowHullOrder';
type P={x:number;z:number};
const compareHullPoints=(a:P,b:P)=>a.x-b.x||a.z-b.z;
const hullCross=(a:P,b:P,c:P)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
// Reusable monotone-chain workspace; input coordinates and hull predicate unchanged.
export class HullWorkspace{
 constructor(private optimized:boolean){}
 private sorted:P[]=[];private chain:P[]=[];
 build(points:P[],count:number,out:P[],order?:number[]){
 const sorted=this.sorted,chain=this.chain;const originalCount=count;
 // Conservative interior rejection: only points strictly inside an inscribed
 // convex quadrilateral, with a scale-aware roundoff margin, are discarded.
 let reduced=false;
 if(this.optimized&&count>=64){
 let left=points[0],right=left,bottom=left,top=left;
 for(let i=1;i<count;i++){const p=points[i];if(p.x<left.x)left=p;if(p.x>right.x)right=p;if(p.z<bottom.z)bottom=p;if(p.z>top.z)top=p;}
 const corners=[left,bottom,right,top],span=Math.max(right.x-left.x,top.z-bottom.z),magnitude=Math.max(1,Math.abs(left.x),Math.abs(right.x),Math.abs(bottom.z),Math.abs(top.z));
 const margin=64*Number.EPSILON*magnitude*Math.max(1,span);
 if(corners.every((p,i)=>hullCross(p,corners[(i+1)%4],corners[(i+2)%4])>margin)){
 let k=0;for(let i=0;i<count;i++){const p=points[i];if(hullCross(left,bottom,p)>margin&&hullCross(bottom,right,p)>margin&&hullCross(right,top,p)>margin&&hullCross(top,left,p)>margin)continue;sorted[k++]=p;}
 count=k;reduced=count!==originalCount;
 }
 }
 if(!reduced)for(let i=0;i<count;i++)sorted[i]=points[order?.length===count?order[i]:i];
 sorted.length=count;
 const compare=compareHullPoints;let ordered=true;for(let i=1;i<count;i++)if(compare(sorted[i-1],sorted[i])>0){ordered=false;break;}if(!ordered){if(this.optimized&&order)repairHullOrder(sorted as (P & {index:number})[]);else sorted.sort(compare);}
 if(order){order.length=count;for(let i=0;i<count;i++)order[i]=(sorted[i] as P & {index:number}).index;}
 const cross=hullCross;
 let k=0;for(let i=0;i<count;i++){const v=sorted[i];while(k>1&&cross(chain[k-2],chain[k-1],v)<=0)k--;chain[k++]=v;}
 const lower=k;for(let i=count-2;i>=0;i--){const v=sorted[i];while(k>lower&&cross(chain[k-2],chain[k-1],v)<=0)k--;chain[k++]=v;}
 out.length=Math.max(0,k-1);for(let i=0;i<out.length;i++)out[i]=chain[i];return out;
 }
}
export class GeometryShadows{
 private cache=new WeakMap<T.Object3D,T.Vector3[]>();
 private contactCache=new WeakMap<T.Object3D,{matrix:number[];indices:number[]}>();
 private geometry=new T.BufferGeometry();
 private positions=new Float32Array(65536*3);
 private colors=new Float32Array(65536*4);
 private count=0;
 private readonly world=Array.from({length:1024},()=>new T.Vector3());
 private readonly projected=Array.from({length:3},()=>Array.from({length:1024},(_,index)=>({x:0,z:0,index})));
 private readonly lightOrders=new WeakMap<T.Object3D,number[][]>();
 private readonly center=new T.Vector3();
 private readonly hullWorkspace:HullWorkspace;
 private readonly contours:P[][]=[[],[],[]];
 private readonly masks=this.contours.map(poly=>({poly,alpha:0}));
 private readonly grid=new Float32Array(33*33*3);
 private readonly atlas=new Uint8Array(512*512*4);
 private readonly uv=new Float32Array(65536*2);
 private readonly tile=new Float32Array(128*128);
 private readonly blur=new Float32Array(128*128);
 private readonly map=new T.DataTexture(this.atlas,512,512,T.RGBAFormat);
 private slot=0;
 readonly timings={projection:0,raster:0,filter:0,mesh:0,transform:0,hull:0};
 private readonly rowZ=new Float64Array(128);
 private readonly nearestLights:T.PointLight[]=[];
 private readonly lo=new Float64Array(128);
 private readonly hi=new Float64Array(128);
 readonly mesh:T.Mesh;
 private budget=2;
 private frame=0;
 private average=16.7;
 constructor(private debug=false,private optimized=true){
 this.hullWorkspace=new HullWorkspace(optimized);
 this.geometry.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));
 this.geometry.setAttribute('color',new T.BufferAttribute(this.colors,4).setUsage(T.DynamicDrawUsage));
 this.geometry.setAttribute('uv',new T.BufferAttribute(this.uv,2).setUsage(T.DynamicDrawUsage));
 this.map.minFilter=T.LinearFilter;this.map.magFilter=T.LinearFilter;this.map.generateMipmaps=false;this.map.needsUpdate=true;
 this.geometry.setDrawRange(0,0);for(let i=0;i<65536;i++){this.colors[i*4]=this.debug?1:0;this.colors[i*4+2]=this.debug?1:0;this.colors[i*4+3]=1;}for(let i=0;i<this.atlas.length;i+=4)this.atlas[i]=this.atlas[i+1]=this.atlas[i+2]=255;
 this.mesh=new T.Mesh(this.geometry,new T.MeshBasicMaterial({map:this.map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}));this.mesh.frustumCulled=false;this.mesh.renderOrder=5;
 }
 begin(ms:number){this.average+=.025*(Math.min(50,ms)-this.average);if(++this.frame%60===0){if(this.average>19)this.budget=Math.max(0,this.budget-1);else if(this.average<17.3)this.budget=Math.min(2,this.budget+1);}this.count=0;this.slot=0;this.timings.projection=this.timings.raster=this.timings.filter=this.timings.mesh=this.timings.transform=this.timings.hull=0;}
 private proxy(root:T.Object3D){let p=this.cache.get(root);if(p)return p;root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();p=[];const v=new T.Vector3(),m=new T.Matrix4();root.traverse(o=>{if(!(o instanceof T.Mesh)||!o.visible||o.name==='npc-headlight-ground-beam')return;const a=o.geometry.getAttribute('position');if(!a)return;m.multiplyMatrices(inverse,o.matrixWorld);const step=Math.max(1,Math.ceil(a.count/256));for(let i=0;i<a.count;i+=step){v.fromBufferAttribute(a,i).applyMatrix4(m);p!.push(v.clone());}});if(p.length>1024){const step=p.length/1024;p=Array.from({length:1024},(_,i)=>p![Math.floor(i*step)]);}// Identical sampled vertices cannot affect any projected convex hull.
 const unique=new Set<string>();p=p.filter(v=>{const key=v.x+','+v.y+','+v.z;if(unique.has(key))return false;unique.add(key);return true;});this.cache.set(root,p);return p;}
 add(root:T.Object3D,lights:T.PointLight[],ground:(x:number,z:number)=>number,player=false){
 if(this.slot>=16)return;const start=performance.now();const proxy=this.proxy(root);if(proxy.length<3)return;root.updateWorldMatrix(true,false);const world=this.world;for(let i=0;i<proxy.length;i++)world[i].copy(proxy[i]).applyMatrix4(root.matrixWorld);const center=this.center.setFromMatrixPosition(root.matrixWorld);const y=ground(center.x,center.z);
 const contact=this.projected[0];if(!this.optimized)for(let i=0;i<proxy.length;i++){contact[i].x=world[i].x;contact[i].z=world[i].z;}const masks=this.masks;let maskCount=1;let hullStart=performance.now();this.timings.transform+=hullStart-start;const e=root.matrixWorld.elements,linear=[e[0],e[4],e[8],e[2],e[6],e[10]];let cached=this.contactCache.get(root);if(!cached||!linear.every((v,i)=>v===cached!.matrix[i])){if(this.optimized)for(let i=0;i<proxy.length;i++){contact[i].x=world[i].x;contact[i].z=world[i].z;}this.hullWorkspace.build(contact,proxy.length,masks[0].poly);cached={matrix:linear,indices:masks[0].poly.map(p=>(p as P & {index:number}).index)};this.contactCache.set(root,cached);}else{masks[0].poly.length=cached.indices.length;for(let i=0;i<cached.indices.length;i++){const index=cached.indices[i];if(this.optimized){contact[index].x=world[index].x;contact[index].z=world[index].z;}masks[0].poly[i]=contact[index];}}masks[0].alpha=.55;this.timings.hull+=performance.now()-hullStart;
 const nearest=this.nearestLights;nearest.length=0;for(const l of lights)if(l.intensity>0&&l.position.y-y>2&&l.position.distanceToSquared(center)<l.distance*l.distance)nearest.push(l);nearest.sort((a,b)=>a.position.distanceToSquared(center)-b.position.distanceToSquared(center));nearest.length=Math.min(nearest.length,player?Math.max(1,this.budget):this.budget);
 let orders=this.lightOrders.get(root);if(!orders){orders=[[],[],[]];this.lightOrders.set(root,orders);}
 for(const l of nearest){const lightStart=performance.now(),alpha=.55*T.MathUtils.clamp(l.intensity/350*(1-l.position.distanceTo(center)/l.distance),0,1);if(alpha<=.015)continue;const projected=this.projected[maskCount],lx=l.position.x,ly=l.position.y,lz=l.position.z,dy=ly-y;for(let i=0;i<proxy.length;i++){const v=world[i],k=T.MathUtils.clamp(dy/Math.max(.5,ly-v.y),1,3);projected[i].x=lx+(v.x-lx)*k;projected[i].z=lz+(v.z-lz)*k;}hullStart=performance.now();this.timings.transform+=hullStart-lightStart;this.hullWorkspace.build(projected,proxy.length,masks[maskCount].poly,orders[maskCount]);masks[maskCount++].alpha=alpha;this.timings.hull+=performance.now()-hullStart;}
 if(this.slot>=16)return;
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;for(let mi=0;mi<maskCount;mi++)for(const p of masks[mi].poly){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);}if(minX===Infinity)return;minX-=.45;maxX+=.45;minZ-=.45;maxZ+=.45;
 const n=player?128:this.budget===2?96:64,dx=(maxX-minX)/n,dz=(maxZ-minZ)/n;
 const rasterStart=performance.now();this.timings.projection+=rasterStart-start;
 this.tile.fill(0,0,this.optimized?n*128:this.tile.length);this.blur.fill(0,0,this.optimized?n*128:this.blur.length);
 for(let row=1;row<n-1;row++)this.rowZ[row]=minZ+(row+.5)*dz;
 for(let mi=0;mi<maskCount;mi++){const {poly,alpha}=masks[mi];
 this.lo.fill(Infinity,0,n);this.hi.fill(-Infinity,0,n);
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];if(a.z===b.z)continue;
 const low=Math.min(a.z,b.z),high=Math.max(a.z,b.z);
 const first=Math.max(1,Math.floor((low-minZ)/dz-.5)-1),last=Math.min(n-2,Math.ceil((high-minZ)/dz-.5)+1);
 for(let row=first;row<=last;row++){const z=this.rowZ[row];if((a.z<=z&&b.z>z)||(b.z<=z&&a.z>z)){const x=a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z);this.lo[row]=Math.min(this.lo[row],x);this.hi[row]=Math.max(this.hi[row],x);}}}
 for(let row=1;row<n-1;row++){const lo=this.lo[row],hi=this.hi[row];if(lo>hi)continue;const from=Math.max(1,Math.floor((lo-minX)/dx)),to=Math.min(n-2,Math.floor((hi-minX)/dx));for(let j=from;j<=to;j++){const coverage=Math.max(0,Math.min(hi,minX+(j+1)*dx)-Math.max(lo,minX+j*dx))/dx;const i=row*128+j;this.tile[i]=Math.max(this.tile[i],alpha*coverage);}}
 }
 const filterStart=performance.now();this.timings.raster+=filterStart-rasterStart;
 // Separable tent filter after union; transparent gutter isolates atlas tiles.
 const ox=(this.slot%4)*128,oy=Math.floor(this.slot++/4)*128;
 filterShadowTile(this.tile,this.blur,this.atlas,n,ox,oy,this.optimized);
 const meshStart=performance.now();this.timings.filter+=meshStart-filterStart;
 const nx=Math.min(32,Math.max(1,Math.ceil((maxX-minX)/1.5))),nz=Math.min(32,Math.max(1,Math.ceil((maxZ-minZ)/1.5)));
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const k=(j*(nx+1)+i)*3,x=T.MathUtils.lerp(minX,maxX,i/nx),z=T.MathUtils.lerp(minZ,maxZ,j/nz);this.grid[k]=x;this.grid[k+1]=ground(x,z)+.065;this.grid[k+2]=z;}
 const put=(i:number,j:number)=>{const k=(j*(nx+1)+i)*3,v=this.count++,p=v*3;this.positions[p]=this.grid[k];this.positions[p+1]=this.grid[k+1];this.positions[p+2]=this.grid[k+2];this.uv[v*2]=(ox+.5+i/nx*(n-1))/512;this.uv[v*2+1]=(oy+.5+j/nz*(n-1))/512;};
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){if(this.count+6>65536)return;put(i,j);put(i+1,j);put(i+1,j+1);put(i,j);put(i+1,j+1);put(i,j+1);}
 this.timings.mesh+=performance.now()-meshStart;
 }
 end(){this.geometry.setDrawRange(0,this.count);for(const name of ['position','uv']){const a=this.geometry.getAttribute(name) as T.BufferAttribute;a.clearUpdateRanges();if(this.count)a.addUpdateRange(0,this.count*a.itemSize);a.needsUpdate=true;}if(this.count||!this.optimized)this.map.needsUpdate=true;}
}
