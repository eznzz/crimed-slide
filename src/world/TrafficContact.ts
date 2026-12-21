export type ContactState={x:number;z:number;yaw:number;vx:number;vz:number;yawRate:number};
type Pose={x:number;z:number;yaw:number};
// SAT for oriented rectangles with optional reciprocal dynamic contact.
export function resolveTrafficContact(q:ContactState,length:number,width:number,p:Pose,npcLength:number,npcWidth:number,speed:number,npc?:ContactState,playerMass=1500,npcMass=1500){
 const axes=(a:number)=>[[Math.cos(a),-Math.sin(a)],[Math.sin(a),Math.cos(a)]];
 const a=axes(q.yaw),b=axes(p.yaw),dx=q.x-p.x,dz=q.z-p.z;
 if(Math.hypot(dx,dz)>length+npcLength)return 0;
 let depth=Infinity,nx=0,nz=0;
 for(const [x,z] of [...a,...b]){
 const radius=(v:number[][],w:number,l:number)=>Math.abs(x*v[0][0]+z*v[0][1])*w/2+Math.abs(x*v[1][0]+z*v[1][1])*l/2;
 const d=dx*x+dz*z,overlap=radius(a,width,length)+radius(b,npcWidth,npcLength)-Math.abs(d);
 if(overlap<=0)return 0;if(overlap<depth){depth=overlap;nx=x*(d<0?-1:1);nz=z*(d<0?-1:1);}
 }
 const share=npc?npcMass/(playerMass+npcMass):1;const correction=depth+.005;q.x+=nx*correction*share;q.z+=nz*correction*share;if(npc){npc.x-=nx*correction*(1-share);npc.z-=nz*correction*(1-share);}
 const vx=npc?.vx??-Math.sin(p.yaw)*speed,vz=npc?.vz??-Math.cos(p.yaw)*speed,closing=(q.vx-vx)*nx+(q.vz-vz)*nz;
 if(closing>=0)return 0;const impulse=-(npc?1.08:1.12)*closing*share;q.vx+=impulse*nx;q.vz+=impulse*nz;if(npc){npc.vx+=1.08*closing*(1-share)*nx;npc.vz+=1.08*closing*(1-share)*nz;}if(npc){const tangentX=-nz,tangentZ=nx;const lever=Math.max(-length*.45,Math.min(length*.45,-(dx*tangentX+dz*tangentZ)*.5));const otherLever=Math.max(-npcLength*.45,Math.min(npcLength*.45,(dx*tangentX+dz*tangentZ)*.5));q.yawRate+=Math.max(-2,Math.min(2,-impulse*lever*12/(length*length+width*width)));npc.yawRate+=Math.max(-2,Math.min(2,impulse*playerMass/npcMass*otherLever*12/(npcLength*npcLength+npcWidth*npcWidth)));}else q.yawRate*=.65;return -closing;
}
