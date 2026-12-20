import * as T from 'three';
import { sampleAsphalt } from '../physics/SurfaceModel';
export function createTestTrack():T.Group {
  const root=new T.Group();
  const grass=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:0x344c30,roughness:1}));
  grass.rotation.x=-Math.PI/2; grass.position.y=-0.02; root.add(grass);
  const s=sampleAsphalt(0.8);
  const road=new T.Mesh(new T.PlaneGeometry(100,160),new T.MeshStandardMaterial({color:0x303438,roughness:s.roughness,metalness:0.05}));
  road.rotation.x=-Math.PI/2; road.receiveShadow=true; root.add(road);
  const paint=new T.MeshStandardMaterial({color:0xb8b8aa,roughness:0.7});
  for(const x of [-4,4]) {
    const line=new T.Mesh(new T.PlaneGeometry(0.12,140),paint);
    line.rotation.x=-Math.PI/2;line.position.set(x,0.004,0);root.add(line);
  }
  const ring=new T.Mesh(new T.RingGeometry(14.9,15.1,96),paint);
  ring.rotation.x=-Math.PI/2;ring.position.set(25,0.004,-25);root.add(ring);
  return root;
}
