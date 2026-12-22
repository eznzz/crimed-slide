import type {StripData} from './ExpresswayStripData';
export type RoadPoint={x:number;y:number;z:number};
export type RoadEdges=(s:number)=>readonly [number,number];
export type RoadSampler=(s:number,o:number)=>RoadPoint;
/** Station-aligned strip prototype. Caller owns topology and non-overlap.
 * UVs use shared mainline station and lateral coordinates, in metres / 2.
 */
export function junctionStripData(start:number,end:number,edges:RoadEdges,point:RoadSampler):StripData {
  const rows=Math.ceil((end-start)/2);
  if(!Number.isFinite(start)||!Number.isFinite(end)||rows<1||rows>32767) throw new RangeError('Invalid strip extent');
  const position=new Float32Array((rows+1)*6),normal=new Float32Array(position.length),uv=new Float32Array((rows+1)*4),index=new Uint16Array(rows*6);
  for(let i=0;i<=rows;i++){
    const s=i===rows?end:start+(end-start)*i/rows;
    const [a,b]=edges(s);
    if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a) throw new RangeError('Invalid strip width');
    for(let j=0;j<2;j++){
      const o=j?b:a,p=point(s,o),l=point(s,o-.01),r=point(s,o+.01),f=point(s+.01,o),h=point(s-.01,o);
      const ux=r.x-l.x,uy=r.y-l.y,uz=r.z-l.z,vx=f.x-h.x,vy=f.y-h.y,vz=f.z-h.z;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,n=Math.hypot(nx,ny,nz);
      if(![p.x,p.y,p.z,n].every(Number.isFinite)||n===0||ny<=0) throw new RangeError('Invalid road surface');
      const k=i*2+j;
      position.set([p.x,p.y,p.z],k*3);
      normal.set([nx/n,ny/n,nz/n],k*3);
      uv.set([o/2,s/2],k*2);
    }
    if(i){const k=i*2;index.set([k-2,k-1,k,k,k-1,k+1],(i-1)*6);}
  }
  return {position,normal,uv,index};
}
