import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
/** Donor by Amirchyk, CC BY 4.0. See docs/wangan-tunnel-donor.md.
 * Numeric material IDs are candidates, not verified semantic roles. */
export class TunnelAssetLibrary {
 private constructor(private scene:T.Group,private maps:Map<string,T.Texture>){}
 static async load(){
  const {scene}=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'assets/models/game-ready_extra_low_poly_tileable_road_tunnel_v.glb');
  const maps=new Map<string,T.Texture>();
  scene.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if((m instanceof T.MeshBasicMaterial||m instanceof T.MeshStandardMaterial)&&m.map)maps.set(m.name,m.map);
  }});
  return new TunnelAssetLibrary(scene,maps);
 }
 candidates(){return [...this.maps.keys()].sort();}
 /** Caller owns the cloned texture. Do not assign atlas candidates blindly. */
 texture(name:string){
  const source=this.maps.get(name);if(!source)throw new Error('Unknown tunnel material: '+name);
  const t=source.clone();t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;return t;
 }
 dispose(){
  const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
  this.scene.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  for(const m of materials){for(const v of Object.values(m))if(v instanceof T.Texture)textures.add(v);m.dispose();}
  for(const g of geometries)g.dispose();for(const t of textures)t.dispose();this.maps.clear();
 }
}
