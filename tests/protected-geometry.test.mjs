import {it,expect} from 'vitest';
import {canonicalTriangles as c} from '../scripts/protected-geometry.mjs';
const p=[0,0,0,1,0,0,0,1,0,1,1,0];
it('accepts triangle reordering and cyclic rotation',()=>expect(c(p,[0,1,2,1,3,2])).toEqual(c(p,[3,2,1,1,2,0])));
it('accepts vertex renumbering',()=>expect(c(p,[0,1,2])).toEqual(c([1,0,0,0,1,0,0,0,0],[2,0,1])));
it('rejects reversed winding and moved vertices',()=>{expect(c(p,[0,1,2])).not.toEqual(c(p,[0,2,1]));expect(c(p,[0,1,2])).not.toEqual(c([.01,...p.slice(1)],[0,1,2]));});
it('preserves triangle multiplicity',()=>expect(c(p,[0,1,2,0,1,2])).not.toEqual(c(p,[0,1,2])));
