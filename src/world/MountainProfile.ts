import {sampleAsphalt} from '../physics/SurfaceModel';
export const CHUNK=96, HALF_WIDTH=3.6;
const bends=[[28,24],[13,15],[9,53]] as const;
export function roadX(s:number){return bends.reduce((x,[a,l])=>x+a*(1-Math.cos(s/l)),0);}
export function elevation(s:number){return 8*(1-Math.cos(s/110))+3*(1-Math.cos(s/48));}
export function slope(s:number){return bends.reduce((x,[a,l])=>x+a/l*Math.sin(s/l),0);}
export function curvature(s:number){return bends.reduce((x,[a,l])=>x+a/(l*l)*Math.cos(s/l),0)/Math.pow(1+slope(s)**2,1.5);}
export function bank(s:number){return -.075*Math.tanh(22*curvature(s));}
export function offset(x:number,z:number){return (x-roadX(-z))/Math.hypot(1,slope(-z));}
export function height(x:number,z:number){const s=-z,o=offset(x,z);return elevation(s)+Math.max(-6,Math.min(6,o))*bank(s);}
export function terrain(x:number,z:number){const o=offset(x,z),d=Math.max(0,Math.abs(o)-HALF_WIDTH-1);return height(x,z)+(o<0?1:-1)*d*(.45+.22*Math.sin(-z/37))+Math.min(1,d/5)*2*Math.sin(x*.15+z*.09);}
export function mountainSurface(x:number,z:number){return Math.abs(offset(x,z))<=HALF_WIDTH?sampleAsphalt(.72):{...sampleAsphalt(0),friction:.42,roughness:1};}
