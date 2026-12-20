import * as T from 'three';
import type {WheelId} from './VehicleSpec';
// Measured from unique brake-disc vertices in original GLB world coordinates.
// Disc centroid lies on the hub axis; the smallest covariance eigenvector is its normal.
const data:Record<WheelId,{center:number[];axis:number[]}>={
 FL:{center:[-1.02236713,-.31207668,-1.58791184],axis:[.982614922,-.185655367,.00000167062]},
 FR:{center:[1.02236713,-.31207668,-1.58791184],axis:[.982614910,.185655429,-.00000172042]},
 RL:{center:[-.92074337,-.30355902,1.41655503],axis:[1,-.000000581862,.00000446570]},
 RR:{center:[.92074337,-.30355902,1.41655503],axis:[1,.000000581862,-.00000446570]}
};
export function wheelCalibration(id:WheelId){const d=data[id];return {center:new T.Vector3().fromArray(d.center),axis:new T.Vector3().fromArray(d.axis).normalize()};}
