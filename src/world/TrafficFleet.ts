export const neutralTrafficColors=['#e8e7e2','#b4b9bf','#64696e','#202124','#b9a68a'] as const;
export function chooseTrafficColor(value:number){return value<.30?0:value<.55?1:value<.75?2:value<.95?3:4;}
export const trafficFleet=[
 {id:'gto',file:'traffic-mitsubishi_gto_twin_turbo.glb',length:4.56,weight:9,colors:neutralTrafficColors,paint:['Untitled0011Mtl']},
 {id:'impreza',file:'traffic-subaru_impreza_wrx_sti_hatchback_grf-b.glb',length:4.42,weight:9,colors:neutralTrafficColors,paint:['Subarugrb0011Mtl','Subarugrb0131Mtl']},
 {id:'altezza',file:'traffic-toyota_altezza_sxe10.glb',length:4.4,weight:9,colors:neutralTrafficColors,paint:['Bodyunrefunblendbodyunrefunblend0301Mtl','Bonnetunrefunblendbonnetunrefunblend0091Mtl']},
 {id:'aristo',file:'traffic-toyota_aristo_v300_rs_limited.glb',length:4.8,weight:9,colors:neutralTrafficColors,paint:['Jzs1610011_diff']},
 {id:'vellfire',file:'traffic-toyota_vellfire.glb',length:4.93,weight:8,colors:neutralTrafficColors,paint:['Mesh1_diff','New_Material']},
] as const;
export type TrafficEntry=typeof trafficFleet[number];
export function chooseTraffic(value:number):TrafficEntry|undefined{let n=value*76;for(const entry of trafficFleet){if(n<entry.weight)return entry;n-=entry.weight;}return undefined;}
