import * as T from 'three';
export class ContactShadows{
 readonly mesh:T.InstancedMesh;
 private readonly transform=new T.Object3D();
 constructor(capacity:number){
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
 const c=canvas.getContext('2d')!;const g=c.createRadialGradient(64,64,10,64,64,64);
 g.addColorStop(0,'rgba(0,0,0,.8)');g.addColorStop(.45,'rgba(0,0,0,.65)');g.addColorStop(.8,'rgba(0,0,0,.22)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(canvas);
 const geometry=new T.PlaneGeometry(1,1);geometry.rotateX(-Math.PI/2);
 this.mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false}),capacity);
 this.mesh.frustumCulled=false;this.mesh.count=0;this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 }
 set(i:number,x:number,z:number,yaw:number,width:number,length:number){
 if(i<0||i>=this.mesh.instanceMatrix.count)return;
 const o=this.transform;o.position.set(x,.012,z);o.rotation.y=yaw;o.scale.set(width*1.25,1,length*1.12);o.updateMatrix();this.mesh.setMatrixAt(i,o.matrix);this.mesh.count=Math.max(this.mesh.count,i+1);this.mesh.instanceMatrix.needsUpdate=true;
 }
}
