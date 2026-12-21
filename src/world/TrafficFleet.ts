export const trafficFleet=[
 {id:'gto',file:'traffic-mitsubishi_gto_twin_turbo.glb',length:4.56,weight:9,colors:['#ffffff'],paint:[]},
 {id:'laurel',file:'traffic-nissan_laurel_club_s_c35.glb',length:4.76,weight:9,colors:['#ffffff'],paint:[]},
 {id:'impreza',file:'traffic-subaru_impreza_wrx_sti_hatchback_grf-b.glb',length:4.42,weight:9,colors:['#ffffff'],paint:[]},
 {id:'altezza',file:'traffic-toyota_altezza_sxe10.glb',length:4.4,weight:9,colors:['#ffffff','#b8bdc5','#292d35','#344c70','#8c2935','#c6bca5'],paint:['Bodyunrefunblendbodyunrefunblend0301Mtl','Bonnetunrefunblendbonnetunrefunblend0091Mtl']},
 {id:'aristo',file:'traffic-toyota_aristo_v300_rs_limited.glb',length:4.8,weight:9,colors:['#ffffff'],paint:[]},
 {id:'vellfire',file:'traffic-toyota_vellfire.glb',length:4.93,weight:8,colors:['#ffffff'],paint:[]},
 {id:'elf',file:'2006_isuzu_elf.glb',length:6.2,weight:15,colors:['#eeeeee','#a8adb1','#315f93','#d4c5ac','#647e6e','#333333'],paint:['paint']}
] as const;
export type TrafficEntry=typeof trafficFleet[number];
export function chooseTraffic(value:number):TrafficEntry|undefined{let n=value*100;for(const entry of trafficFleet){if(n<entry.weight)return entry;n-=entry.weight;}return undefined;}
