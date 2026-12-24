import {Buffer} from 'node:buffer';
import {describe,it,expect} from 'vitest';
import {filterShadowTile} from './ShadowTile';
describe('shadow tile parity',()=>{for(const n of [64,96,128])it('matches reference at '+n,()=>{const tile=new Float32Array(128*128);for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++)tile[y*128+x]=((x*17+y*31)%101)/100;const a=new Uint8Array(512*512*4).fill(73),b=a.slice();filterShadowTile(tile,new Float32Array(tile.length),a,n,128,256,false);filterShadowTile(tile,new Float32Array(tile.length),b,n,128,256,true);expect(Buffer.compare(Buffer.from(b.buffer,b.byteOffset,b.byteLength),Buffer.from(a.buffer,a.byteOffset,a.byteLength))).toBe(0);});});
