import {describe,it,expect} from 'vitest';
import {junctionAt,junctionChunk,driveIntervals,clampJunctionOffset,JUNCTION_PERIOD} from './JunctionLayout';
describe('junction layout',()=>{
 it('starts connected and returns to a connected road',()=>{
  expect(driveIntervals(160,.5)).toHaveLength(1);
  expect(driveIntervals(800,.5)).toHaveLength(1);
 });
 it('keeps both separated branches accessible',()=>{
  const intervals=driveIntervals(400,.5);
  expect(intervals).toHaveLength(2);
  for(const [a,b] of intervals){const o=(a+b)/2;expect(clampJunctionOffset(400,o,o,.5)).toBe(o);}
  expect(clampJunctionOffset(400,0,-27,.5)).toBe(intervals[0][1]);
 });
 it('repeats on chunk boundaries without entering tunnels',()=>{
  expect(junctionAt(160+JUNCTION_PERIOD)?.start).toBe(160+JUNCTION_PERIOD);
  for(let id=1;id<=4;id++)expect(junctionChunk(id)).toBeDefined();
  expect(junctionChunk(5)).toBeUndefined();
 });
});
