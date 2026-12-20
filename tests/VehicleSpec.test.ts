import { expect, it } from 'vitest';
import { vehicleSpec, wheelMounts } from '../src/vehicle/VehicleSpec';
it('defines four unique wheels with rear drive and front steering', () => {
  const w = wheelMounts();
  expect(new Set(w.map(x=>x.id)).size).toBe(4);
  expect(w.filter(x=>x.driven).map(x=>x.id)).toEqual(['RL','RR']);
  expect(w.filter(x=>x.steer).map(x=>x.id)).toEqual(['FL','FR']);
  expect(w[2].z-w[0].z).toBeCloseTo(vehicleSpec.wheelbase);
  expect(w[0].x+w[1].x).toBeCloseTo(0);
});
