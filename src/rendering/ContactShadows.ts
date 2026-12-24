import * as T from 'three';
export class ContactShadows{
 readonly mesh:T.InstancedMesh;
 private readonly transform=new T.Object3D();
 private readonly color=new T.Color();
 constructor(capacity:number,private debug=false){
 const n=128,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const u=Math.abs((x+.5)/n*2-1),v=Math.abs((y+.5)/n*2-1);
 const d=Math.hypot(Math.max(0,u-.70),Math.max(0,v-.78));
 const i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=debug?255:Math.round(230*(1-T.MathUtils.smoothstep(d,.04,.22)));
 }
 const map=new T.DataTexture(data,n,n,T.RGBAFormat);map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true;
 const geometry=new T.PlaneGeometry(1,1);geometry.rotateX(-Math.PI/2);
 this.mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false,side:T.DoubleSide}),capacity);
 const material=this.mesh.material as T.MeshBasicMaterial;if(!debug){material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a *= diffuseColor.r; diffuseColor.rgb = vec3(0.0);');};material.customProgramCacheKey=()=> 'contact-shadow-alpha-v1';}
 this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.mesh.count=0;this.transform.scale.set(0,0,0);this.transform.updateMatrix();for(let i=0;i<capacity;i++)this.mesh.setMatrixAt(i,this.transform.matrix);this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 }
 clearFrom(i:number){this.mesh.count=Math.min(this.mesh.count,i);}
 set(i:number,x:number,z:number,yaw:number,width:number,length:number,heightAt?:(x:number,z:number)=>number,strength=1){
 if(i<0||i>=this.mesh.instanceMatrix.count)return;
 const o=this.transform;o.position.set(x,(heightAt?.(x,z)??0)+.10,z);o.rotation.set(0,yaw,0,'YXZ');
 if(heightAt){const c=Math.cos(yaw),n=Math.sin(yaw);o.rotation.x=Math.atan2(heightAt(x+n,z+c)-heightAt(x-n,z-c),2);o.rotation.z=Math.atan2(heightAt(x+c,z-n)-heightAt(x-c,z+n),2);}
 o.scale.set(width*2.2,1,length*1.45);o.updateMatrix();this.mesh.setMatrixAt(i,o.matrix);this.mesh.setColorAt(i,this.debug?this.color.set(0xff00ff):this.color.setRGB(strength,strength,strength));this.mesh.count=Math.max(this.mesh.count,i+1);this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;
 }
 cast(i:number,x:number,z:number,yaw:number,width:number,length:number,lights:(T.PointLight|T.SpotLight)[],heightAt?:(x:number,z:number)=>number){
 const y=heightAt?.(x,z)??0;
 const nearest=lights.filter(l=>l.intensity>0&&l.position.y-y>2&&Math.hypot(l.position.x-x,l.position.z-z)<l.distance).sort((a,b)=>a.position.distanceToSquared(new T.Vector3(x,y,z))-b.position.distanceToSquared(new T.Vector3(x,y,z))).slice(0,2);
 for(const l of nearest){const h=l.position.y-y,k=1.4/Math.max(1,h-1.4),dx=(x-l.position.x)*k,dz=(z-l.position.z)*k;const d=Math.hypot(dx,dz);const strength=T.MathUtils.clamp(l.intensity/350*(1-Math.hypot(x-l.position.x,z-l.position.z)/l.distance),0,.7);if(strength>.03)this.set(i++,x+dx*.5,z+dz*.5,Math.atan2(dx,dz),width*.65,(Math.max(width,length*.7)+d)/1.45,heightAt,strength);}
 return i;
 }
}
