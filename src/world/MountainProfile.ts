import {sampleAsphalt} from '../physics/SurfaceModel';
export const CHUNK=96,HALF_WIDTH=3.6;
const PERIOD=192,STEP=.5,N=PERIOD/STEP,W=2*Math.PI/PERIOD;
export function heading(s:number){return 1.82*Math.sin(W*s)+.12*Math.sin(3*W*s);}
export function curvature(s:number){return W*(1.82*Math.cos(W*s)+.36*Math.cos(3*W*s));}
const xs=[0],zs=[0];for(let i=0;i<N;i++){const a=heading((i+.5)*STEP);xs.push(xs[i]+STEP*Math.sin(a));zs.push(zs[i]-STEP*Math.cos(a));}
const advance=zs[N];
export function center(s:number){const cycle=Math.floor(s/PERIOD),u=(s-cycle*PERIOD)/STEP,i=Math.min(N-1,Math.floor(u)),f=u-i;return {x:xs[i]+(xs[i+1]-xs[i])*f,z:cycle*advance+zs[i]+(zs[i+1]-zs[i])*f};}
export function elevation(s:number){return .045*s+5*Math.sin(s/65)+2.5*Math.sin(s/23)-.8*Math.sin(s/9);}
export function bank(s:number){return -.09*Math.tanh(18*curvature(s));}
export function point(s:number,o=0){const c=center(s),a=heading(s);return {x:c.x+o*Math.cos(a),z:c.z+o*Math.sin(a),y:elevation(s)+Math.max(-6,Math.min(6,o))*bank(s)};}
export function project(x:number,z:number){const cycle=Math.round(z/advance);let best=Infinity,s=0;for(let k=cycle-2;k<=cycle+2;k++){for(let i=0;i<N;i+=8){const dx=x-xs[i],dz=z-(k*advance+zs[i]),d=dx*dx+dz*dz;if(d<best){best=d;s=k*PERIOD+i*STEP;}}}let start=s;for(let i=-8;i<=8;i++){const q=start+i*STEP,c=center(q),d=(x-c.x)**2+(z-c.z)**2;if(d<best){best=d;s=q;}}const c=center(s),a=heading(s);s+=(x-c.x)*Math.sin(a)-(z-c.z)*Math.cos(a);const q=center(s),h=heading(s);return {s,o:(x-q.x)*Math.cos(h)+(z-q.z)*Math.sin(h),nx:Math.cos(h),nz:Math.sin(h)};}
export function height(x:number,z:number){const {s,o}=project(x,z);return point(s,o).y;}
export function terrainAt(s:number,o:number){const d=Math.max(0,Math.abs(o)-HALF_WIDTH-1);return point(s,o).y+(o<0?1:-1)*d*.55+Math.min(1,d/4)*Math.sin(s*.13+o*.5);}
export function mountainSurface(x:number,z:number){return Math.abs(project(x,z).o)<=HALF_WIDTH?sampleAsphalt(.72):{...sampleAsphalt(0),friction:.42,roughness:1};}
