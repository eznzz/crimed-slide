import { it, expect } from 'vitest';
import { sampleAsphalt } from '../src/physics/SurfaceModel';
it('wet asphalt has lower friction and roughness', () => {
  expect(sampleAsphalt(1).friction).toBeLessThan(sampleAsphalt(0).friction);
  expect(sampleAsphalt(1).roughness).toBeLessThan(sampleAsphalt(0).roughness);
  expect(sampleAsphalt(2).wetness).toBe(1);
});
