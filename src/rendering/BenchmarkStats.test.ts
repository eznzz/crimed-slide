import {describe,it,expect} from 'vitest';
import {benchmarkStats} from './BenchmarkStats';
describe('benchmarkStats',()=>{
 it('passes a steady 60+ fps window',()=>{const r=benchmarkStats(Array(600).fill(16));expect(r.fps).toBe(62.5);expect(r.low).toBe(62.5);expect(Object.values(r.targets).every(Boolean)).toBe(true);});
 it('detects long frames and computes the worst one percent',()=>{const r=benchmarkStats([...Array(99).fill(16),100]);expect(r.p95).toBe(16);expect(r.p99).toBe(16);expect(r.low).toBe(10);expect(r.slowFrames).toBe(1);expect(r.targets.slowFrames).toBe(false);});
 it('preserves the legacy 50 ms threshold and counts QA-07 overruns separately',()=>{const r=benchmarkStats([16,33.3,33.4,50,50.1]);expect(r.framesOver33_3Ms).toBe(3);expect(r.slowFrames).toBe(1);});
 it('does not pass empty samples',()=>{expect(Object.values(benchmarkStats([]).targets).some(Boolean)).toBe(false);});
});
