export const LANE_WIDTH=3.25,SHOULDER=.925,MARK_WIDTH=.15;
export type LaneCount=2|3;
export function crossSection(count:LaneCount){const half=count*LANE_WIDTH/2;return {halfWidth:half+SHOULDER,edge:half,centers:Array.from({length:count},(_,i)=>(i-(count-1)/2)*LANE_WIDTH),dividers:Array.from({length:count-1},(_,i)=>-half+(i+1)*LANE_WIDTH)};}
export const MAIN_LANES=[-LANE_WIDTH,0,LANE_WIDTH] as const;
export const MAIN_SECTION=crossSection(3);
export const MAIN_HALF_WIDTH=MAIN_SECTION.halfWidth;
export function taper(t:number){const u=Math.max(0,Math.min(1,t));return u*u*u*(10+u*(-15+6*u));}
export function transitionSection(from:LaneCount,to:LaneCount,t:number,side:-1|1){const a=crossSection(from),b=crossSection(to),u=taper(t),delta=(b.halfWidth-a.halfWidth)*u;return {left:-a.halfWidth+(side===-1?-2*delta:0),right:a.halfWidth+(side===1?2*delta:0)};}
