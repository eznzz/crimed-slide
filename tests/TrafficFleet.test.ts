import {it,expect} from 'vitest';import {trafficFleet,chooseTraffic} from '../src/world/TrafficFleet';
it('matches approved distribution and palette',()=>{const counts:Record<string,number>={};for(let i=0;i<10000;i++){const id=chooseTraffic((i+.5)/10000)?.id??'empty';counts[id]=(counts[id]??0)+1;}expect(counts).toEqual({gto:900,laurel:900,impreza:900,altezza:900,aristo:900,vellfire:800,elf:1500,empty:3200});expect(trafficFleet.reduce((n,e)=>n+e.colors.length,0)).toBe(17);});

it('uses only the replacement fleet and Isuzu',()=>{expect(trafficFleet.map(e=>e.id)).toEqual(['gto','laurel','impreza','altezza','aristo','vellfire','elf']);expect(new Set(trafficFleet.map(e=>e.file)).size).toBe(7);});
