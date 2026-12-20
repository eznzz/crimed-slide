import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FixedClock } from './core/GameLoop';
import { sampleAsphalt } from './physics/SurfaceModel';
import './style.css';

const app = document.querySelector<HTMLElement>('#app')!;
const status = document.createElement('div');
status.className = 'status';
status.textContent = 'CRIMED SLIDE / Loading vehicle';
app.append(status);
function boot() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ca9ad);
  scene.fog = new THREE.FogExp2(0x9ca9ad, 0.008);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 300);
  camera.position.set(7, 4, 8);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  app.prepend(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.8, 0);
  controls.enableDamping = true;
  scene.add(new THREE.HemisphereLight(0xe4efff, 0x51594b, 2));
  const sun = new THREE.DirectionalLight(0xfff5df, 2);
  sun.position.set(8, 15, 5);
  scene.add(sun);
  const surface = sampleAsphalt(0.8);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x303438, roughness: surface.roughness }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const grid = new THREE.GridHelper(40, 40, 0x657077, 0x41494d);
  grid.position.y = 0.005;
  scene.add(grid);
  const marker = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 4.5), new THREE.MeshStandardMaterial({color:0x707c85, wireframe:true}));
  marker.position.y = 0.6;
  scene.add(marker);
  new GLTFLoader().load(import.meta.env.BASE_URL + 'models/nissan-240sx.glb', ({scene: model}) => {
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.length()) || Math.max(size.x,size.z) <= 0) {
      status.textContent = 'Invalid vehicle bounds'; return;
    }
    const root = new THREE.Group();
    root.add(model);
    root.scale.setScalar(4.5 / Math.max(size.x,size.z));
    root.updateMatrixWorld(true);
    const scaled = new THREE.Box3().setFromObject(root);
    const center = scaled.getCenter(new THREE.Vector3());
    root.position.set(-center.x,-scaled.min.y,-center.z);
    scene.add(root);
    scene.remove(marker);
    marker.geometry.dispose();
    marker.material.dispose();
    status.textContent = 'CRIMED SLIDE / Vehicle preview / 120 Hz clock';
  }, undefined, () => { status.textContent = 'Vehicle missing or invalid — wireframe placeholder'; });
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();
  const clock = new FixedClock();
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    clock.advance((now-last)/1000, () => { /* simulation hook */ });
    last = now;
    controls.update();
    renderer.render(scene,camera);
  });
}
try { boot(); } catch (error) { status.textContent = 'WebGL initialization failed: ' + String(error); }
