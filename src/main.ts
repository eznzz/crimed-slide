import {TireEffects} from './rendering/TireEffects';
import {benchmarkStats} from './rendering/BenchmarkStats';
import {ExpresswayLighting} from './world/ExpresswayLighting';
import {GpuProfiler} from './rendering/GpuProfiler';
import {ExpresswayTraffic} from './world/ExpresswayTraffic';
import {bindImportedVehicle} from './vehicle/BindImportedVehicle';
import {setupPanel} from './ui/SetupPanel';
import * as T from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createNightReflection } from './rendering/NightReflection';
import { AdaptiveQuality } from './rendering/AdaptiveQuality';
import { FixedClock } from './core/GameLoop';
import { VehicleRig } from './vehicle/VehicleRig';
import { bindVehicle, alignVehicleBody } from './vehicle/BindVehicle';
import { LiveReflection } from './rendering/LiveReflection';
import { ExhaustFlame } from './rendering/ExhaustFlame';
import { VehicleLights } from './vehicle/VehicleLights';
import {PeripheralBlur} from './rendering/PeripheralBlur';
import { RaceCamera } from './rendering/RaceCamera';
import { GeometryShadows } from './rendering/GeometryShadows';
import { ContactShadows } from './rendering/ContactShadows';
import { loadPhotographicArena } from './world/PhotographicArena';
import { nightSky } from './world/NightSky';
import { MountainRoad } from './world/MountainRoad';
import * as mountainProfile from './world/MountainProfile';
import * as expresswayProfile from './world/ExpresswayProfile';
import {WanganCity} from './world/WanganCity';
import {ExpresswayRoad} from './world/ExpresswayRoad';
import { vehicleSpec } from './vehicle/VehicleSpec';
import { createTestTrack } from './world/TestTrack';
import { VehiclePhysics } from './physics/VehiclePhysics';
import { KeyboardInput } from './core/KeyboardInput';
import { sampleTrack, sampleHandlingTrack } from './world/TrackSurface';
import { WaterSpray } from './rendering/WaterSpray';
import { DrivingAudio } from './audio/DrivingAudio';
import { DrivingHud } from './ui/DrivingHud';
import './style.css';
import { VehicleTexturePool } from './vehicle/VehicleTexturePool';
import { alignParkedVehicle } from './vehicle/AlignParkedVehicle';
import { VehicleLod } from './vehicle/VehicleLod';
import { optimizeBody, setEconomyMaterials } from './vehicle/OptimizeBody';
import { registerCache } from './core/AssetCache';
import { cars, selectCar } from './vehicle/CarCatalog';
const params=new URLSearchParams(location.search);const selected=selectCar(params.get('car'));const calibrated=selected.id==='240sx';
const cacheReady=registerCache();
const requestedProfile=new URLSearchParams(location.search).get('quality');
const textureProfile=requestedProfile==='low'||requestedProfile==='full'?requestedProfile:'eco';
const originalModel=!calibrated||new URLSearchParams(location.search).get('model')!=='optimized';
const useKtx2=!originalModel&&import.meta.env.PROD&&new URLSearchParams(location.search).get('textures')==='ktx2';
const fleetOptimized=!calibrated&&import.meta.env.PROD&&new URLSearchParams(location.search).get('model')==='optimized';
const modelUrl=fleetOptimized?import.meta.env.BASE_URL+'models/'+selected.file.replace(/\.glb$/,'-optimized.glb')+'?v='+__CAR_VERSION__:originalModel?import.meta.env.BASE_URL+'models/'+selected.file+'?v='+__CAR_VERSION__:import.meta.env.PROD?import.meta.env.BASE_URL+'models/nissan-240sx-optimized.glb?v='+__CAR_VERSION__:import.meta.env.BASE_URL+'models/nissan-240sx.glb';
const variantUrl=(url:string)=>url.replace(/\.glb(?=\?|$)/,'-ktx2.glb');
const app=document.querySelector<HTMLElement>('#app')!;
const fullscreenButton=document.createElement('button');
fullscreenButton.type='button';
fullscreenButton.hidden=!document.fullscreenEnabled;
fullscreenButton.style.cssText='position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:110;padding:8px 12px;border:1px solid #59605a;border-radius:4px;background:#101619e8;color:#d6e74b;font:700 11px system-ui;letter-spacing:.1em;cursor:pointer';
const syncFullscreen=()=>{
  const active=!!document.fullscreenElement;
  fullscreenButton.textContent=active?'EXIT FULLSCREEN':'FULLSCREEN';
  fullscreenButton.setAttribute('aria-pressed',String(active));
  fullscreenButton.title=active?'Exit fullscreen (Esc)':'Enter fullscreen';
};
fullscreenButton.addEventListener('click',async()=>{
  fullscreenButton.disabled=true;
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch(error){console.warn('Fullscreen unavailable',error);}
  finally{fullscreenButton.disabled=false;syncFullscreen();fullscreenButton.blur();}
});
document.addEventListener('fullscreenchange',syncFullscreen);
syncFullscreen();
document.body.append(fullscreenButton);

