import * as T from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { asphaltMaterial } from './AsphaltMaterial';
import { TRACK_WIDTH,TRACK_LENGTH } from './TrackSurface';
type Surface={baseColor:string;height?:string;normal?:string;roughness?:string;tileMeters?:number};
type Manifest={asphalt?:Surface;concrete?:Surface;metal?:Surface;sky?:string};
export async function loadPhotographicArena(track:T.Group,scene:T.Scene){
 const base=import.meta.env.BASE_URL+'textures/';
 let manifest:Manifest;
 try{const response=await fetch(base+'arena.json',{cache:'no-cache'});if(!response.ok)return;manifest=await response.json();}catch{return;}
 const jobs:Promise<void>[]=[];
 async function apply(a:Surface,name:string,rx:number,ry:number,roughness:number,metalness:number,bumpScale:number){
 const targets:T.Mesh[]=[];track.traverse(o=>{if(o instanceof T.Mesh&&o.name===name)targets.push(o);});if(!targets.length)return;
 const loader=new T.TextureLoader();
 const entries=Object.entries({map:a.baseColor,bumpMap:a.height,normalMap:a.normal,roughnessMap:a.roughness}).filter((e):e is [string,string]=>typeof e[1]==='string');
 const results=await Promise.allSettled(entries.map(async ([key,path])=>[key,await loader.loadAsync(base+path)] as const));
 if(results.some(r=>r.status==='rejected')){for(const r of results)if(r.status==='fulfilled')r.value[1].dispose();console.warn('Surface unavailable',name);return;}
 const maps:Record<string,T.Texture>={};
 for(const r of results)if(r.status==='fulfilled'){const [key,t]=r.value;t.colorSpace=key==='map'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;maps[key]=t;}
 const retired=new Set<T.Material>(),textures=new Set<T.Texture>();
 for(const target of targets){const old=target.material as T.MeshStandardMaterial;retired.add(old);if(old.map)textures.add(old.map);if(old.bumpMap)textures.add(old.bumpMap);
 target.material=new T.MeshStandardMaterial({...maps,color:name==='arena-metal'?old.color.clone():name==='arena-asphalt'?0x777777:0xb0aaa0,roughness,metalness,bumpScale,envMapIntensity:name==='arena-asphalt'?.18:.5});}
 retired.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
 if(name==='arena-asphalt'){const road=targets[0];const overlay=new T.Mesh(road.geometry,asphaltMaterial(true));overlay.rotation.copy(road.rotation);overlay.position.y=.006;track.add(overlay);}
 console.info('Photographic surface ready',name);
 }
 if(manifest.asphalt){const a=manifest.asphalt;const tile=a.tileMeters||2;jobs.push(apply(a,'arena-asphalt',TRACK_WIDTH/tile,TRACK_LENGTH/tile,.92,0,.025));}
 if(manifest.concrete)jobs.push(apply(manifest.concrete,'arena-concrete',2,1,.95,0,.035));
 if(manifest.metal)jobs.push(apply(manifest.metal,'arena-metal',3,1,.78,.45,.045));
 if(manifest.sky&&new URLSearchParams(location.search).get('sky')==='photo')jobs.push((async()=>{try{const path=manifest.sky!;const sky=await (path.toLowerCase().endsWith('.exr')?new EXRLoader():new RGBELoader()).loadAsync(base+path);sky.mapping=T.EquirectangularReflectionMapping;if(scene.background instanceof T.Texture)scene.background.dispose();scene.background=sky;console.info('Photographic sky ready');}catch(e){console.warn('HDR sky unavailable',e);}})());
 await Promise.allSettled(jobs);
}
