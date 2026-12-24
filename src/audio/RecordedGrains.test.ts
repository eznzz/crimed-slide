import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const root='public/audio/engines/source/str6sr20/player/';
const read=(file:string)=>readFileSync(root+file);
const bank=JSON.parse(read('grains.json').toString()) as {tracks:{name:string;file:string;grains:number[][]}[]};
const streams=JSON.parse(read('streams.json').toString()) as {file:string;samples:number;rate:number}[];
describe('original SR20 bank',()=>{
 it('contains all six independent granular channels',()=>{
 expect(bank.tracks.map(t=>t.name).sort()).toEqual(['engine_accel','engine_decel','engine_idle','exhaust_accel','exhaust_decel','exhaust_idle']);
 });
 it('has valid original grain offsets, frequencies and durations',()=>{
 for(const t of bank.tracks){
 const s=streams.find(s=>s.file===t.file)!;
 expect(s).toBeDefined();
 const expected:Record<string,number>={"engine_accel":394,"engine_decel":270,"engine_idle":9,"exhaust_accel":388,"exhaust_decel":289,"exhaust_idle":5};
 expect(t.grains.length).toBe(expected[t.name]);
 let last=-1;
 for(const [offset,hz,duration] of t.grains){
 expect(offset).toBeGreaterThan(last);
 expect(hz).toBeGreaterThan(0);
 expect(duration).toBeGreaterThan(0);
 expect(offset+duration).toBeLessThanOrEqual(s.samples/s.rate+.001);
 last=offset;
 }
 }
 });
 it('matches the eight original PCM streams',()=>{
 expect(streams.length).toBe(8);
 for(const s of streams){
 const b=read(s.file);
 expect(b.toString('ascii',0,4)).toBe('RIFF');
 expect(b.toString('ascii',8,12)).toBe('WAVE');
 let pos=12,fmt=false,data=false;
 while(pos+8<=b.length){
 const tag=b.toString('ascii',pos,pos+4),size=b.readUInt32LE(pos+4),start=pos+8;
 expect(start+size).toBeLessThanOrEqual(b.length);
 if(tag==='fmt '){expect(b.readUInt16LE(start)).toBe(1);expect(b.readUInt16LE(start+2)).toBe(1);expect(b.readUInt32LE(start+4)).toBe(s.rate);expect(b.readUInt16LE(start+14)).toBe(16);fmt=true;}
 if(tag==='data'){expect(size).toBe(s.samples*2);data=true;}
 pos=start+size+(size%2);
 }
 expect(fmt&&data).toBe(true);
 }
 });
});
