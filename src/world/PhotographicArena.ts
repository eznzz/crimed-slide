import * as T from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { asphaltMaterial } from './AsphaltMaterial';
import { TRACK_WIDTH,TRACK_LENGTH } from './TrackSurface';
type Manifest={asphalt?:{baseColor:string;normal:string;roughness:string;tileMeters:number};sky?:string};
export async function loadPhotographicArena(track:T.Group,scene:T.Scene){
 const base=import.meta.env.BASE_URL+'textures/';
 let manifest:Manifest;
 try{const response=await fetch(base+'arena.json');if(!response.ok)return;manifest=await response.json();}catch{return;}
 const jobs:Promise<void>[]=[];
 if(manifest.asphalt)jobs.push((async()=>{
 const a=manifest.asphalt!;if(!Number.isFinite(a.tileMeters)||a.tileMeters<=0)return;
 const loader=new T.TextureLoader();
 const results=await Promise.allSettled([a.baseColor,a.normal,a.roughness].map(path=>loader.loadAsync(base+path)));
 if(results.some(r=>r.status==='rejected')){for(const r of results)if(r.status==='fulfilled')r.value.dispose();console.warn('PBR asphalt unavailable');return;}
 const maps=results.flatMap(r=>r.status==='fulfilled'?[r.value]:[]);
 const road=track.getObjectByName('arena-asphalt');if(!(road instanceof T.Mesh)){maps.forEach(t=>t.dispose());return;}
 const [map,normalMap,roughnessMap]=maps;map.colorSpace=T.SRGBColorSpace;
 for(const t of maps){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(TRACK_WIDTH/a.tileMeters,TRACK_LENGTH/a.tileMeters);t.anisotropy=4;}
 const old=road.material as T.MeshStandardMaterial;
 road.material=new T.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:1,metalness:0,envMapIntensity:.18});
 old.map?.dispose();old.bumpMap?.dispose();old.dispose();
 const overlay=new T.Mesh(road.geometry,asphaltMaterial(true));overlay.rotation.copy(road.rotation);overlay.position.y=.006;track.add(overlay);
 })());
 if(manifest.sky)jobs.push((async()=>{try{const sky=await new RGBELoader().loadAsync(base+manifest.sky);sky.mapping=T.EquirectangularReflectionMapping;if(scene.background instanceof T.Texture)scene.background.dispose();scene.background=sky;}catch(e){console.warn('HDR sky unavailable',e);}})());
 await Promise.allSettled(jobs);
}
