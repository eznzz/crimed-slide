import {it,expect} from 'vitest';
import * as T from 'three';
import {localMeshBounds} from './LocalMeshBounds';
it('preserves local dimensions under world rotation and translation',()=>{const body=new T.Group();body.add(new T.Mesh(new T.BoxGeometry(2,1,4)));body.rotation.y=.8;body.position.set(12,3,7);const size=localMeshBounds(body).getSize(new T.Vector3());expect(size.x).toBeCloseTo(2);expect(size.y).toBeCloseTo(1);expect(size.z).toBeCloseTo(4);});
