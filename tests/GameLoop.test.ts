import { describe, it, expect } from 'vitest';
import { FixedClock, STEP } from '../src/core/GameLoop';
describe('FixedClock', () => {
  it('runs two ticks at 60 Hz', () => {
    let ticks = 0;
    new FixedClock().advance(1/60, dt => { expect(dt).toBe(STEP); ticks++; });
    expect(ticks).toBe(2);
  });
  it('bounds long frame catch-up', () => {
    let ticks = 0;
    const alpha = new FixedClock().advance(10, () => ticks++);
    expect(ticks).toBeLessThanOrEqual(12);
    expect(alpha).toBeGreaterThanOrEqual(0);
    expect(alpha).toBeLessThan(1);
  });
});
