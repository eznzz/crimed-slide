import type {RoadSampler} from './JunctionStripData';
export type BarrierPlacement={x:number;y:number;z:number;yaw:number;pitch:number;length:number};
/** Fit each section to the chord between shared station endpoints.
 * Asset axis and dimensions are resolved separately by the renderer. */
export function barrierPlacements(start:number,end:number,edge:(s:number)=>number,point:RoadSampler,nominalLength:number):BarrierPlacement[]{
  if(![start,end,nominalLength].every(Number.isFinite)||end<=start||nominalLength<=0) throw new RangeError('Invalid barrier extent');
  const count=Math.ceil((end-start)/nominalLength);
  if(count>10000) throw new RangeError('Too many barrier sections');
  const result:BarrierPlacement[]=[];
  for(let i=0;i<count;i++){
    const a=start+(end-start)*i/count,b=i===count-1?end:start+(end-start)*(i+1)/count;
    const p=point(a,edge(a)),q=point(b,edge(b));
    const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,h=Math.hypot(dx,dz),length=Math.hypot(h,dy);
    if(!Number.isFinite(length)||h<=0) throw new RangeError('Invalid barrier chord');
    result.push({x:(p.x+q.x)/2,y:(p.y+q.y)/2,z:(p.z+q.z)/2,yaw:Math.atan2(dx,dz),pitch:-Math.atan2(dy,h),length});
  }
  return result;
}
