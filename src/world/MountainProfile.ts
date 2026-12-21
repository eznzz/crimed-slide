import {sampleAsphalt} from '../physics/SurfaceModel';
export const CHUNK=96, HALF_WIDTH=4.5;
export function roadX(s:number){return 22*(1-Math.cos(s/65))+12*(1-Math.cos(s/29))+9*(1-Math.cos(s/113));}
export function elevation(s:number){return 8*(1-Math.cos(s/110))+3*(1-Math.cos(s/48));}
export function slope(s:number){return 22/65*Math.sin(s/65)+12/29*Math.sin(s/29)+9/113*Math.sin(s/113);}
export function bank(s:number){return -.055*Math.tanh(70*(22/65**2*Math.cos(s/65)+12/29**2*Math.cos(s/29)+9/113**2*Math.cos(s/113)));}
export function offset(x:number,z:number){return (x-roadX(-z))/Math.hypot(1,slope(-z));}
export function height(x:number,z:number){const s=-z,o=offset(x,z);return elevation(s)+Math.max(-6,Math.min(6,o))*bank(s);}
export function terrain(x:number,z:number){const o=offset(x,z),d=Math.max(0,Math.abs(o)-HALF_WIDTH-1);return height(x,z)+(o<0?1:-1)*d*(.45+.22*Math.sin(-z/37))+Math.min(1,d/5)*2*Math.sin(x*.15+z*.09);}
export function mountainSurface(x:number,z:number){return Math.abs(offset(x,z))<=HALF_WIDTH?sampleAsphalt(.72):{...sampleAsphalt(0),friction:.42,roughness:1};}
