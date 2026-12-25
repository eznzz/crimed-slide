import {it,expect} from 'vitest';
import * as T from 'three';
import {popupTrialMatrix} from './PopupTrialHinge';
it('keeps the trial hinge axis fixed and preserves radius',()=>{const p=new T.Vector3(.5,.64,-1.77),v=new T.Vector3(.5,.64,-2),m=popupTrialMatrix(p,Math.PI/4);expect(p.clone().applyMatrix4(m).distanceTo(p)).toBeLessThan(1e-8);expect(v.clone().applyMatrix4(m).distanceTo(p)).toBeCloseTo(v.distanceTo(p));expect(v.clone().applyMatrix4(m).y).toBeGreaterThan(v.y);});
it('returns to source pose at zero angle',()=>{const p=new T.Vector3(.5,.64,-1.77),v=new T.Vector3(.3,.5,-2);expect(v.clone().applyMatrix4(popupTrialMatrix(p,0)).distanceTo(v)).toBeLessThan(1e-8);});
