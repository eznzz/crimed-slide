export const cars=[
 {id:'240sx',name:'Nissan 240SX',file:'../vehicles/custom/nissan-240sx.glb',length:4.6,cylinders:6,tone:1,exhaust:1,engine:'Approved I6'},
 {id:'180sx',name:'Nissan 180SX',file:'../vehicles/custom/nissan_180sx.glb',length:4.52,cylinders:4,tone:1.15,exhaust:.88,engine:'K20A-inspired I4'},
 {id:'s15',name:'Nissan S15 Drift',file:'../vehicles/custom/nissan_s15_drift.glb',length:4.45,cylinders:6,tone:.85,exhaust:1.15,engine:'RB26-inspired I6'},
 {id:'911',name:'Porsche 911 RWB',file:'../vehicles/custom/porsche_911_rauh-welt.glb',length:4.3,cylinders:6,tone:1.3,exhaust:.92,engine:'GT3-inspired flat-six'}
,
 {id:'ae86',name:'Toyota Sprinter Trueno AE86',file:'../vehicles/custom/1985_toyota_sprinter_trueno_ae86.glb',length:4.2,cylinders:4,tone:1.3,exhaust:.85,engine:'4A-GE-inspired I4'},
 {id:'rx7',name:'Mazda RX-7 VeilSide',file:'../vehicles/custom/1997_veilside_fortune_mazda_rx-7_fd_tokyo_drift.glb',length:4.5,cylinders:4,tone:1.45,exhaust:1.1,engine:'Rotary-inspired approximation'},
 {id:'r34',name:'Nissan Skyline GT-R R34',file:'../vehicles/custom/nissan_skyline_gtr_r34_v-spec.glb',length:4.6,cylinders:6,tone:.85,exhaust:1.15,engine:'RB26-inspired I6'},
 {id:'gt3rs',name:'Porsche 911 GT3 RS',file:'../vehicles/custom/porsche_911_gt3_rs_weissach.glb',length:4.57,cylinders:6,tone:1.3,exhaust:.92,engine:'GT3-inspired flat-six'}
,
 {id:"stock-z432",name:"Nissan Fairlady Z 432",file:"../vehicles/stock/1969_nissan_fairlady_z_432.glb",length:4.115,cylinders:6,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-ae86",name:"Toyota Sprinter Trueno GT-Apex",file:"../vehicles/stock/1983_toyota_sprinter_trueno_gt-apex_ae86.glb",length:4.205,cylinders:4,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-fc3s",name:"Mazda Savanna RX-7 Infini III",file:"../vehicles/stock/1989_mazda_savanna_rx-7_infini_iii_fc3s.glb",length:4.335,cylinders:4,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-s13",name:"Nissan Silvia K’s S13",file:"../vehicles/stock/1990_nissan_silvia_ks_diamond_selection_s13.glb",length:4.47,cylinders:4,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-nsx",name:"Honda NSX-R",file:"../vehicles/stock/1997_honda_nsx-r.glb",length:4.43,cylinders:6,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-evo6",name:"Mitsubishi Lancer Evo VI GSR",file:"../vehicles/stock/1999_mitsubishi_lancer_evo_vi_gsr.glb",length:4.35,cylinders:4,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-s15",name:"Nissan Silvia S15",file:"../vehicles/stock/2000_nissan_silvia_s15.glb",length:4.445,cylinders:4,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-fd",name:"Mazda RX-7 Spirit R Type A",file:"../vehicles/stock/2002_mazda_rx-7_spirit_r_type_a_fd.glb",length:4.285,cylinders:4,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-r34",name:"Nissan Skyline GT-R V-Spec II Nür",file:"../vehicles/stock/2002_nissan_skyline_gt-r_v-spec_ii_nur_r34.glb",length:4.6,cylinders:6,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-sti",name:"Subaru Impreza WRX STI",file:"../vehicles/stock/2006_subaru_impreza_wrx_sti.glb",length:4.465,cylinders:4,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-m3",name:"BMW M3 E92",file:"../vehicles/stock/2008_bmw_m3_e92.glb",length:4.615,cylinders:8,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-abarth",name:"Abarth 500",file:"../vehicles/stock/2014_abarth_500_1.4_16v.glb",length:3.657,cylinders:4,tone:1,exhaust:1,engine:'Stock-inspired approximation'},
 {id:"stock-brz",name:"Subaru BRZ 2021",file:"../vehicles/stock/brz_2021.glb",length:4.265,cylinders:4,tone:1,exhaust:1,engine:'Stock-inspired approximation'}
] as const;
export type CarProfile=typeof cars[number];
export function selectCar(id:string|null):CarProfile{return cars.find(c=>c.id===id)??cars[0];}

// Forward-axis corrections from in-game visual feedback, relative to automatic length alignment.
export function importedYawCorrection(id:string){return ['ae86','rx7','r34','gt3rs','stock-brz','stock-abarth','stock-sti','stock-r34','stock-evo6','stock-fc3s','stock-z432','stock-fd'].includes(id)?Math.PI:0;}

export const civilianIds=[] as const;
export const isFwd=(id:string)=>id==='stock-abarth';
