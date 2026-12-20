import * as T from 'three';
export function alignParkedVehicle(car:T.Group,targetLength:number):T.Group{
 if(!Number.isFinite(targetLength)||targetLength<=0)throw new Error('Invalid target length');
 const holder=new T.Group(),pivot=new T.Group();holder.add(pivot);pivot.add(car);
 const bounds=()=>{holder.updateMatrixWorld(true);return new T.Box3().setFromObject(pivot,true);};
 let box=bounds();const size=box.getSize(new T.Vector3());
 if(box.isEmpty()||![size.x,size.y,size.z].every(Number.isFinite)||size.y<=0)throw new Error('Invalid vehicle bounds');
 if(size.x>size.z)pivot.rotation.y=Math.PI/2;
 box=bounds();const length=box.getSize(new T.Vector3()).z;
 if(length<=0||!Number.isFinite(length))throw new Error('Invalid vehicle length');
 pivot.scale.setScalar(targetLength/length);box=bounds();
 const center=box.getCenter(new T.Vector3());pivot.position.set(-center.x,-box.min.y,-center.z);
 holder.updateMatrixWorld(true);return holder;
}
