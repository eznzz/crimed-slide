import * as T from 'three';
function materialsMatch(o:T.Mesh,name:string){return (Array.isArray(o.material)?o.material:[o.material]).some(m=>m.name.toLowerCase()===name);}
export function stockExhaustCandidate(car:string,node:string,material:string){
 const n=node.toLowerCase(),m=material.toLowerCase();
 return car==='stock-abarth'?m==='abarth_500_2014coloured_material1'&&n.includes('_coloured_geo_loda_'):car==='stock-ae86'?n==='object_43'&&m==='mat_details_mat.394':car==='stock-r34'?n==='object_29'&&m==='r1nissan_skylinegtrr34tnr0_2002base_material1':car==='stock-fc3s'?n.includes('sm_rearkit_')&&m==='fcmat_details_mat_237':car==='stock-sti'?n.includes('sm_rearkit_')&&m==='sub_1mat_details_mat_069':car==='stock-z432'?n==='object_84'&&m==='vehicle_exterior_mm_ext':car==='stock-s13'?n==='object_256'&&m==='material.004':car==='stock-nsx'?n==='object_141'&&m==='metal':car==='stock-s15'?n==='object_225'&&m==='m_opaque_nickelsmooth_max':car==='stock-m3'?n==='object_122'&&m==='m_opaque_nickelsmooth_max.001':car==='stock-evo6'?n.includes('exhausta_chrome')&&m==='ext_chrome':car==='stock-fd'?n.includes('exhausts6')&&m==='mazdam_opaque_nickelsmooth_max1':car==='stock-brz'?m==='mi_exhaust_dp.358':false;
}
export type ExhaustOutlet={position:T.Vector3;diameter:number;direction:T.Vector3};
// Estimate the terminal plane from the covariance of a thin terminal slice.
// Reject poorly constrained fits and keep the conservative rear axis.
export function fitOutletDirection(points:T.Vector3[]):T.Vector3{
 const fallback=new T.Vector3(0,0,1);if(points.length<8)return fallback;
 const mean=points.reduce((s,p)=>s.add(p),new T.Vector3()).divideScalar(points.length);
 let xx=0,xy=0,yy=0,xz=0,yz=0;
 for(const p of points){const x=p.x-mean.x,y=p.y-mean.y,z=p.z-mean.z;xx+=x*x;xy+=x*y;yy+=y*y;xz+=x*z;yz+=y*z;}
 const det=xx*yy-xy*xy;if(det<1e-10||det<.1*xx*yy)return fallback;
 const a=(yy*xz-xy*yz)/det,b=(xx*yz-xy*xz)/det;
 const direction=new T.Vector3(-a,-b,1).normalize();
 let error=0;for(const p of points)error+=Math.pow(p.z-mean.z-a*(p.x-mean.x)-b*(p.y-mean.y),2);
 if(direction.z<.85||Math.sqrt(error/points.length)>.009)return fallback;
 return direction;
}
export function exhaustOutlets(body:T.Object3D,car:string):ExhaustOutlet[]{
 body.updateWorldMatrix(true,true);const inverse=body.matrixWorld.clone().invert(),bounds=new T.Box3(),candidates:T.Vector3[]=[];
 body.traverse(o=>{if(!(o instanceof T.Mesh))return;for(let p:T.Object3D|null=o;p;p=p.parent)if(p.name==='calibration-debug')return;const p=o.geometry.getAttribute('position');if(!p)return;const m=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld),v=new T.Vector3();if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox)bounds.union(o.geometry.boundingBox.clone().applyMatrix4(m));
 const named=(name:string)=>/^(exh1|exh2|exhw|exhaust|ext_exhaust|ae86mi_exhaust1|exh_hks)$/.test(name.toLowerCase());const node=/exhaust|muffler|tailpipe/.test(o.name.toLowerCase());if(car==='ae86'&&!/sk_exhaust_/i.test(o.name))return;
 const add=(start:number,count:number)=>{const index=o.geometry.index;for(let i=start;i<Math.min(start+count,index?.count??p.count);i++){v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(m);if(Number.isFinite(v.x+v.y+v.z))candidates.push(v.clone());}};
 if(car==='911'&&!materialsMatch(o,'exhaust'))return;
 if(car==='rx7'){if(o.name.toLowerCase()==='object_108'&&materialsMatch(o,'material'))add(0,o.geometry.index?.count??p.count);return;}
 if(car.startsWith('stock-')){if(Array.isArray(o.material)){for(const g of o.geometry.groups)if(stockExhaustCandidate(car,o.name,o.material[g.materialIndex??0]?.name??''))add(g.start,g.count);}else if(stockExhaustCandidate(car,o.name,o.material.name))add(0,o.geometry.index?.count??p.count);return;}
 if(Array.isArray(o.material)){for(const g of o.geometry.groups)if(named(o.material[g.materialIndex??0]?.name??'')||node)add(g.start,g.count);}else if(named(o.material.name)||node)add(0,o.geometry.index?.count??p.count);
 });
 if(bounds.isEmpty())return [];
 const length=bounds.max.z-bounds.min.z,centerX=(bounds.min.x+bounds.max.x)/2;
 // Narrow audited terminal regions before grouping shared body materials.
 const terminalRegion=(v:T.Vector3)=>{const x=(v.x-centerX)/length,y=(v.y-bounds.min.y)/length,z=(bounds.max.z-v.z)/length;if(car==='stock-ae86')return x>-.116&&x<-.092&&y>.075&&y<.094&&z<.028;if(car==='stock-abarth')return Math.abs(x)>.109&&Math.abs(x)<.132&&y>.069&&y<.089&&z<.022;return true;};
 const low=candidates.filter(v=>terminalRegion(v)&&v.z>bounds.max.z-Math.min(.65,length*.16)&&v.y<bounds.min.y+.65).sort((a,b)=>a.x-b.x);
 const groups:T.Vector3[][]=[];for(const v of low){const g=groups[groups.length-1];if(!g||v.x-g[g.length-1].x>.045)groups.push([v]);else g.push(v);}
 // On the audited M3 mesh, split each bank only if a distinct terminal gap exists.
 if(car==='stock-m3'||car==='gt3rs'){for(let i=groups.length-1;i>=0;i--){const g=groups[i],end=g.reduce((z,p)=>Math.max(z,p.z),-Infinity),rim=g.filter(p=>p.z>=end-.035).sort((a,b)=>a.x-b.x);let split=-1,gap=.008;for(let j=1;j<rim.length;j++){const d=rim[j].x-rim[j-1].x;if(d>gap&&rim[j-1].x-rim[0].x>=.025&&rim[rim.length-1].x-rim[j].x>=.025){gap=d;split=j;}}if(split>0){const x=(rim[split-1].x+rim[split].x)/2;groups.splice(i,1,g.filter(p=>p.x<x),g.filter(p=>p.x>=x));}}}
 const result:ExhaustOutlet[]=[];
 for(const g of groups){let end=-Infinity;for(const v of g)end=Math.max(end,v.z);const rim=g.filter(v=>v.z>=end-.035),b=new T.Box3().setFromPoints(rim),size=b.getSize(new T.Vector3());if(rim.length<3||size.x<.025||size.y<.025||size.x>.35||size.y>.35)continue;const direction=fitOutletDirection(rim);const position=b.getCenter(new T.Vector3());position.z=direction.z>.999?end:rim.reduce((sum,p)=>sum+p.z,0)/rim.length;position.addScaledVector(direction,.008);result.push({position,diameter:Math.max(.04,Math.min(.22,(size.x+size.y)/2)),direction});}
 // Reject audited false positives from shared rear-kit/underbody primitives.
 const regions:Record<string,[number,number][]>={'stock-fc3s':[[-.65,-.42],[.42,.65]],'stock-r34':[[-.50,-.28]],'stock-sti':[[-.46,-.26]],'stock-brz':[[-.56,-.36],[.36,.56]],'stock-abarth':[[-.55,-.35],[.35,.55]]};
 const windows=regions[car];if(windows){const width=bounds.max.z-bounds.min.z;const nominal:Record<string,number>={'stock-fc3s':4.335,'stock-r34':4.6,'stock-sti':4.465,'stock-brz':4.265,'stock-abarth':3.657};const scale=width/nominal[car],center=(bounds.min.x+bounds.max.x)/2;return windows.flatMap(([lo,hi])=>result.filter(o=>(o.position.x-center)/scale>=lo&&(o.position.x-center)/scale<=hi).sort((a,b)=>b.position.z-a.position.z).slice(0,1));}
 return result.slice(0,4);
}
export function exhaustAnchors(body:T.Object3D,car:string){return exhaustOutlets(body,car).map(o=>o.position);}
