export type ContactState={x:number;z:number;yaw:number;vx:number;vz:number;yawRate:number};
type Pose={x:number;z:number;yaw:number};
// SAT for two oriented rectangles; kinematic NPC, player-only impulse.
export function resolveTrafficContact(q:ContactState,length:number,width:number,p:Pose,npcLength:number,npcWidth:number,speed:number){
 const axes=(a:number)=>[[Math.cos(a),-Math.sin(a)],[Math.sin(a),Math.cos(a)]];
 const a=axes(q.yaw),b=axes(p.yaw),dx=q.x-p.x,dz=q.z-p.z;
 if(Math.hypot(dx,dz)>length+npcLength)return 0;
 let depth=Infinity,nx=0,nz=0;
 for(const [x,z] of [...a,...b]){
 const radius=(v:number[][],w:number,l:number)=>Math.abs(x*v[0][0]+z*v[0][1])*w/2+Math.abs(x*v[1][0]+z*v[1][1])*l/2;
 const d=dx*x+dz*z,overlap=radius(a,width,length)+radius(b,npcWidth,npcLength)-Math.abs(d);
 if(overlap<=0)return 0;if(overlap<depth){depth=overlap;nx=x*(d<0?-1:1);nz=z*(d<0?-1:1);}
 }
 q.x+=nx*(depth+.005);q.z+=nz*(depth+.005);
 const vx=-Math.sin(p.yaw)*speed,vz=-Math.cos(p.yaw)*speed,closing=(q.vx-vx)*nx+(q.vz-vz)*nz;
 if(closing>=0)return 0;q.vx-=1.12*closing*nx;q.vz-=1.12*closing*nz;q.yawRate*=.65;return -closing;
}