const status=document.querySelector<HTMLElement>('#loading-screen')!;
const stage=document.querySelector<HTMLElement>('#loading-stage')!;
const progress=document.querySelector<HTMLProgressElement>('#loading-progress')!;
const percent=document.querySelector<HTMLElement>('#loading-percent')!;
const packageList=document.createElement('div');packageList.className='loading-packages';status.append(packageList);
const packageRows=new Map<string,{row:HTMLElement,start:number}>();let currentPackage='';
function loading(value:number,label:string){
 const key=label.replace(/\s+\d+\/\d+$/,'');
 if(key!==currentPackage){const previous=packageRows.get(currentPackage);if(previous){previous.row.textContent='✓ '+currentPackage+' · '+((performance.now()-previous.start)/1000).toFixed(1)+'s';previous.row.className='package-done';}
 currentPackage=key;const row=document.createElement('div');row.className='package-active';packageList.append(row);packageRows.set(key,{row,start:performance.now()});}
 const active=packageRows.get(key);if(active)active.row.textContent='› '+label;
progress.value=Math.max(progress.value,value);percent.textContent=Math.round(progress.value)+'%';stage.textContent=label;}
function fail(label:string){stage.textContent=label;status.classList.add('failed');document.querySelector<HTMLElement>('#loading-retry')!.hidden=false;}
document.querySelector('#loading-retry')!.addEventListener('click',()=>location.reload());
loading(5,'INITIALIZING ENGINE');
async function boot(){
  const scene=new T.Scene();scene.background=nightSky(true);scene.backgroundIntensity=.86;scene.fog=new T.FogExp2(0x141517,params.get('map')==='expressway'?.0055:.003);
  const camera=new T.PerspectiveCamera(55,1,0.1,300);
  const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1));
  const basisManager=new T.LoadingManager();basisManager.setURLModifier(url=>/basis_transcoder\.(js|wasm)$/.test(url)?url+'?v='+T.REVISION:url);
  const ktx2=new KTX2Loader(basisManager).setTranscoderPath(import.meta.env.BASE_URL+'basis/').setWorkerLimit(2).detectSupport(renderer);
  const loader=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
  const loadVehicle=async(url:string)=>{if(useKtx2){try{return await loader().loadAsync(variantUrl(url));}catch(e){console.warn('KTX2 unavailable, using WebP',e);}}if(!originalModel&&import.meta.env.PROD&&textureProfile!=='full'){try{return await loader().loadAsync(url.replace(/\.glb(?=\?|$)/,'-'+textureProfile+'.glb'));}catch(e){console.warn('Texture profile unavailable, using FULL',e);}}try{return await loader().loadAsync(url);}catch(e){if(!fleetOptimized)throw e;console.warn('Optimized fleet asset unavailable; using original',e);return loader().loadAsync(import.meta.env.BASE_URL+'models/'+selected.file+'?v='+__CAR_VERSION__);}};
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.72;renderer.shadowMap.enabled=false;app.prepend(renderer.domElement);
  const legacyReflections=new URLSearchParams(location.search).get('reflections')==='legacy';
  const hemisphere=new T.HemisphereLight(0x819bcf,0x252b36,.25);scene.add(hemisphere);const wanganLighting=new ExpresswayLighting();
  const sun=new T.DirectionalLight(0x9cbaff,.15);sun.position.set(8,15,5);sun.castShadow=false;scene.add(sun);
  loading(15,'BUILDING ARENA');
  const mountain=params.get('map')==='mountain',expressway=params.get('map')==='expressway',road=mountain||expressway,playground=!road,reference=expressway||playground;const profile=expressway?expresswayProfile:mountainProfile;const {height,project,point,HALF_WIDTH}=profile;const routeSurface=expressway?expresswayProfile.surface:mountainProfile.mountainSurface;const cinematic=reference&&params.get('cinematic')!=='0';const v14=cinematic&&params.get('cinemaV14')!=='0';const city=expressway?new WanganCity(v14,params.get('cityLight')==='1'):null;let cityReady=false;if(city){try{const asset=await loader().loadAsync(import.meta.env.BASE_URL+'models/super_low-poly_background_buildings.glb');cityReady=city.prepare(asset.scene);if(cityReady){scene.add(city.root);city.update(0);}else console.warn('Wangan city: unexpected building hierarchy');}catch(error){console.warn('Wangan city asset load failed (no legacy fallback)',error);}}const route=expressway?new ExpresswayRoad(params.get('bakedTunnel')!=='0',params.get('roadDetail')!=='0',params.get('pavementFx')==='1',cinematic,params.get('stableShell')!=='0',params.get('pbrAsphalt')!=='0',params.get('continuousLighting')!=='0'):mountain?new MountainRoad():null;const track=route?route.root:createTestTrack();scene.add(track);route?.update(0);const traffic=expressway&&params.get('traffic')!=='0'?new ExpresswayTraffic(12,params.get('npcLights')==='1'):null;if(traffic){scene.add(traffic.root);traffic.update(0,0);}let trafficStarted=false;const warmup=expressway&&params.get('shaderWarmup')!=='0';const loadNpc=async (file:string)=>{const base=import.meta.env.BASE_URL+'models/';const version='?v='+__CAR_VERSION__;if(params.get('npcKtx2')==='1'){try{return (await loader().loadAsync(base+file.replace(/\.glb$/,'-ktx2.glb')+version)).scene;}catch(e){console.warn('NPC KTX2 unavailable; using LOD WebP',file);}}return (await loader().loadAsync(base+file+version)).scene;};const highwayLights=expressway?Array.from({length:6},()=>{const l=new T.PointLight(0xffdfad,350,48,2);scene.add(l);return l;}):[];if(road){camera.far=650;if(expressway&&params.get('stableShell')!=='0')camera.near=.25;camera.updateProjectionMatrix();}
  if(!road&&new URLSearchParams(location.search).get('environment')!=='procedural')await loadPhotographicArena(track,scene);
  if(route instanceof ExpresswayRoad&&params.get('preloadWorld')==='1'){await route.preload(-3,56,(done,total)=>loading(20+14*done/total,'ROAD SEGMENTS '+done+'/'+total));}
  loading(35,'BAKING REFLECTIONS');
  if(!road)for(const x of [-47,47])for(const z of [-48,48]){const pole=new T.Mesh(new T.CylinderGeometry(.12,.16,8,8),new T.MeshStandardMaterial({color:0x555963}));pole.position.set(x,4,z);scene.add(pole);const lamp=new T.Mesh(new T.BoxGeometry(1,.15,.45),new T.MeshBasicMaterial({color:0xffe6bc}));lamp.position.set(x,8,z);scene.add(lamp);const light=new T.PointLight(0xffe6bc,1800,75,2);light.position.set(x,7.8,z);scene.add(light);}
  if(legacyReflections){const pmrem=new T.PMREMGenerator(renderer);const env=new RoomEnvironment();scene.environment=pmrem.fromScene(env).texture;scene.environmentIntensity=.22;env.dispose();pmrem.dispose();}
  else if(road){const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(scene.background as T.Texture).texture;pmrem.dispose();scene.environmentIntensity=.55;}
  else {scene.environment=createNightReflection(renderer,scene).texture;scene.environmentIntensity=.55;}
  const spray=new WaterSpray();scene.add(spray.points);
  let cgHeight:number=vehicleSpec.cgHeight;const rig=new VehicleRig();scene.add(rig.root);const tireFx=params.get('tireFx')!=='0'?new TireEffects():null;if(tireFx)scene.add(tireFx.root);window.addEventListener('pagehide',e=>{if(!e.persisted)tireFx?.dispose();});const lights=new VehicleLights(rig.body,selected.id,v14);const liveReflection=expressway&&params.get('liveReflection')==='1'&&renderer.extensions.has('EXT_color_buffer_float')?new LiveReflection():null;window.addEventListener('pagehide',e=>{if(!e.persisted)liveReflection?.dispose();});
  const geometryShadows=expressway&&params.get('geometryShadows')!=='0'?new GeometryShadows(params.get('contactShadowDebug')==='1'):null;if(geometryShadows){scene.add(geometryShadows.mesh);geometryShadows.mesh.visible=params.get('contactShadows')!=='0';}
  const shadows=new ContactShadows(100,params.get('contactShadowDebug')==='1');scene.add(shadows.mesh);shadows.mesh.visible=!geometryShadows&&params.get('contactShadows')!=='0';
  const requestedCars=Number(new URLSearchParams(location.search).get('cars')??'4');
  const carCount=road?1:Number.isFinite(requestedCars)?Math.max(1,Math.min(20,Math.floor(requestedCars))):4;
  const chase=new RaceCamera();chase.setWangan(reference);if(road&&params.get('cameraCollision')!=='0')chase.setCorridor(q=>{const p=project(q.x,q.z),g=point(p.s,p.o).y;return Math.abs(p.o)<=HALF_WIDTH-.45&&q.y>=g+.22&&(!expressway||!expresswayProfile.tunnel(p.s)||q.y<=g+5.25);});chase.setFree(expressway&&params.get('freeCamera')!=='0');chase.setPullback(params.get('cameraPullback')!=='0');const speedBlur=reference&&params.get('speedBlur')!=='0'?new PeripheralBlur(cinematic,v14,params.get('filmGrain')!=='0'):null;window.addEventListener('pagehide',e=>{if(!e.persisted)speedBlur?.dispose();});let speedFxOpacity=0;const speedFx=expressway&&params.get('speedFx')==='1'?document.createElement('div'):null;if(speedFx){Object.assign(speedFx.style,{position:'fixed',inset:'0',pointerEvents:'none',zIndex:'1',opacity:'0',background:'radial-gradient(ellipse at 50% 52%,transparent 55%,rgba(10,18,30,.08) 78%,rgba(10,18,30,.38) 100%)',willChange:'opacity'});app.append(speedFx);}chase.setLength(selected.length);chase.setGround(road?height:undefined);const cameraObstacles:T.Object3D[]=[];track.traverse(o=>{if(o.name==='arena-concrete'||o.name==='arena-metal')cameraObstacles.push(o);});track.updateMatrixWorld(true);chase.setObstacles(cameraObstacles);chase.update(camera,rig.root,expressway?3:1,0,0,0);
  const physics=new VehiclePhysics();physics.setWangan(reference);physics.setSoftSteering(expressway&&params.get('softSteering')!=='0');physics.configureRoadLoad(selected.id);physics.setAero(params.get('aero')==='1');physics.drivetrain.configureEngine(selected.id);physics.drivetrain.setImprovedClutch(expressway&&params.get('clutchV2')==='1');if(reference){physics.setup.finalDrive=({'240sx':3.7,'180sx':3.7,s15:3.69,'911':3.44,ae86:4.1,rx7:3.9,r34:3.55,gt3rs:3.97} as Record<string,number>)[selected.id]??4.08;physics.setup.upshift=({'240sx':7200,'180sx':7100,s15:7400,'911':7400,ae86:7200,rx7:8100,r34:7800,gt3rs:8800} as Record<string,number>)[selected.id]??6800;} const input=new KeyboardInput();if(!expressway)setupPanel(app,selected.id,physics.setup);physics.setHighwayTuning(playground);
  const silent=new URLSearchParams(location.search).get('audio')==='off';const audio=new DrivingAudio(selected);const exhaust=new ExhaustFlame(rig.body,selected.id,expressway);audio.onBackfire=()=>{exhaust.fire();};const hud=new DrivingHud(app);
  let mode=expressway?3:1,loaded=false,economy=!originalModel&&textureProfile!=='full';const lod=new VehicleLod(rig.body);const textures=new VehicleTexturePool();
  window.addEventListener('keydown',e=>{if(e.code==='KeyQ'&&!e.repeat){economy=!economy;setEconomyMaterials(rig.root,economy);spray.points.visible=!economy;}});
  window.addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat)audio.toggle();});
  window.addEventListener('pointerdown',()=>{if(!silent)audio.unlock();});
  window.addEventListener('keydown',()=>{if(!silent)audio.unlock();});
  window.addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.repeat){mode=expressway?(mode===3?4:3):(mode+1)%5;chase.reset();}});
  loading(45,'LOADING DRIVER VEHICLE');
  void cacheReady.then(()=>loadVehicle(modelUrl)).then(async ({scene:model})=>{
    try{loading(65,'PREPARING VEHICLE FLEET');if(carCount>1){
 const assets=[{file:'nissan_180sx.glb',length:4.52},{file:'nissan_s15_drift.glb',length:4.45},{file:'porsche_911_rauh-welt.glb',length:4.3}];
 const parkedAssets=await Promise.allSettled(assets.slice(0,Math.min(3,carCount-1)).map(async a=>{
 const {scene:car}=await loader().loadAsync(import.meta.env.BASE_URL+'models/'+a.file+'?v='+__CAR_VERSION__);
 return alignParkedVehicle(car,a.length);
 }));
 const available=parkedAssets.flatMap(a=>a.status==='fulfilled'?[a.value]:[]);
 for(const a of parkedAssets)if(a.status==='rejected')console.warn('Parked vehicle unavailable',a.reason);
 if(available.length<Math.min(3,carCount-1))console.warn('Benchmark fleet incomplete',available.length);
 for(let i=1;i<carCount;i++){if(!available.length)break;const parked=available[(i-1)%available.length].clone(true);parked.position.set(((i-1)%5-2)*3.5,0,-12-Math.floor((i-1)/5)*7);scene.add(parked);const bounds=new T.Box3().setFromObject(parked);const size=bounds.getSize(new T.Vector3());shadows.set(i,parked.position.x,parked.position.z,0,size.x,size.z);}
 }loading(85,'CALIBRATING VEHICLE');if(!originalModel)await textures.share(model);if(calibrated)bindVehicle(model,rig);else{const spec=bindImportedVehicle(model,rig,selected);cgHeight=spec.cgHeight;physics.configure(spec.mounts,spec.radii,spec.mass,spec.cgHeight,spec.frontWeightFraction);}if(!originalModel)optimizeBody(rig.body);setEconomyMaterials(rig.root,economy);lights.bind();exhaust.bind();spray.points.visible=!economy;rig.root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});if(warmup){
 exhaust.setWarmupLight(true);
 const begin=performance.now();const tick=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
 const phase=async(label:string,value:number,work:()=>Promise<void>)=>{loading(value,label);await tick();const t=performance.now(),before=renderer.info.programs?.length??0;await work();console.info('Wangan warmup',JSON.stringify({label,ms:performance.now()-t,programsDelta:(renderer.info.programs?.length??0)-before}));};
 rig.root.position.y=cgHeight+height(0,0);chase.update(camera,rig.root,mode,0,0,0);
 if(traffic&&params.get('trafficModels')!=='0'){trafficStarted=true;await phase('LOADING NPC MODELS',86,async()=>{await traffic.loadCivilianModels(loadNpc);});await phase('COMPILING NPC MATERIALS',88,async()=>{await traffic.warmTemplates(renderer,scene,camera,(done,total)=>loading(88+4*done/total,'NPC MATERIALS '+done+'/'+total),async()=>{try{for(const active of [false,true]){exhaust.setWarmupLight(active);if(speedBlur){await speedBlur.warm(renderer,scene,camera);speedBlur.render(renderer,scene,camera,0,0,true,0);}else renderer.render(scene,camera);if(liveReflection)await liveReflection.warm(renderer,scene,rig.root);}}finally{exhaust.setWarmupLight(true);}});});}
 await phase('UPLOADING SCENE TEXTURES',92,async()=>{const maps=new Set<T.Texture>();scene.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(m))if(v instanceof T.Texture)maps.add(v);});let i=0;for(const map of maps){renderer.initTexture(map);if(++i%4===0)await tick();}});
 await phase('COMPILING SCENE',94,async()=>{await renderer.compileAsync(scene,camera);if(route){try{for(const at of (route instanceof ExpresswayRoad&&params.get('preloadWorld')==='1'?route.preloadIds.map(id=>id*160+80):[80,560,960,1440])){for(let i=0;i<9;i++)route.update(at);if(cityReady)city?.update(at);if(expressway){const q=expresswayProfile.point(at);rig.root.position.set(q.x,q.y+cgHeight,q.z);chase.update(camera,rig.root,mode,0,0,0);wanganLighting.update(at,highwayLights,hemisphere,cinematic,v14);}if(route instanceof ExpresswayRoad&&params.get('preloadWorld')==='1')loading(94,'GPU ROAD SEGMENT '+Math.floor(at/160));lights.update(false);if(geometryShadows?.mesh.visible){geometryShadows.begin(16.67);geometryShadows.add(rig.root,highwayLights,height,true);traffic?.visitShadowModels(model=>geometryShadows.add(model,highwayLights,height));geometryShadows.end();}await renderer.compileAsync(scene,camera);if(speedBlur)await speedBlur.warm(renderer,scene,camera);if(liveReflection)await liveReflection.warm(renderer,scene,rig.root);if(speedBlur)speedBlur.render(renderer,scene,camera,0,0,true,expressway?expresswayProfile.tunnelBlend(at):0);else renderer.render(scene,camera);await tick();}}finally{for(let i=0;i<9;i++)route.update(0);if(cityReady)city?.update(0);rig.root.position.set(0,cgHeight+height(0,0),0);chase.update(camera,rig.root,mode,0,0,0);if(expressway)wanganLighting.update(0,highwayLights,hemisphere,cinematic,v14);}}});
 if(liveReflection)await phase('PREPARING REFLECTIONS',96,async()=>{await liveReflection.warm(renderer,scene,rig.root);await renderer.compileAsync(scene,camera);});
 if(route instanceof ExpresswayRoad&&params.get('preloadWorld')==='1')await phase('WARMING MOVING PIPELINE',97,async()=>{
 const savedPosition=rig.root.position.clone(),savedRotation=rig.root.rotation.clone(),savedCamera=camera.position.clone(),savedQuaternion=camera.quaternion.clone();
 try{for(const at of [0,80,240,560,960,1440,2080,2720]){
 const q=expresswayProfile.point(at),loc=expresswayProfile.project(q.x,q.z);
 for(let i=0;i<9;i++)route.update(at);if(cityReady)city?.update(at);
 rig.root.position.set(q.x,q.y+cgHeight,q.z);rig.root.rotation.y=Math.atan2(-loc.nz,loc.nx);
 wanganLighting.update(at,highwayLights,hemisphere,cinematic,v14,60,params.get('continuousLighting')!=='0');
 for(const speed of [20,60,85]){chase.update(camera,rig.root,mode,1/60,speed*loc.nz,-speed*loc.nx);lights.update(speed===20);
 if(geometryShadows?.mesh.visible){geometryShadows.begin(16.67);geometryShadows.add(rig.root,highwayLights,height,true);traffic?.visitShadowModels(model=>geometryShadows.add(model,highwayLights,height));geometryShadows.end();}
 await renderer.compileAsync(scene,camera);if(speedBlur)speedBlur.render(renderer,scene,camera,speed,1/60,true,expresswayProfile.tunnelBlend(at));else renderer.render(scene,camera);await tick();}
 }}finally{for(let i=0;i<9;i++)route.update(0);if(cityReady)city?.update(0);rig.root.position.copy(savedPosition);rig.root.rotation.copy(savedRotation);camera.position.copy(savedCamera);camera.quaternion.copy(savedQuaternion);lights.update(false);wanganLighting.update(0,highwayLights,hemisphere,cinematic,v14);}
 });
 exhaust.setWarmupLight(false);
 await phase('PREPARING POSTPROCESS',98,async()=>{if(speedBlur){await speedBlur.warm(renderer,scene,camera);speedBlur.render(renderer,scene,camera,0,0,true,0);}else renderer.render(scene,camera);});
 console.info('Wangan warmup ready',JSON.stringify({ms:performance.now()-begin,programs:renderer.info.programs?.length,parallel:renderer.extensions.has('KHR_parallel_shader_compile')}));
 }if(expressway&&(params.get('perfTrace')==='1'||(expressway&&params.get('perfTrace')!=='0')))console.info('Wangan graphics configuration',JSON.stringify({preloadWorld:params.get('preloadWorld')==='1',roadPreload:route instanceof ExpresswayRoad?route.preloadStats:null,cinematic,v14,pbrAsphalt:params.get('pbrAsphalt')!=='0',roadDetail:params.get('roadDetail')!=='0',continuousLighting:params.get('continuousLighting')!=='0',geometryShadows:!!geometryShadows,contactShadows:params.get('contactShadows')!=='0',liveReflection:!!liveReflection,reflectionCaptureMode:liveReflection?.captureMode??'disabled',postprocess:!!speedBlur,cityReady,cameraCollision:params.get('cameraCollision')!=='0',freeCamera:params.get('freeCamera')!=='0'}));tireFx?.measure(rig);if(route instanceof ExpresswayRoad&&params.get('preloadWorld')==='1')route.enableRollingCache();loaded=true;loading(99,'PREPARING FIRST FRAME');if((params.get('perfTrace')==='1'||(expressway&&params.get('perfTrace')!=='0')))console.info('Wangan vehicle ready',JSON.stringify({ms:performance.now(),programs:renderer.info.programs?.length,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries}));if(!originalModel&&import.meta.env.PROD)lod.prepare(async level=>{
 const url=modelUrl.replace('-optimized.glb','-optimized-lod'+level+'.glb');
 const {scene:body}=await loadVehicle(url);
 await textures.share(body);alignVehicleBody(body);optimizeBody(body);setEconomyMaterials(body,economy);return body;
 });}
    catch(e){fail('Vehicle setup failed: '+String(e));}
  }).catch(()=>{fail('Vehicle load failed');});
  let test=false;window.addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat)test=!test;});
  const renderCeiling=()=>Math.min(devicePixelRatio,1,expressway?Math.sqrt(1920*1080/Math.max(1,innerWidth*innerHeight)):1);
  const resize=()=>{renderer.setPixelRatio(Math.min(renderer.getPixelRatio(),renderCeiling()));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};
  window.addEventListener('resize',resize);document.addEventListener('fullscreenchange',()=>requestAnimationFrame(resize));resize();
  const clock=new FixedClock();let last=performance.now(),time=0,uiTime=0,perfTime=0,frames=0;let fps=0;const frameTimes=new Float64Array(240);let frameIndex=0,frameCount=0;let low=0,p95=0;let quality=renderCeiling();const adaptive=new AdaptiveQuality(quality,quality,expressway?.65:.5,expressway?.05:.1);
  let traceUpload=0;
  const trace=(params.get('perfTrace')==='1'||(expressway&&params.get('perfTrace')!=='0'));const gl=renderer.getContext();const gpuProfiler=trace&&'beginQuery' in gl?new GpuProfiler(gl):null;const steeringCurve=[1,.997,.994,.991,.988,.984,.98];let traceShadow=0,traceShadowMax=0;const shadowStages={projection:0,raster:0,filter:0,mesh:0,transform:0,hull:0};let tracePhysics=0,tracePhysicsMax=0,traceSteps=0,traceRoadMax=0,traceTrafficMax=0,traceUploadMax=0;const traceTimes:number[]=[];let traceElapsed=0,traceFrames=0,traceSlow=0,traceMax=0,traceCpu=0,traceRender=0,traceRoad=0,traceTraffic=0;
  let lastPhase='startup';renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('GPU context lost — reload required');status.hidden=false;});
  const dynamicsTrace=expressway&&params.get('dynamicsTrace')==='1';let dynamicsTime=0;let previousSpeed=0;let runTime=0;let runActive=false;const milestones=new Map<number,number>();
  let traceResume=true;let traceReady=false;
  const frameTrace=trace&&params.get('frameTrace')==='1';let frameId=0;let previousFrame:Record<string,number>|null=null;let longFrameLogged=0,longFrameSeen=0;let worstLongFrame:{intervalMs:number;nextFrameId:number;previous:Record<string,number>}|null=null;
  document.addEventListener('visibilitychange',()=>{traceResume=true;});
  renderer.setAnimationLoop(now=>{
    try{if(warmup&&!loaded){last=now;return;}const cpuStart=performance.now();lastPhase='physics';
    const resetTrace=traceResume||!loaded||!traceReady||document.hidden;traceResume=false;traceReady=loaded&&!document.hidden;if(resetTrace){traceElapsed=traceFrames=traceSlow=traceMax=traceCpu=traceRender=traceRoad=traceTraffic=traceUpload=0;tracePhysics=tracePhysicsMax=traceSteps=traceRoadMax=traceTrafficMax=traceUploadMax=0;traceTimes.length=0;traceShadow=traceShadowMax=0;shadowStages.projection=shadowStages.raster=shadowStages.filter=shadowStages.mesh=shadowStages.transform=shadowStages.hull=0;}const elapsed=resetTrace?0:Math.max(0,(now-last)/1000);const dt=Math.min(elapsed,.1);last=now;
    if(resetTrace){previousFrame=null;longFrameLogged=longFrameSeen=0;worstLongFrame=null;}const currentFrameId=++frameId;let framePhysics=0,frameRoad=0,frameTraffic=0,frameShadow=0;
    if(frameTrace&&!resetTrace&&elapsed*1000>33.3&&previousFrame){const record={intervalMs:elapsed*1000,nextFrameId:currentFrameId,previous:previousFrame};longFrameSeen++;if(!worstLongFrame||record.intervalMs>worstLongFrame.intervalMs)worstLongFrame=record;if(longFrameLogged<9){console.info('Wangan long frame',JSON.stringify(record));longFrameLogged++;}}
    if(loaded&&elapsed>0&&elapsed<1){frameTimes[frameIndex]=elapsed*1000;frameIndex=(frameIndex+1)%frameTimes.length;frameCount=Math.min(frameCount+1,frameTimes.length);}
    perfTime+=elapsed;frames++;uiTime+=elapsed;
    if(!loaded){perfTime=0;frames=0;}else if(perfTime>=2){fps=frames/perfTime;if(frameCount){const sorted=Array.from(frameTimes.subarray(0,frameCount)).sort((a,b)=>a-b);p95=sorted[Math.ceil(frameCount*.95)-1];const tail=sorted.slice(-Math.max(1,Math.ceil(frameCount*.01)));low=1000/(tail.reduce((a,b)=>a+b,0)/tail.length);}adaptive.setCeiling(renderCeiling());const next=(params.get('fixedScale')==='1'||(expressway&&params.get('fixedScale')!=='0'))?renderCeiling():Math.min(renderCeiling(),adaptive.update(fps,p95));if(next!==quality||renderer.getPixelRatio()!==next){quality=next;renderer.setPixelRatio(quality);}perfTime=0;frames=0;}
    if(input.consumeReset()){chase.reset();physics.reset();time=0;frameCount=0;frameIndex=0;}
    const physicsStart=trace?performance.now():0;const alpha=clock.advance(dt,step=>{if(trace&&loaded&&!document.hidden&&!resetTrace)traceSteps++;if(test)time+=step;else if(loaded){const sample=road?routeSurface:sampleHandlingTrack;const controls=input.read();if(expressway&&params.get('heavySteering')==='1'){const kmh=Math.hypot(physics.state.vx,physics.state.vz)*3.6;const t=T.MathUtils.clamp((kmh-50)/50,0,6),i=Math.min(5,Math.floor(t)),curve=steeringCurve;controls.steer*=T.MathUtils.lerp(curve[i],curve[i+1],t-i);}physics.step(step,controls,sample(physics.state.x,physics.state.z),1,sample,road?height:undefined);if(traffic){const hit=traffic.collide(physics.state,selected.length);if(hit>.5){audio.impact(hit);chase.impact(hit);}}if(road){const q=physics.state,loc=project(q.x,q.z),o=loc.o;const side=Math.sign(o)||1;const extent=expressway?Math.abs(Math.sin(q.yaw)*loc.nx+Math.cos(q.yaw)*loc.nz)*selected.length*.5+Math.abs(Math.cos(q.yaw)*loc.nx-Math.sin(q.yaw)*loc.nz)*.95:.4;const limit=Math.max(.5,HALF_WIDTH-extent-.08);if(Math.abs(o)>limit){const edge=point(loc.s,side*limit);q.x=edge.x;q.z=edge.z;const v=q.vx*loc.nx+q.vz*loc.nz;if(v*side>0){const restitution=expressway?.04:.2;q.vx-=(1+restitution)*v*loc.nx;q.vz-=(1+restitution)*v*loc.nz;if(expressway)q.yawRate*=.75;if(Math.abs(v)>.5){audio.impact(Math.abs(v));chase.impact(Math.abs(v));}}}}else{const hit=physics.resolveArenaBoundary();audio.impact(hit);chase.impact(hit);}}});
    if(trace&&loaded&&!document.hidden&&!resetTrace){const ms=performance.now()-physicsStart;framePhysics=ms;tracePhysics+=ms;tracePhysicsMax=Math.max(tracePhysicsMax,ms);}const p=physics.interpolate(alpha);
    rig.root.position.x=p.x;rig.root.position.z=p.z;rig.root.rotation.y=p.yaw;lastPhase='streaming';const roadStart=trace?performance.now():0;if(route)route.update(project(p.x,p.z).s);if(cityReady)city?.update(project(p.x,p.z).s);if(trace&&loaded&&!document.hidden&&!resetTrace){const ms=performance.now()-roadStart;frameRoad=ms;traceRoad+=ms;traceRoadMax=Math.max(traceRoadMax,ms);}if(expressway){const s=expresswayProfile.project(p.x,p.z).s;if(v14){const blend=expresswayProfile.tunnelBlend(s);renderer.toneMappingExposure+=(.67-.10*blend-renderer.toneMappingExposure)*(1-Math.exp(-2*dt));}if(scene.fog instanceof T.FogExp2){const target=params.get('fog')==='0'?0:.0055-.0037*expresswayProfile.tunnelBlend(s);scene.fog.density+=(target-scene.fog.density)*(1-Math.exp(-2*dt));}if(traffic){const trafficStart=trace?performance.now():0;const q=physics.state,loc=expresswayProfile.project(q.x,q.z);const forward=q.vx*loc.nz-q.vz*loc.nx,lateral=q.vx*loc.nx+q.vz*loc.nz;const angle=q.yaw-Math.atan2(-loc.nz,loc.nx);traffic.update(s,dt,loaded?{s:loc.s,o:loc.o,speed:forward,lateralSpeed:lateral,length:Math.abs(Math.cos(angle))*selected.length+Math.abs(Math.sin(angle))*1.85,width:Math.abs(Math.sin(angle))*selected.length+Math.abs(Math.cos(angle))*1.85,player:true}:undefined);if(trace&&loaded&&!document.hidden&&!resetTrace){const ms=performance.now()-trafficStart;frameTraffic=ms;traceTraffic+=ms;traceTrafficMax=Math.max(traceTrafficMax,ms);}}if(params.get('zoneLighting')!=='0')wanganLighting.update(s,highwayLights,hemisphere,cinematic,v14,physics.state.vx*expresswayProfile.project(p.x,p.z).nz-physics.state.vz*expresswayProfile.project(p.x,p.z).nx,params.get('continuousLighting')!=='0');else{const insideTunnel=expresswayProfile.tunnel(s),bakedTunnel=params.get('bakedTunnel')!=='0';const spacing=insideTunnel?16:40;highwayLights.forEach((l,i)=>{l.intensity=insideTunnel&&bakedTunnel?(i===0?180:0):350;const at=Math.floor(s/spacing)*spacing+(i-1)*spacing+spacing/2,q=expresswayProfile.point(at,i%2?4.5:-4.5);l.position.set(q.x,q.y+(expresswayProfile.tunnel(at)?5.3:7.7),q.z);});}}lastPhase='vehicle';if(road){rig.root.position.y=cgHeight+height(p.x,p.z);const c=Math.cos(p.yaw),n=Math.sin(p.yaw);rig.root.rotation.x=Math.atan2(height(p.x-n,p.z-c)-height(p.x+n,p.z+c),2);rig.root.rotation.z=Math.atan2(height(p.x+c,p.z-n)-height(p.x-c,p.z+n),2);}
    if(loaded&&geometryShadows&&geometryShadows.mesh.visible){const shadowStart=trace?performance.now():0;geometryShadows.begin(elapsed*1000);geometryShadows.add(rig.root,highwayLights,height,true);traffic?.visitShadowModels(model=>geometryShadows.add(model,highwayLights,height));geometryShadows.end();if(trace&&!document.hidden&&!resetTrace){const ms=performance.now()-shadowStart;frameShadow=ms;traceShadow+=ms;traceShadowMax=Math.max(traceShadowMax,ms);const stages=geometryShadows.timings;shadowStages.projection+=stages.projection;shadowStages.raster+=stages.raster;shadowStages.filter+=stages.filter;shadowStages.mesh+=stages.mesh;shadowStages.transform+=stages.transform;shadowStages.hull+=stages.hull;}}else if(loaded&&!geometryShadows){const ground=road?height:undefined;shadows.set(0,p.x,p.z,p.yaw,1.8,selected.length,ground);let i=20;for(const w of rig.wheels.values()){const q=w.steer.getWorldPosition(new T.Vector3());shadows.set(i++,q.x,q.z,p.yaw,.28,.65,ground);}shadows.clearFrom(40);let npcShadow=40;npcShadow=shadows.cast(npcShadow,p.x,p.z,p.yaw,1.8,selected.length,highwayLights,ground);traffic?.visitShadows((x,z,yaw,width,length)=>{shadows.set(npcShadow++,x,z,yaw,width,length,ground);npcShadow=shadows.cast(npcShadow,x,z,yaw,width,length,highwayLights,ground);});}
    lights.update(input.read().brake>0);if(loaded)audio.update(physics,input.read().throttle,(road?routeSurface:sampleTrack)(p.x,p.z),!test,mode,expressway&&expresswayProfile.tunnel(project(p.x,p.z).s));
    exhaust.update(dt,loaded?input.read().throttle:0);rig.body.rotation.x=physics.suspension.pitch;rig.body.rotation.z=physics.suspension.roll;
    if(loaded&&uiTime>=.1){hud.update(physics,mode,audio.muted);hud.performance(fps,renderer.info.render.calls,renderer.info.render.triangles,quality,economy,low,p95,renderer.info.memory.textures,renderer.info.memory.geometries);uiTime=0;}
    if(loaded)for(const id of ['FL','FR','RL','RR'] as const)rig.setWheelPose(id,test&&id.startsWith('F')?Math.sin(time)*0.3:physics.steeringFor(id),test?time*2:physics.wheels[id].angle);
    tireFx?.update(dt,physics,rig,road?height:()=>0,loaded&&!test);
    spray.points.visible=false;
    chase.update(camera,rig.root,mode,dt,physics.state.vx,physics.state.vz,physics.drivetrain.rpmFraction);if(speedFx){const speed=Math.hypot(physics.state.vx,physics.state.vz);const target=loaded?T.MathUtils.smoothstep(speed,35,90)*.65:0;speedFxOpacity+=(target-speedFxOpacity)*(1-Math.exp(-4*Math.min(dt,.1)));if(Math.abs(target-speedFxOpacity)<.001)speedFxOpacity=target;const opacity=speedFxOpacity.toFixed(3);if(speedFx.style.opacity!==opacity)speedFx.style.opacity=opacity;}
    if(loaded&&!originalModel)lod.update(economy,0,camera.position.distanceTo(rig.root.position));
    
    if(resetTrace){runActive=false;previousSpeed=0;dynamicsTime=0;}if(dynamicsTrace&&loaded&&!document.hidden&&!resetTrace){const kmh=Math.hypot(physics.state.vx,physics.state.vz)*3.6;if(kmh<2){runTime=0;runActive=true;milestones.clear();}else if(runActive){runTime+=dt;for(const mark of [100,200,250,300])if(previousSpeed<mark&&kmh>=mark&&!milestones.has(mark)){milestones.set(mark,runTime);console.info('Wangan acceleration',JSON.stringify({car:selected.id,kmh:mark,seconds:runTime}));}}previousSpeed=kmh;dynamicsTime+=dt;if(dynamicsTime>=1){dynamicsTime=0;console.info('Wangan dynamics',JSON.stringify({car:selected.id,gear:physics.drivetrain.gear,rpm:physics.drivetrain.rpm,clutch:physics.drivetrain.clutch,...physics.telemetry,...physics.drivetrain.telemetry}));}}
    lastPhase='render';const programsBefore=renderer.info.programs?.length??0;const programKeysBefore=trace&&loaded?new Set(renderer.info.programs?.map(p=>p.cacheKey)):undefined;const renderStart=performance.now();if(loaded&&!document.hidden)gpuProfiler?.begin();renderer.info.autoReset=false;renderer.info.reset();let reflectionFrameMs=0,reflectionProgramsDelta=0;const reflectionBefore=liveReflection?.updates??0;try{const reflectionStart=performance.now();if(loaded&&!document.hidden)liveReflection?.update(renderer,scene,rig.root,dt);reflectionFrameMs=performance.now()-reflectionStart;reflectionProgramsDelta=(renderer.info.programs?.length??0)-programsBefore;if(speedBlur)speedBlur.render(renderer,scene,camera,Math.hypot(physics.state.vx,physics.state.vz),dt,loaded,expressway?expresswayProfile.tunnelBlend(project(p.x,p.z).s):0);else renderer.render(scene,camera);}finally{renderer.info.autoReset=true;gpuProfiler?.end();}const renderMs=performance.now()-renderStart;if(programKeysBefore&&trace&&loaded&&!document.hidden){const added=renderer.info.programs?.filter(p=>!programKeysBefore.has(p.cacheKey)).map(p=>({name:p.name,key:p.cacheKey}));if(added?.length)console.info('Wangan shader variants',JSON.stringify({roadPosition:expressway?project(p.x,p.z).s:null,added}));}if(trace&&loaded&&!document.hidden&&renderMs>50)console.info('Wangan slow render',JSON.stringify({ms:renderMs,reflectionFrameMs,reflectionCaptured:(liveReflection?.updates??0)>reflectionBefore,reflectionProgramsDelta,mainPipelineMs:renderMs-reflectionFrameMs,mainPipelineProgramsDelta:(renderer.info.programs?.length??0)-programsBefore-reflectionProgramsDelta,programsBefore,programsDelta:(renderer.info.programs?.length??0)-programsBefore,cinematic,programs:renderer.info.programs?.length,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,blur:!!speedBlur,reflectionCaptureMs:liveReflection?.lastCaptureMs??0,reflectionCycleMs:liveReflection?.lastCycleMs??0,reflectionFaces:liveReflection?.facesRendered??0,reflectionPendingFace:liveReflection?.pendingFace??-1,reflectionCaptureMode:liveReflection?.captureMode??'disabled'}));if(trace&&loaded&&!document.hidden&&!resetTrace){if(frameTrace){const cpuMs=performance.now()-cpuStart;previousFrame={frameId:currentFrameId,cpuMs,physicsMs:framePhysics,roadMs:frameRoad,trafficMs:frameTraffic,shadowMs:frameShadow,renderMs,otherCpuMs:Math.max(0,cpuMs-framePhysics-frameRoad-frameTraffic-frameShadow-renderMs),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,programs:renderer.info.programs?.length??0,roadPosition:expressway?project(p.x,p.z).s:0};}traceTimes.push(elapsed*1000);traceElapsed+=elapsed;traceFrames++;traceSlow+=elapsed>.05?1:0;traceMax=Math.max(traceMax,elapsed*1000);traceCpu+=performance.now()-cpuStart;traceRender+=renderMs;if(traceElapsed>=10){const metrics=benchmarkStats(traceTimes);if(worstLongFrame)console.info('Wangan long frame worst',JSON.stringify(worstLongFrame));console.info('Wangan benchmark',JSON.stringify({...metrics,longFrameSeen,longFrameLogged:longFrameLogged+(worstLongFrame?1:0),roadPosition:expressway?project(p.x,p.z).s:null,roadPreload:route instanceof ExpresswayRoad?route.preloadStats:null,cinematic,v14,liveReflection:!!liveReflection,reflectionUpdates:liveReflection?.updates??0,filmGrain:params.get('filmGrain')!=='0',physicsSteps:traceSteps,physicsHz:traceSteps/traceElapsed,meanPhysicsMs:tracePhysics/traceFrames,maxPhysicsMs:tracePhysicsMax,maxRoadMs:traceRoadMax,maxTrafficMs:traceTrafficMax,meanCpuMs:traceCpu/traceFrames,meanRoadMs:traceRoad/traceFrames,meanTrafficMs:traceTraffic/traceFrames,npc:traffic?.stats(),meanShadowCpuMs:traceShadow/traceFrames,maxShadowCpuMs:traceShadowMax,meanShadowStagesMs:{projection:shadowStages.projection/traceFrames,raster:shadowStages.raster/traceFrames,filter:shadowStages.filter/traceFrames,mesh:shadowStages.mesh/traceFrames,transform:shadowStages.transform/traceFrames,hull:shadowStages.hull/traceFrames},reflectionCaptureMs:liveReflection?.lastCaptureMs??0,reflectionCycleMs:liveReflection?.lastCycleMs??0,reflectionFaces:liveReflection?.facesRendered??0,reflectionPendingFace:liveReflection?.pendingFace??-1,reflectionCaptureMode:liveReflection?.captureMode??'disabled',programs:renderer.info.programs?.length,meanRenderSubmissionMs:traceRender/traceFrames,gpu:gpuProfiler?.snapshot(),scale:quality,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,traffic:!!traffic}));longFrameLogged=longFrameSeen=0;worstLongFrame=null;traceElapsed=traceFrames=traceSlow=traceMax=traceCpu=traceRender=traceRoad=traceTraffic=traceUpload=0;tracePhysics=tracePhysicsMax=traceSteps=traceRoadMax=traceTrafficMax=traceUploadMax=0;traceTimes.length=0;traceShadow=traceShadowMax=0;shadowStages.projection=shadowStages.raster=shadowStages.filter=shadowStages.mesh=shadowStages.transform=shadowStages.hull=0;}}
    if(loaded&&traffic&&!trafficStarted&&params.get('trafficModels')!=='0'){trafficStarted=true;setTimeout(()=>{void traffic.loadCivilianModels(loadNpc).catch(e=>console.warn('Traffic loading failed',e));},1500);}
    if(loaded&&!status.hidden){loading(100,'READY');status.hidden=true;hud.show();}
    }catch(e){renderer.setAnimationLoop(null);console.error('Frame failure',lastPhase,e);status.hidden=false;fail('Frame failure ('+lastPhase+'): '+String(e));}
  });
}
const start=()=>{status.hidden=false;void boot().catch(e=>{fail('Initialization failed: '+String(e));});};
if(params.has('map')||params.has('car')||params.has('cars'))start();else{
 status.hidden=true;const menu=document.createElement('section');menu.className='start-menu';menu.innerHTML='<div class="start-panel"><div class="loading-brand">CRIMED<span>SLIDE</span></div><p>NIGHT OPERATIONS / SELECT SESSION</p><form><label>LOCATION<select name="map"><option value="arena">Industrial Arena</option><option value="mountain">Mountain Pass</option><option value="expressway">Expressway Run</option></select></label><label>VEHICLE<select name="car">'+cars.map(c=>'<option value="'+c.id+'">'+c.name+' — '+c.engine+'</option>').join('')+'</select></label><button type="submit">START SESSION</button></form></div>';app.append(menu);menu.querySelector('form')!.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.currentTarget as HTMLFormElement);params.set('map',String(data.get('map')));params.set('car',String(data.get('car')));location.search=params.toString();});
}

