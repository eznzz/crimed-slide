import {it,expect,vi} from 'vitest';
import * as T from 'three';
import {VehicleLights} from './VehicleLights';
import {calibrationProfiles} from './VehicleCalibration';

function bodyWithHolder(){
 const body=new T.Group(),holder=new T.Group();holder.name='player-aligned-import';body.add(holder);
 holder.add(new T.Mesh(new T.BoxGeometry(2,1,4),new T.MeshStandardMaterial()));
 return {body,holder};
}
function mesh(holder:T.Group,name:string,material:string,x:number,z=-1.8){
 const m=new T.Mesh(new T.BoxGeometry(.25,.15,.1),new T.MeshStandardMaterial());m.name=name;m.material.name=material;m.position.set(x,.3,z);holder.add(m);return m;
}
function optics(body:T.Group){
 const beams=body.children.filter((o):o is T.SpotLight=>o instanceof T.SpotLight);
 const glints=body.children.filter((o):o is T.Sprite=>o instanceof T.Sprite&&o.name==='player-front-glint');
 return {beams,glints};
}
function expectShared(body:T.Group){
 const {beams,glints}=optics(body);expect(beams).toHaveLength(2);expect(glints).toHaveLength(2);
 for(let i=0;i<2;i++){expect(beams[i].position.distanceTo(glints[i].position)).toBeLessThan(1e-8);expect(glints[i].material.color.getHex()).toBe(0xffffff);expect(beams[i].target.position.z-beams[i].position.z).toBeCloseTo(-22);}
 return {beams,glints};
}
it('shares audited stock UV origins even without emissive meshes',()=>{
 const {body}=bodyWithHolder();new VehicleLights(body,'stock-brz').bind();expectShared(body);
});
it('prioritizes explicit calibration and size over geometry',()=>{
 const {body,holder}=bodyWithHolder();mesh(holder,'headlight_l','headlight_l',-.6);mesh(holder,'headlight_r','headlight_r',.6);
 calibrationProfiles.rx7={front:[{position:[-.5,.4,-1.7],size:[.2,.1]},{position:[.5,.4,-1.7]}]};
 try{new VehicleLights(body,'rx7').bind();const {beams,glints}=expectShared(body);expect(beams[0].position.toArray()).toEqual([-.5,.4,-1.7]);expect(glints[0].scale.toArray()).toEqual([.2,.1,1]);}finally{delete calibrationProfiles.rx7;}
});
it('uses exact packed RWB front candidates without making the atlas emissive',()=>{
 const {body,holder}=bodyWithHolder();const left=mesh(holder,'wing_lf_ok','comet_lights',-.6),right=mesh(holder,'wing_rf_ok','comet_lights',.6);
 const lights=new VehicleLights(body,'911');lights.bind();const {beams,glints}=expectShared(body);expect(left.material.emissive.getHex()).toBe(0);expect(right.material.emissive.getHex()).toBe(0);
 lights.toggle();expect(beams.every(b=>b.intensity===0)).toBe(true);expect(glints.every(g=>g.material.opacity===0)).toBe(true);
 lights.toggle();expect(beams.every(b=>b.intensity>0)).toBe(true);expect(glints.every(g=>g.material.opacity>0)).toBe(true);
});
it('rejects unknown geometry and wrong-end packed candidates',()=>{
 const {body,holder}=bodyWithHolder();mesh(holder,'wing_lf_ok','comet_lights',-.6,1.8);mesh(holder,'wing_rf_ok','other',.6);
 new VehicleLights(body,'911').bind();const {beams,glints}=optics(body);expect(beams).toHaveLength(2);expect(glints).toHaveLength(0);
});
it('gates FC3S calibrated optics until the popup is fully open',()=>{
 const {body,holder}=bodyWithHolder();for(const side of [-1,1]){const hinge=new T.Group();hinge.name='stock-fc3s-popup-hinge-'+side;holder.add(hinge);}
 const clock=vi.spyOn(performance,'now').mockReturnValue(0);
 try{const lights=new VehicleLights(body,'stock-fc3s');lights.bind();const {beams,glints}=expectShared(body);lights.toggle();clock.mockReturnValue(700);lights.update(false);lights.toggle();clock.mockReturnValue(1050);lights.update(false);expect(beams.every(b=>b.intensity===0)).toBe(true);expect(glints.every(g=>g.material.opacity===0)).toBe(true);clock.mockReturnValue(1400);lights.update(false);expect(beams.every(b=>b.intensity>0)).toBe(true);expect(glints.every(g=>g.material.opacity>0)).toBe(true);}finally{clock.mockRestore();}
});

it('does not use the FC3S popup calibration if hinge binding fails',()=>{
 const {body}=bodyWithHolder();new VehicleLights(body,'stock-fc3s').bind();const {beams,glints}=optics(body);expect(glints).toHaveLength(0);expect(beams).toHaveLength(2);expect(beams[0].position.y).toBeCloseTo(.04);
});

it('limits S15 packed glints to audited front cells without atlas emission',()=>{
 const {body,holder}=bodyWithHolder();const m:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>=mesh(holder,'Object_64','tail',0);m.geometry.dispose();m.geometry=new T.BufferGeometry();m.geometry.setAttribute('position',new T.Float32BufferAttribute([-.65,.47,-1.87,-.66,.48,-1.86,.65,.47,-1.87,.66,.48,-1.86,0,.8,-1.9,.8,.7,-1.95],3));m.position.set(0,0,0);new VehicleLights(body,'s15').bind();const {beams}=expectShared(body);expect(Math.abs(beams[0].position.x)).toBeCloseTo(.655);expect(beams[0].position.y).toBeCloseTo(.475);expect(m.material.emissive.getHex()).toBe(0);
});
