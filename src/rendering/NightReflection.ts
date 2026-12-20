import * as T from 'three';
// Capture the static environment once, before vehicles are added.
// Temporary HDR emitter panels represent the luminous faces of the street lamps.
export function createNightReflection(renderer:T.WebGLRenderer,scene:T.Scene):T.WebGLRenderTarget{
 const emitters=new T.Group();
 const geometry=new T.BoxGeometry(1.2,.12,.55);
 const material=new T.MeshBasicMaterial({color:new T.Color(0xffe6bc).multiplyScalar(12),toneMapped:false});
 for(const x of [-18,18])for(const z of [-18,18]){
 const panel=new T.Mesh(geometry,material);panel.position.set(x,7.88,z);emitters.add(panel);
 }
 const generator=new T.PMREMGenerator(renderer);
 scene.add(emitters);
 try{return generator.fromScene(scene,0.015,.1,300,{size:256,position:new T.Vector3(0,1.1,-8)});}
 finally{scene.remove(emitters);geometry.dispose();material.dispose();generator.dispose();}
}
