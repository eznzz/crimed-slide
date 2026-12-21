// Smooth combined-slip curve: peak at normalized slip 1, then sliding plateau.
export function gripCurve(slip:number,sliding:number){
 const x=Math.abs(slip);
 if(x<=1)return Math.sin(x*Math.PI/2);
 return sliding+(1-sliding)*Math.exp(-1.5*(x-1)**2);
}
export function tireForces(slipRatio:number,slipAngle:number,load:number,mu:number,wetness=0,slidingDry=0.85){
 const limit=Math.max(0,load*mu);
 const x=slipRatio/0.13,y=-Math.tan(slipAngle)/0.18;
 const magnitude=Math.hypot(x,y);
 if(magnitude<1e-9)return {longitudinal:0,lateral:0};
 const sliding=slidingDry-0.13*Math.max(0,Math.min(1,wetness));
 const force=limit*gripCurve(magnitude,sliding);
 return {longitudinal:force*x/magnitude,lateral:force*y/magnitude};
}
