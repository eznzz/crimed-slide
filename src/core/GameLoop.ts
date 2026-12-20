export const STEP = 1 / 120;
export class FixedClock {
  private accumulator = 0;
  advance(elapsed: number, step: (dt: number) => void): number {
    this.accumulator += Math.max(0, Math.min(Number.isFinite(elapsed) ? elapsed : 0, 0.1));
    while (this.accumulator >= STEP) {
      step(STEP);
      this.accumulator -= STEP;
    }
    return this.accumulator / STEP;
  }
}
