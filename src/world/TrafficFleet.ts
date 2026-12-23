export const neutralTrafficColors=['#e8e7e2','#b4b9bf','#64696e','#202124','#b9a68a'] as const;
export const townAceTrafficColors=['#e8e7e2','#b4b9bf','#64696e'] as const;
export function chooseTownAceColor(value:number){return value<.50?0:value<.80?1:2;}
export function chooseTrafficColor(value:number){return value<.30?0:value<.55?1:value<.75?2:value<.95?3:4;}
export const trafficFleet=[
 {id:'gto',file:'traffic-mitsubishi_gto_twin_turbo.glb',length:4.56,weight:9,colors:neutralTrafficColors,paint:['Untitled1331Mtl']},
 {id:'impreza',file:'traffic-subaru_impreza_wrx_sti_hatchback_grf-b.glb',length:4.42,weight:9,colors:neutralTrafficColors,paint:['Subarugrb0011Mtl','Subarugrb0131Mtl']},
 {id:'aristo',file:'traffic-toyota_aristo_v300_rs_limited.glb',length:4.8,weight:9,colors:neutralTrafficColors,paint:['New_Material']},
 {id:'townace',file:'traffic_2005_toyota_townace_gl.glb',length:4.44,weight:9,colors:townAceTrafficColors,paint:['Material']},
 {id:'npr',file:'traffic_2017_isuzu_npr.glb',length:5.9,weight:8,colors:neutralTrafficColors,paint:[]},
] as const;
export type TrafficEntry=typeof trafficFleet[number];
export function chooseTraffic(value:number):TrafficEntry|undefined{let n=value*76;for(const entry of trafficFleet){if(n<entry.weight)return entry;n-=entry.weight;}return undefined;}
