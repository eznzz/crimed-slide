import {it,expect} from 'vitest';import {trafficFleet,chooseTraffic,chooseTrafficColor,chooseTownAceColor} from '../src/world/TrafficFleet';
it('matches approved distribution and palette',()=>{const counts:Record<string,number>={};for(let i=0;i<10000;i++){const id=chooseTraffic((i+.5)/10000)?.id??'empty';counts[id]=(counts[id]??0)+1;}expect(counts).toEqual({gto:1184,impreza:1184,aristo:1185,townace:1184,npr:1052,empty:4211});for(const e of trafficFleet)expect(e.colors).toEqual(e.id==='townace'?['#e8e7e2','#b4b9bf','#64696e']:['#e8e7e2','#b4b9bf','#64696e','#202124','#b9a68a']);const paletteCounts=[0,0,0,0,0];for(let i=0;i<10000;i++)paletteCounts[chooseTrafficColor((i+.5)/10000)]++;expect(paletteCounts).toEqual([3000,2500,2000,2000,500]);});

it('uses only the new V15 fleet',()=>{expect(trafficFleet.map(e=>e.id)).toEqual(['gto','impreza','aristo','townace','npr']);expect(new Set(trafficFleet.map(e=>e.file)).size).toBe(5);});

it('uses exactly three TownAce paint colors with the intended distribution',()=>{const counts=[0,0,0];for(let i=0;i<10000;i++)counts[chooseTownAceColor((i+.5)/10000)]++;expect(counts).toEqual([5000,3000,2000]);});
