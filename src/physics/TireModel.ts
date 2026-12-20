export function tireForces(slipRatio:number, slipAngle:number, load:number, mu:number){
 const limit=Math.max(0,load*mu);
 let longitudinal=limit*Math.tanh(7*slipRatio);
 let lateral=-limit*Math.tanh(5*slipAngle);
 const magnitude=Math.hypot(longitudinal,lateral);
 if(magnitude>limit&&magnitude>0){longitudinal*=limit/magnitude;lateral*=limit/magnitude;}
 return {longitudinal,lateral};
}
