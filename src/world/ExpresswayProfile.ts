import {sampleAsphalt} from '../physics/SurfaceModel';
import {MAIN_HALF_WIDTH} from './RoadCrossSection';
export const CHUNK=160,HALF_WIDTH=MAIN_HALF_WIDTH;
const x=(s:number)=>48*(1-Math.cos(s/240))+24*(1-Math.cos(s/95));
const dx=(s:number)=>48/240*Math.sin(s/240)+24/95*Math.sin(s/95);
const ddx=(s:number)=>48/240**2*Math.cos(s/240)+24/95**2*Math.cos(s/95);
export function tunnel(s:number){const k=((Math.floor(s/CHUNK)%12)+12)%12;return k>=5&&k<=7;}
export function point(s:number,o=0){const d=dx(s),n=Math.hypot(1,d);return {x:x(s)+o/n,z:-s+o*d/n,y:3*Math.sin(s/310)+1.2*Math.sin(s/120)-o*.035*Math.tanh(ddx(s)*180)};}
export function project(px:number,pz:number){let s=-pz;for(let i=0;i<5;i++){const d=dx(s);s-=((x(s)-px)*d+s+pz)/(1+d*d+(x(s)-px)*ddx(s));}const d=dx(s),n=Math.hypot(1,d),nx=1/n,nz=d/n;return {s,o:(px-x(s))*nx+(pz+s)*nz,nx,nz};}
export function height(x:number,z:number){const p=project(x,z);return point(p.s,p.o).y;}
export function tunnelBlend(s:number){const boundary=Math.round(s/CHUNK)*CHUNK,a=Number(tunnel(boundary-1)),b=Number(tunnel(boundary+1));const t=Math.max(0,Math.min(1,(s-boundary+80)/160));return a+(b-a)*t*t*(3-2*t);}
export function surface(x:number,z:number){const p=project(x,z);return sampleAsphalt(.45-.33*tunnelBlend(p.s));}

// Shared visual fixture layout; no effect on physical road surface.
export const STREET_LIGHT_COLOR=0xffdfad,TUNNEL_FIXTURE_SPACING=16;

export const TUNNEL_FIXTURE_OFFSET=2.65,TUNNEL_FIXTURE_HEIGHT=6.35;
export const UNDERPASS_FIXTURE_SPACING=24,UNDERPASS_FIXTURE_OFFSET=4.5,UNDERPASS_FIXTURE_HEIGHT=6.14;
export function isUnderpassChunk(id:number){const k=((id%12)+12)%12;return k===3||k===4;}

// Shared emitting-surface offsets, measured from diffuser center.
export const TUNNEL_DIFFUSER_THICKNESS=.07,UNDERPASS_DIFFUSER_THICKNESS=.12;
export const FIXTURE_SOURCE_GAP=.01,FIXTURE_HALO_GAP=.015;
