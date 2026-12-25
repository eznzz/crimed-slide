import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {impactBank,impactGroup} from './CollisionAudio';
import {worldMix} from './WorldMix';
test('collision audition routes impacts and scrape only during active driving',()=>{
 const source=readFileSync('src/audio/DrivingAudio.ts','utf8');
 expect(source).toContain('if(this.active)this.collisions?.impact(speed,side)');
 expect(source).toContain('if(this.active)this.collisions?.contact(speed,side)');
 expect(source).toContain('this.collisions?.update(this.active)');
 expect(worldMix.collision).toBeGreaterThan(0);
 expect(worldMix.collision).toBeLessThanOrEqual(1);
});
test('collision recordings are packaged as WAV assets',()=>{
 for(const name of ['metalgong.wav','tomb.wav','sp_sidemetal.wav',...impactBank]){
 const data=readFileSync('public/audio/collisions/'+name);
 expect(data.length).toBeGreaterThan(44);
 expect(data.toString('ascii',0,4)).toBe('RIFF');
 expect(data.toString('ascii',8,12)).toBe('WAVE');
 }
});

test('V7 severity and direction selection',()=>{expect(impactGroup(.5,0)).toBe('fb_soft');expect(impactGroup(3,1)).toBe('side_med');expect(impactGroup(8,-1)).toBe('side_hard');for(const d of ['fb','side'])for(const s of ['soft','med','hard'])expect(impactBank.filter(n=>n.startsWith(d+'_'+s))).toHaveLength(3);});
