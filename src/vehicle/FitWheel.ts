import * as T from 'three';
// Fit the narrow principal direction of the tire point cloud, then center
// the wheel in its own axial/radial coordinates rather than world AABB.
export function fitWheel(geometries:T.BufferGeometry[],maxRadius=.5){
 const points:T.Vector3[]=[],seen=new Set<string>();
 for(const g of geometries){const p=g.getAttribute('position');for(let i=0;i<p.count;i++){const v=new T.Vector3(p.getX(i),p.getY(i),p.getZ(i));const key=v.toArray().map(x=>Math.round(x*1e5)).join(',');if(!seen.has(key)){seen.add(key);points.push(v);}}}
 if(points.length<24)throw new Error('Insufficient tire vertices');
 const mean=new T.Vector3();for(const p of points)mean.add(p);mean.divideScalar(points.length);
 let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;for(const p of points){const x=p.x-mean.x,y=p.y-mean.y,z=p.z-mean.z;xx+=x*x;xy+=x*y;xz+=x*z;yy+=y*y;yz+=y*z;zz+=z*z;}
 // Shifted power iteration: largest eigenvalue of trace(I)-covariance
 // corresponds to smallest eigenvalue of covariance.
 const trace=xx+yy+zz,axis=new T.Vector3(1,0,0);
 for(let i=0;i<80;i++){const {x,y,z}=axis;axis.set((trace-xx)*x-xy*y-xz*z,-xy*x+(trace-yy)*y-yz*z,-xz*x-yz*y+(trace-zz)*z).normalize();}
 if(axis.x<0)axis.negate();if(axis.x<.85)throw new Error('Unexpected wheel axis');
 const u=new T.Vector3(0,1,0).addScaledVector(axis,-axis.y).normalize(),v=new T.Vector3().crossVectors(axis,u);
 let amin=Infinity,amax=-Infinity,umin=Infinity,umax=-Infinity,vmin=Infinity,vmax=-Infinity;
 for(const p of points){const a=p.dot(axis),b=p.dot(u),c=p.dot(v);amin=Math.min(amin,a);amax=Math.max(amax,a);umin=Math.min(umin,b);umax=Math.max(umax,b);vmin=Math.min(vmin,c);vmax=Math.max(vmax,c);}
 const center=axis.clone().multiplyScalar((amin+amax)/2).addScaledVector(u,(umin+umax)/2).addScaledVector(v,(vmin+vmax)/2);
 const radius=((umax-umin)+(vmax-vmin))/4;
 if(!Number.isFinite(radius)||radius<.15||radius>maxRadius)throw new Error('Invalid fitted radius: '+radius);
 return {center,axis,radius};
}
