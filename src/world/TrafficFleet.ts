export const trafficFleet=[
 {id:'march',weight:25,colors:['#e3b94b','#8db8ce','#df829b','#8dba91','#e9e9e6','#b53237'],paint:['Light_Blue']},
 {id:'leaf',weight:24,colors:['#b32632','#dedfe1','#25282c','#315f93','#777c83','#d4c5ac'],paint:['CarPaint']},
 {id:'elf',weight:15,colors:['#eeeeee','#a8adb1','#315f93','#d4c5ac','#647e6e','#333333'],paint:['paint']},
 {id:'ae86',weight:4,colors:['#f5f5f5','#b53237'],paint:['AE86MI_1163010001_002']}
] as const;
export type TrafficEntry=typeof trafficFleet[number];
export function chooseTraffic(value:number):TrafficEntry|undefined{let n=value*100;for(const entry of trafficFleet){if(n<entry.weight)return entry;n-=entry.weight;}return undefined;}
