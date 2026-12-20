import * as THREE from 'three';
import { wheelMounts, vehicleSpec, type WheelId } from './VehicleSpec';
export class VehicleRig {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  readonly wheels = new Map<WheelId, {steer: THREE.Group; spin: THREE.Group; axis: THREE.Vector3}>();
  constructor() {
    this.root.position.y = vehicleSpec.cgHeight;
    this.root.add(this.body);
    for (const mount of wheelMounts()) {
      const steer = new THREE.Group();
      steer.position.set(mount.x,mount.y,mount.z);
      const spin = new THREE.Group();
      steer.add(spin);
      this.root.add(steer);
      this.wheels.set(mount.id,{steer,spin,axis:new THREE.Vector3(1,0,0)});
    }
  }
  setWheelPose(id: WheelId, steering: number, rotation: number) {
    const wheel = this.wheels.get(id)!;
    wheel.steer.rotation.y = steering;
    wheel.spin.quaternion.setFromAxisAngle(wheel.axis,rotation);
  }
}
