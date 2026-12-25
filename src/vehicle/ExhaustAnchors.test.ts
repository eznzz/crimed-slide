import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {exhaustOutlets,fitOutletDirection,stockExhaustCandidate} from './ExhaustAnchors';
function fixture(){const body=new T.Group();body.add(new T.Mesh(new T.BoxGeometry(1.8,1,4),new T.MeshBasicMaterial()));return body;}
function pipe(body:T.Group,x:number,z:number){const mat=new T.MeshBasicMaterial();mat.name='exhaust';const m=new T.Mesh(new T.CylinderGeometry(.05,.05,.2,16),mat);m.rotation.x=Math.PI/2;m.position.set(x,-.35,z);body.add(m);}
describe('exhaust calibration',()=>{it('separates staggered outlets in local space',()=>{const b=fixture();pipe(b,-.25,1.95);pipe(b,.25,1.83);b.rotation.y=1.2;b.position.set(12,3,7);const o=exhaustOutlets(b,'240sx');expect(o).toHaveLength(2);expect(o[0].position.x).toBeCloseTo(-.25);expect(o[1].position.x).toBeCloseTo(.25);expect(o[0].position.z).toBeGreaterThan(o[1].position.z);expect(o[0].diameter).toBeCloseTo(.1);});it('does not invent outlets on unnamed body geometry',()=>{expect(exhaustOutlets(fixture(),'240sx')).toEqual([]);});});

it('fits a tilted terminal ring and rejects degenerate points',()=>{const n=new T.Vector3(.2,.1,1).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),n);const ring=Array.from({length:32},(_,i)=>new T.Vector3(.05*Math.cos(i*Math.PI/16),.05*Math.sin(i*Math.PI/16),0).applyQuaternion(q));expect(fitOutletDirection(ring).dot(n)).toBeGreaterThan(.999);expect(fitOutletDirection([new T.Vector3()]).z).toBe(1);});

it('restricts stock exhaust candidates to audited bindings',()=>{expect(stockExhaustCandidate('stock-brz','Object_10','MI_Exhaust_DP.358')).toBe(true);expect(stockExhaustCandidate('stock-brz','Object_144','MI_Exhaust.277')).toBe(false);expect(stockExhaustCandidate('stock-m3','exhaust','exhaust')).toBe(false);});

it('restricts newly audited nickel exhaust bindings to their exact nodes',()=>{expect(stockExhaustCandidate('stock-s15','Object_225','M_Opaque_NickelSmooth_Max')).toBe(true);expect(stockExhaustCandidate('stock-m3','Object_122','M_Opaque_NickelSmooth_Max.001')).toBe(true);expect(stockExhaustCandidate('stock-m3','Object_124','M_Opaque_NickelRough_Max')).toBe(false);});

it('accepts only exact additional stock exhaust bindings',()=>{expect(stockExhaustCandidate('stock-z432','Object_84','Vehicle_Exterior_mm_ext')).toBe(true);expect(stockExhaustCandidate('stock-s13','Object_256','Material.004')).toBe(true);expect(stockExhaustCandidate('stock-nsx','Object_141','Metal')).toBe(true);expect(stockExhaustCandidate('stock-nsx','Object_142','Metal')).toBe(false);});

it('limits merged rear-kit trials to audited stock materials',()=>{expect(stockExhaustCandidate('stock-fc3s','FC:SM_RearKit_0000_004','FCMAT_Details_MAT_237')).toBe(true);expect(stockExhaustCandidate('stock-sti','sub_1:SM_RearKit_0000_002','sub_1MAT_Details_MAT_069')).toBe(true);expect(stockExhaustCandidate('stock-sti','SM_Body','sub_1MAT_Details_MAT_069')).toBe(false);});

it('limits AE86 and R34 stock trials to audited primitives',()=>{expect(stockExhaustCandidate('stock-ae86','Object_44','MAT_Details_Chassis_0000.035')).toBe(true);expect(stockExhaustCandidate('stock-r34','Object_29','r1Nissan_SkylineGTRR34TNR0_2002Base_Material1')).toBe(true);expect(stockExhaustCandidate('stock-r34','Object_32','r1Nissan_SkylineGTRR34TNR0_2002Base_Material1')).toBe(false);});
