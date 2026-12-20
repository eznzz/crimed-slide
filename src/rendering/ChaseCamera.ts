import * as T from 'three';
export class ChaseCamera {
  private target = new T.Vector3();
  private desired = new T.Vector3();
  private look = new T.Vector3();
  private initialized=false;
  update(camera:T.PerspectiveCamera, root:T.Object3D, dt:number) {
    root.updateWorldMatrix(true,false);
    this.desired.set(0,2.4,6.8); root.localToWorld(this.desired);
    this.look.set(0,0.5,-2.5); root.localToWorld(this.look);
    const a=this.initialized?1-Math.exp(-7*Math.max(0,dt)):1;
    camera.position.lerp(this.desired,a);
    this.target.lerp(this.look,a);
    camera.lookAt(this.target); this.initialized=true;
  }
}
