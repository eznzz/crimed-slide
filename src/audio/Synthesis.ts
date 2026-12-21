export const unit=(x:number)=>Math.max(0,Math.min(1,x));
export function firingHz(rpm:number){return Math.max(0,rpm)/30;}
export function limiterActive(rpm:number,throttle:number,previous:boolean,redline=7600){return throttle>.65&&rpm>=(redline-(previous?300:150));}
export function impactLevel(speed:number){return unit((speed-1)/11);}
