import {it,expect} from 'vitest';
import * as T from 'three';
import {optimizeBody,setEconomyMaterials} from '../src/vehicle/OptimizeBody';
it('merges rigid meshes sharing a material without changing bounds',()=>{const root=new T.Group(),m=new T.MeshStandardMaterial();for(const x of [-2,2]){const mesh=new T.Mesh(new T.BoxGeometry(),m);mesh.position.x=x;root.add(mesh);}const before=new T.Box3().setFromObject(root);optimizeBody(root);expect(root.children.length).toBe(1);expect(new T.Box3().setFromObject(root).min.distanceTo(before.min)).toBeLessThan(1e-6);expect(new T.Box3().setFromObject(root).max.distanceTo(before.max)).toBeLessThan(1e-6);});
it('restores original physical material',()=>{const m=new T.MeshPhysicalMaterial({clearcoat:1}),mesh=new T.Mesh(new T.BoxGeometry(),m);setEconomyMaterials(mesh,true);expect(mesh.material).not.toBe(m);setEconomyMaterials(mesh,false);expect(mesh.material).toBe(m);});
