import * as T from 'three';
import type {WheelId} from './VehicleSpec';
// Measured from unique brake-disc vertices in original GLB world coordinates.
// Disc centroid lies on the hub axis; the smallest covariance eigenvector is its normal.
import manifest from '../../assets/vehicles/nissan-240sx.json';
const data:Record<WheelId,{center:number[];axis:number[]}>=manifest.calibration.wheels;
export function wheelCalibration(id:WheelId){const d=data[id];return {center:new T.Vector3().fromArray(d.center),axis:new T.Vector3().fromArray(d.axis).normalize()};}
