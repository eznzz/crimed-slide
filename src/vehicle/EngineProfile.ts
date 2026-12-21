export interface EngineProfile {curve:readonly (readonly [number,number])[];ratios:readonly number[];redline:number;inertia:number}
const base:EngineProfile={curve:[[900,110],[2000,190],[3500,324],[4500,367],[6000,335],[7000,259],[7600,0]],ratios:[3.32,1.90,1.31,1,.76],redline:7600,inertia:.32};
const profiles:Record<string,EngineProfile>={
 leaf:{curve:[[0,340],[3000,340],[6000,245],[10000,140],[11000,0]],ratios:[1.95],redline:11000,inertia:.25},
 elf:{curve:[[900,180],[1600,330],[2200,320],[3000,260],[3600,0]],ratios:[5.3,3.05,1.66,1,.76],redline:3600,inertia:.65},
 alphard:{curve:[[900,100],[2500,240],[4400,304],[5800,265],[6500,0]],ratios:[3.94,2.2,1.41,1,.7],redline:6500,inertia:.4},
 march:{curve:[[900,45],[2500,90],[3600,110],[5600,95],[6500,0]],ratios:[3.73,2.05,1.39,1.03,.82],redline:6500,inertia:.2},
 ae86:{curve:[[900,65],[3000,105],[4800,145],[6600,135],[7600,0]],ratios:[3.59,2.02,1.38,1,.86],redline:7600,inertia:.22},
 rx7:{curve:[[900,90],[3000,230],[5000,314],[6500,300],[8000,220],[8500,0]],ratios:[3.48,2.02,1.39,1,.81],redline:8500,inertia:.24},
 lc500:{curve:[[900,180],[3000,410],[4800,540],[7100,470],[7500,0]],ratios:[4.92,3.15,2.35,1.94,1.53,1.19,1,.8,.66,.6],redline:7500,inertia:.44},
 r34:{curve:[[900,100],[2500,240],[4400,392],[6800,300],[8000,240],[8200,0]],ratios:[3.83,2.36,1.69,1.31,1,.79],redline:8200,inertia:.34},
 gt3rs:{curve:[[900,120],[3500,320],[6300,465],[8500,430],[9000,400],[9200,0]],ratios:[3.75,2.38,1.72,1.34,1.11,.96,.84],redline:9200,inertia:.28},
 '180sx':{curve:[[900,80],[3000,210],[4800,275],[6500,220],[7600,0]],ratios:base.ratios,redline:7600,inertia:.26},
 s15:{curve:[[900,100],[3000,270],[4800,350],[6500,310],[7800,0]],ratios:[3.63,2.2,1.54,1.21,1,.77],redline:7800,inertia:.32},
 '911':{curve:[[900,100],[3500,260],[5500,350],[7000,310],[7800,0]],ratios:[3.5,2.06,1.41,1.13,.92,.75],redline:7800,inertia:.3}
};
export function engineProfile(id:string){return profiles[id]??base;}
export const MAX_POWER_PS=1000;
export function output(p:EngineProfile){
 let peak=0;for(let i=1;i<p.curve.length;i++){const [a,x]=p.curve[i-1],[b,y]=p.curve[i],m=(y-x)/(b-a);peak=Math.max(peak,a*x,b*y);if(m<0){const r=(m*a-x)/(2*m);if(r>a&&r<b)peak=Math.max(peak,r*(x+m*(r-a)));}}
 return {nm:Math.max(...p.curve.map(v=>v[1])),ps:peak/7023.5};
}
export function maxPowerScale(p:EngineProfile){return MAX_POWER_PS/output(p).ps;}
export function limitedPowerScale(p:EngineProfile,value:number){return Math.max(.25,Math.min(maxPowerScale(p),Number.isFinite(value)?value:1));}
