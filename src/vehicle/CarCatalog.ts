export const cars=[
 {id:'240sx',name:'Nissan 240SX',file:'nissan-240sx.glb',length:4.6,cylinders:6,tone:1,exhaust:1,engine:'Approved I6'},
 {id:'180sx',name:'Nissan 180SX',file:'nissan_180sx.glb',length:4.52,cylinders:4,tone:1.15,exhaust:.88,engine:'K20A-inspired I4'},
 {id:'s15',name:'Nissan S15 Drift',file:'nissan_s15_drift.glb',length:4.45,cylinders:6,tone:.85,exhaust:1.15,engine:'RB26-inspired I6'},
 {id:'911',name:'Porsche 911 RWB',file:'porsche_911_rauh-welt.glb',length:4.3,cylinders:6,tone:1.3,exhaust:.92,engine:'GT3-inspired flat-six'}
,
 {id:'ae86',name:'Toyota Sprinter Trueno AE86',file:'1985_toyota_sprinter_trueno_ae86.glb',length:4.2,cylinders:4,tone:1.3,exhaust:.85,engine:'4A-GE-inspired I4'},
 {id:'rx7',name:'Mazda RX-7 VeilSide',file:'1997_veilside_fortune_mazda_rx-7_fd_tokyo_drift.glb',length:4.5,cylinders:4,tone:1.45,exhaust:1.1,engine:'Rotary-inspired approximation'},
 {id:'lc500',name:'Lexus LC 500',file:'lexus_lc-500.glb',length:4.77,cylinders:8,tone:.8,exhaust:1.15,engine:'2UR-inspired V8'},
 {id:'r34',name:'Nissan Skyline GT-R R34',file:'nissan_skyline_gtr_r34_v-spec.glb',length:4.6,cylinders:6,tone:.85,exhaust:1.15,engine:'RB26-inspired I6'},
 {id:'gt3rs',name:'Porsche 911 GT3 RS',file:'porsche_911_gt3_rs_weissach.glb',length:4.57,cylinders:6,tone:1.3,exhaust:.92,engine:'GT3-inspired flat-six'}
,
 {id:'leaf',name:'Nissan Leaf SV Plus',file:'2023_nissan_leaf_sv_plus.glb',length:4.48,cylinders:4,tone:1,exhaust:0,engine:'Electric FWD'},
 {id:'elf',name:'Isuzu Elf',file:'2006_isuzu_elf.glb',length:6.2,cylinders:4,tone:.55,exhaust:1.4,engine:'Diesel I4 RWD'},
 {id:'alphard',name:'Toyota Alphard G MZ',file:'2003_toyota_alphard_g_mz.glb',length:4.8,cylinders:6,tone:.75,exhaust:.8,engine:'V6 FWD'},
 {id:'march',name:'Nissan March K12',file:'2004_nissan_march__micra_1.2_k12.glb',length:3.72,cylinders:4,tone:1.2,exhaust:.65,engine:'I4 FWD'}
] as const;
export type CarProfile=typeof cars[number];
export function selectCar(id:string|null):CarProfile{return cars.find(c=>c.id===id)??cars[0];}

// Forward-axis corrections from in-game visual feedback, relative to automatic length alignment.
export function importedYawCorrection(id:string){return ['ae86','rx7','lc500','r34','gt3rs'].includes(id)?Math.PI:0;}

export const civilianIds=['leaf','elf','alphard','march'] as const;
export const isFwd=(id:string)=>['leaf','alphard','march'].includes(id);
