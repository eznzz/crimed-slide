import {it,expect} from 'vitest';
import {AdaptiveQuality} from '../src/rendering/AdaptiveQuality';
it('requires sustained pressure and slower recovery',()=>{
 const q=new AdaptiveQuality(1,1);
 expect(q.update(40,30)).toBe(1);
 expect(q.update(40,30)).toBeCloseTo(.9);
 for(let i=0;i<4;i++)expect(q.update(60,16)).toBeCloseTo(.9);
 expect(q.update(60,16)).toBeCloseTo(.95);
});
it('respects resolution floor and ceiling',()=>{
 const q=new AdaptiveQuality(1,1);
 for(let i=0;i<30;i++)q.update(30,40);
 expect(q.scale).toBe(.5);
 for(let i=0;i<100;i++)q.update(60,16);
 expect(q.scale).toBe(1);
});

it('preserves Wangan resolution floor and custom step across resize',()=>{const q=new AdaptiveQuality(1,1,.85,.05);q.update(40,30);expect(q.update(40,30)).toBeCloseTo(.95);for(let i=0;i<20;i++)q.update(40,30);expect(q.scale).toBeCloseTo(.85);q.setCeiling(.7);expect(q.scale).toBeCloseTo(.7);q.setCeiling(1);expect(q.scale).toBeCloseTo(.85);});
