import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FixedClock } from './core/GameLoop';
import { VehicleRig } from './vehicle/VehicleRig';
import { bindVehicle } from './vehicle/BindVehicle';
import { ChaseCamera } from './rendering/ChaseCamera';
import { createTestTrack } from './world/TestTrack';
import { VehiclePhysics } from './physics/VehiclePhysics';
import { KeyboardInput } from './core/KeyboardInput';
import { sampleTrack } from './world/TrackSurface';
import { WaterSpray } from './rendering/WaterSpray';
import { DrivingAudio } from './audio/DrivingAudio';
import { DrivingHud } from './ui/DrivingHud';
import { CockpitCamera } from './rendering/CockpitCamera';
import './style.css';
const app=document.querySelector<HTMLElement>('#app')!;
const status=document.createElement('div');status.className='status';app.append(status);
status.textContent='CRIMED SLIDE / Loading vehicle';
function boot(){
  const scene=new T.Scene();scene.background=new T.Color(0x9ca9ad);scene.fog=new T.FogExp2(0x9ca9ad,0.008);
  const camera=new T.PerspectiveCamera(55,1,0.1,300);
  const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;app.prepend(renderer.domElement);
  const pmrem=new T.PMREMGenerator(renderer);const env=new RoomEnvironment();scene.environment=pmrem.fromScene(env).texture;env.dispose();pmrem.dispose();
  scene.add(new T.HemisphereLight(0xe4efff,0x51594b,1.5));
  const sun=new T.DirectionalLight(0xfff5df,1.5);sun.position.set(8,15,5);sun.castShadow=true;scene.add(sun);
  scene.add(createTestTrack());
  const spray=new WaterSpray();scene.add(spray.points);
  const rig=new VehicleRig();scene.add(rig.root);
  const chase=new ChaseCamera();chase.update(camera,rig.root,0);
  const orbit=new OrbitControls(camera,renderer.domElement);orbit.target.set(0,0.8,0);orbit.enableDamping=true;orbit.enabled=false;
  const physics=new VehiclePhysics(); const input=new KeyboardInput();
  const audio=new DrivingAudio();const hud=new DrivingHud(app);const cockpit=new CockpitCamera();
  let mode=0,loaded=false;
  window.addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat)audio.toggle();});
  window.addEventListener('pointerdown',()=>audio.unlock());
  window.addEventListener('keydown',()=>audio.unlock());
  window.addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.repeat){mode=(mode+1)%3;orbit.enabled=mode===2;camera.fov=mode===1?75:55;camera.updateProjectionMatrix();if(orbit.enabled){orbit.target.copy(rig.root.position);orbit.update();}}});
  new GLTFLoader().load(import.meta.env.BASE_URL+'models/nissan-240sx.glb',({scene:model})=>{
    try{bindVehicle(model,rig);rig.root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});loaded=true;status.hidden=true;hud.show();}
    catch(e){status.textContent='Rig binding failed: '+String(e);}
  },undefined,()=>{status.textContent='Vehicle load failed';});
  let test=false;window.addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat)test=!test;});
  const resize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};
  window.addEventListener('resize',resize);resize();
  const clock=new FixedClock();let last=performance.now(),time=0;
  renderer.setAnimationLoop(now=>{
    const dt=Math.max(0,Math.min((now-last)/1000,0.1));last=now;
    if(input.consumeReset()){physics.reset();time=0;}
    const alpha=clock.advance(dt,step=>{if(test)time+=step;else if(loaded)physics.step(step,input.read(),sampleTrack(physics.state.x,physics.state.z),1,sampleTrack);});
    const p=physics.interpolate(alpha);
    rig.root.position.x=p.x;rig.root.position.z=p.z;rig.root.rotation.y=p.yaw;
    rig.body.rotation.x=physics.suspension.pitch;rig.body.rotation.z=physics.suspension.roll;
    if(loaded){hud.update(physics,mode,audio.muted);audio.update(physics,input.read().throttle,sampleTrack(p.x,p.z),!test);}
    if(loaded)for(const id of ['FL','FR','RL','RR'] as const)rig.setWheelPose(id,test&&id.startsWith('F')?Math.sin(time)*0.3:physics.steeringFor(id),test?time*2:physics.wheels[id].angle);
    spray.update(dt,physics,loaded&&!test);
    if(orbit.enabled)orbit.update();else if(mode===1)cockpit.update(camera,rig.body);else chase.update(camera,rig.root,dt);
    renderer.render(scene,camera);
  });
}
try{boot();}catch(e){status.textContent='WebGL initialization failed: '+String(e);}
