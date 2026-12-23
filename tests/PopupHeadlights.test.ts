import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {PopupHeadlights} from '../src/vehicle/PopupHeadlights';
describe('FD popup',()=>{it('opens by default and reverses without jumping',()=>{const body=new T.Group();for(const side of ['L','R'])for(let i=0;i<5;i++){const n=new T.Group();n.name='AnimatedHeadLight'+side+'6_Mesh_'+i;n.position.x=side==='L'?1:-1;n.add(new T.Mesh());body.add(n);}const rig=PopupHeadlights.bind(body,'stock-fd')!;expect(rig.ready).toBe(true);rig.setEnabled(false,0);rig.update(350);expect(rig.ready).toBe(false);const q=body.children[0].quaternion.clone();rig.setEnabled(true,350);expect(body.children[0].quaternion.equals(q)).toBe(true);rig.update(700);expect(rig.ready).toBe(true);});});
