export const cars=[
 {id:'240sx',name:'Nissan 240SX',file:'nissan-240sx.glb',length:4.6,cylinders:6,tone:1,exhaust:1,engine:'Approved I6'},
 {id:'180sx',name:'Nissan 180SX',file:'nissan_180sx.glb',length:4.52,cylinders:4,tone:1.15,exhaust:.88,engine:'K20A-inspired I4'},
 {id:'s15',name:'Nissan S15 Drift',file:'nissan_s15_drift.glb',length:4.45,cylinders:6,tone:.85,exhaust:1.15,engine:'RB26-inspired I6'},
 {id:'911',name:'Porsche 911 RWB',file:'porsche_911_rauh-welt.glb',length:4.3,cylinders:6,tone:1.3,exhaust:.92,engine:'GT3-inspired flat-six'}
] as const;
export type CarProfile=typeof cars[number];
export function selectCar(id:string|null):CarProfile{return cars.find(c=>c.id===id)??cars[0];}
