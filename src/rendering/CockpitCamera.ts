import * as T from 'three';
export class CockpitCamera {
 private eye=new T.Vector3();private target=new T.Vector3();private up=new T.Vector3();
 update(camera:T.PerspectiveCamera,body:T.Group){
  body.updateWorldMatrix(true,false);
  // Provisional left-hand driver eye in vehicle CG coordinates.
  this.eye.set(-.34,.66,.28);this.target.set(-.34,.60,-8);
  body.localToWorld(this.eye);body.localToWorld(this.target);
  this.up.set(0,1,0).transformDirection(body.matrixWorld);
  camera.position.copy(this.eye);camera.up.copy(this.up);camera.lookAt(this.target);
 }
}
