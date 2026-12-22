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
 this.mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false,side:T.DoubleSide}),capacity);
 this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.mesh.count=0;this.transform.scale.set(0,0,0);this.transform.updateMatrix();for(let i=0;i<capacity;i++)this.mesh.setMatrixAt(i,this.transform.matrix);this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 }
 clearFrom(i:number){this.mesh.count=Math.min(this.mesh.count,i);}
 set(i:number,x:number,z:number,yaw:number,width:number,length:number,heightAt?:(x:number,z:number)=>number){
 if(i<0||i>=this.mesh.instanceMatrix.count)return;
 const o=this.transform;o.position.set(x,(heightAt?.(x,z)??0)+.10,z);o.rotation.set(0,yaw,0,'YXZ');if(heightAt){const c=Math.cos(yaw),n=Math.sin(yaw);o.rotation.x=Math.atan2(heightAt(x-n,z-c)-heightAt(x+n,z+c),2);o.rotation.z=Math.atan2(heightAt(x+c,z-n)-heightAt(x-c,z+n),2);}o.scale.set(width*1.65,1,length*1.25);o.updateMatrix();this.mesh.setMatrixAt(i,o.matrix);this.mesh.count=Math.max(this.mesh.count,i+1);this.mesh.instanceMatrix.needsUpdate=true;
 }
}
