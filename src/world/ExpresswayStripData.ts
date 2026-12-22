import {MAIN_SECTION,MARK_WIDTH} from './RoadCrossSection';
import {CHUNK,HALF_WIDTH,point,tunnel} from './ExpresswayProfile';
export type StripData={position:Float32Array;uv:Float32Array;index:Uint16Array;normal:Float32Array};
export function stripData(start:number,end:number,a:number,b:number,ya:number,yb:number):StripData{
 const rows=Math.ceil((end-start)/2),position=new Float32Array((rows+1)*6),uv=new Float32Array((rows+1)*4),index=new Uint16Array(rows*6);
 let v=0,u=0,k=0;for(let i=0;i<=rows;i++){const s=start+(end-start)*i/rows;for(const [o,h] of [[a,ya],[b,yb]]){const p=point(s,o);position[v++]=p.x;position[v++]=p.y+h;position[v++]=p.z;uv[u++]=a===b?h/2:o/2;uv[u++]=s/2;}if(i){const n=i*2;index.set([n-2,n-1,n,n,n-1,n+1],k);k+=6;}}
 const normal=new Float32Array(position.length);
 for(let i=0;i<index.length;i+=3){const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,ux=position[b]-position[a],uy=position[b+1]-position[a+1],uz=position[b+2]-position[a+2],vx=position[c]-position[a],vy=position[c+1]-position[a+1],vz=position[c+2]-position[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const j of [a,b,c]){normal[j]+=x;normal[j+1]+=y;normal[j+2]+=z;}}
 for(let i=0;i<normal.length;i+=3){const n=Math.hypot(normal[i],normal[i+1],normal[i+2])||1;normal[i]/=n;normal[i+1]/=n;normal[i+2]/=n;}
 return {position,uv,index,normal};
}
export function chunkStrips(id:number){const a=id*CHUNK,b=a+CHUNK,w=HALF_WIDTH,inside=tunnel(a+1),h=inside?5.8:1.05;const data=[stripData(a,b,-w,w,0,0)];for(const side of [-1,1]){const o=side*w;data.push(stripData(a,b,inside?o+side*.7:o,inside?o+side*.7:o,inside?.48:0,h),stripData(a,b,inside?o+side*.7:o,inside?o+side*1.05:o+side*.35,h,h),stripData(a,b,side*MAIN_SECTION.edge-MARK_WIDTH/2,side*MAIN_SECTION.edge+MARK_WIDTH/2,.02,.02));}if(inside)data.push(stripData(a,b,-w-.7,w+.7,5.8,5.8));for(let s=Math.floor(a/24)*24;s<b;s+=24)if(s+7>a)for(const o of MAIN_SECTION.dividers)data.push(stripData(Math.max(a,s),Math.min(b,s+7),o-MARK_WIDTH/2,o+MARK_WIDTH/2,.02,.02));if(inside)for(const side of [-1,1]){const o=side*w,edge=side*(w+.7),base=side*(w+.12);data.push(stripData(a,b,o,base,0,.12),stripData(a,b,base,base,.12,.48),stripData(a,b,base,edge,.48,.48),stripData(a,b,side*(w+.18),side*(w+.18),.48,.57));}return data;}
