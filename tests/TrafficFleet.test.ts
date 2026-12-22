import {it,expect} from 'vitest';import {trafficFleet,chooseTraffic} from '../src/world/TrafficFleet';
it('matches approved distribution and palette',()=>{const counts:Record<string,number>={};for(let i=0;i<10000;i++){const id=chooseTraffic((i+.5)/10000)?.id??'empty';counts[id]=(counts[id]??0)+1;}expect(counts).toEqual({gto:1184,impreza:1184,altezza:1185,aristo:1184,vellfire:1052,empty:4211});expect(trafficFleet.reduce((n,e)=>n+e.colors.length,0)).toBe(10);});

it('uses only the remaining V10 fleet',()=>{expect(trafficFleet.map(e=>e.id)).toEqual(['gto','impreza','altezza','aristo','vellfire']);expect(new Set(trafficFleet.map(e=>e.file)).size).toBe(5);});
