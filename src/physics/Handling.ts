const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function steeringTarget(input:number,speed:number){
 // Retain countersteer authority at speed; reduce abrupt keyboard inputs.
 return clamp(input,-1,1)*(0.72-0.18*clamp(speed/35,0,1));
}
export function relaxSlip(previous:number,target:number,dt:number,speed:number,length:number){
 return previous+(target-previous)*(1-Math.exp(-dt*Math.max(3,speed)/length));
}
