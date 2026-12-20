import * as T from 'three';
import { TRACK_WIDTH, TRACK_LENGTH } from './TrackSurface';
import { addVegetation } from './Vegetation';
import { asphaltMaterial } from './AsphaltMaterial';
export function createTestTrack():T.Group {
  const root=new T.Group();
  const grass=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:0x344c30,roughness:1}));
  grass.rotation.x=-Math.PI/2; grass.position.y=-0.02; root.add(grass);
  const road=new T.Mesh(new T.PlaneGeometry(TRACK_WIDTH,TRACK_LENGTH),asphaltMaterial());
  road.rotation.x=-Math.PI/2; road.receiveShadow=true; root.add(road);
  const paint=new T.MeshStandardMaterial({color:0xb8b8aa,roughness:0.7});
  for(const x of [-4,4]) {
    const line=new T.Mesh(new T.PlaneGeometry(0.12,140),paint);
    line.rotation.x=-Math.PI/2;line.position.set(x,0.004,0);root.add(line);
  }
  const ring=new T.Mesh(new T.RingGeometry(14.9,15.1,96),paint);
  ring.rotation.x=-Math.PI/2;ring.position.set(25,0.004,-25);root.add(ring);
  addVegetation(root);
  return root;
}
