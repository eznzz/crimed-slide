import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {RaceCamera,CAMERA_PRESETS} from './RaceCamera';
describe('race camera',()=>{
 it('places all fixed modes relative to vehicle',()=>{const root=new T.Group();root.position.set(3,.52,8);const camera=new T.PerspectiveCamera();const controller=new RaceCamera();for(let i=0;i<3;i++){controller.reset();controller.update(camera,root,i,0,0,0);expect(camera.position.z).toBeCloseTo(8+CAMERA_PRESETS[i].distance);expect(camera.position.y).toBeCloseTo(.52+CAMERA_PRESETS[i].height);expect(camera.fov).toBe(CAMERA_PRESETS[i].fov);}});
 it('reacts to lateral velocity without changing distance or FOV',()=>{const root=new T.Group(),camera=new T.PerspectiveCamera(),controller=new RaceCamera();controller.update(camera,root,3,0,20,-20);expect(camera.position.x).toBeGreaterThan(0);expect(camera.position.x).toBeLessThanOrEqual(.9);expect(camera.position.z).toBeCloseTo(CAMERA_PRESETS[3].distance);expect(camera.fov).toBe(CAMERA_PRESETS[3].fov);controller.update(camera,root,3,1/60,0,-40);expect(camera.position.z).toBeCloseTo(CAMERA_PRESETS[3].distance);expect(camera.fov).toBe(CAMERA_PRESETS[3].fov);});
 it('shortens chase distance before obstacle',()=>{const root=new T.Group(),camera=new T.PerspectiveCamera(),controller=new RaceCamera();const wall=new T.Mesh(new T.BoxGeometry(10,10,.5),new T.MeshBasicMaterial());wall.position.z=3;wall.updateMatrixWorld(true);controller.setObstacles([wall]);controller.update(camera,root,2,0,0,0);expect(camera.position.z).toBeLessThan(2.75);});
});
