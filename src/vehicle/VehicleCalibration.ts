import * as T from 'three';
import type {ExhaustOutlet} from './ExhaustAnchors';
type Vec=[number,number,number];
type Lamp={position:Vec;size?:[number,number]};
export type CalibrationProfile={front?:[Lamp,Lamp];rear?:[Lamp,Lamp];exhaust?:{position:Vec;direction:Vec;diameter:number}[]};
// Body-local metres. Only populate after actual model and in-game verification.
export const calibrationProfiles:Record<string,CalibrationProfile>={};
export function calibratedOutlets(car:string,automatic:ExhaustOutlet[]):ExhaustOutlet[]{
 const entries=calibrationProfiles[car]?.exhaust;if(!entries)return automatic;
 return entries.map(o=>({position:new T.Vector3(...o.position),direction:new T.Vector3(...o.direction).normalize(),diameter:o.diameter}));
}
export function calibrationMarker(body:T.Object3D,position:T.Vector3,direction:T.Vector3,color:number,measured:boolean){
 if(typeof location==='undefined'||new URLSearchParams(location.search).get('vehicleCal')!=='1')return;
 const marker=new T.Group();marker.name='calibration-debug';marker.position.copy(position);
 const mesh=new T.Mesh(new T.SphereGeometry(.035,8,6),new T.MeshBasicMaterial({color:measured?color:0xff00ff,depthTest:false,depthWrite:false,toneMapped:false}));mesh.renderOrder=999;marker.add(mesh);
 const arrow=new T.ArrowHelper(direction.clone().normalize(),new T.Vector3(),.32,measured?color:0xff00ff,.08,.05);marker.add(arrow);body.add(marker);
}
