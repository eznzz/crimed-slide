import * as T from 'three';
import {CHUNK,point,tunnel} from './ExpresswayProfile';
type Part={geometry:T.BufferGeometry;material:T.Material;matrix:T.Matrix4};
type Building={parts:Part[];width:number;depth:number;height:number};
const neonPhrases=[['道中お気をつけて','#ff76b5'],['幸せでいてね','#80eaff'],['自分と心を大切に','#ffce83']] as const;
function neonMaterial(phrase:string,color:string){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192;
 const ctx=canvas.getContext('2d')!;ctx.font='600 100px "Noto Sans JP", "Yu Gothic", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.shadowColor=color;ctx.shadowBlur=22;ctx.fillStyle=color;ctx.fillText(phrase,512,96,950);ctx.shadowBlur=8;ctx.fillText(phrase,512,96,950);ctx.shadowBlur=0;ctx.fillStyle='#fff4ef';ctx.fillText(phrase,512,96,950);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
}
export class WanganCity{
 private neonGeometry=new T.PlaneGeometry(1,1);private neonMaterials=neonPhrases.map(([phrase,color])=>neonMaterial(phrase,color));
 constructor(private v14=false,private independent=false){} readonly root=new T.Group();private templates:Building[]=[];private chunks=new Map<number,T.Group>();private center=NaN;private beaconGeometry=new T.SphereGeometry(.48,8,6);private beaconMaterial=new T.MeshBasicMaterial({color:0xff3030,toneMapped:false,fog:false});private haloGeometry=new T.SphereGeometry(.85,8,6);private haloMaterial=new T.MeshBasicMaterial({color:0xff2020,transparent:true,opacity:.12,toneMapped:false,fog:false,depthWrite:false,blending:T.AdditiveBlending});
 prepare(scene:T.Object3D){
  scene.updateMatrixWorld(true);const groups:T.Object3D[]=[];
  scene.traverse(o=>{if(/Low.poly.Building.[1-7].*by.JJ|Low.poly.city.block1/i.test(o.name))groups.push(o);});
  const materials=new Map<T.Material,T.Material>();
  for(const group of groups){const bounds=new T.Box3().setFromObject(group);if(bounds.isEmpty())continue;const center=bounds.getCenter(new T.Vector3());center.y=bounds.min.y;const offset=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z);const parts:Part[]=[];
   group.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;const original:T.Material=o.material;let material=materials.get(original);if(!material){const cloned:T.Material=original.clone();material=cloned;const window=/window|glazing|fenster|glass/i.test(original.name);if(material instanceof T.MeshStandardMaterial){material.emissive.set(0x000000);material.color.multiplyScalar(.19);material.emissiveIntensity=0;material.envMapIntensity=0;if(this.v14){material.envMapIntensity=0;material.map&&(material.map.anisotropy=4);}material.metalness=0;material.roughness=.9;}if(window&&material instanceof T.MeshStandardMaterial){material.emissive.set(0xffdfad);material.emissiveIntensity=.85;material.emissiveMap=material.map;material.color.set(0x888888);}if(this.independent&&!window&&material instanceof T.MeshStandardMaterial){material=new T.MeshBasicMaterial({map:material.map,color:0x303030,side:material.side,transparent:material.transparent,opacity:material.opacity,alphaTest:material.alphaTest});cloned.dispose();}materials.set(original,material);}if(!material)return;parts.push({geometry:o.geometry,material,matrix:offset.clone().multiply(o.matrixWorld)});});
   if(parts.length)this.templates.push({parts,width:bounds.max.x-bounds.min.x,depth:bounds.max.z-bounds.min.z,height:bounds.max.y-bounds.min.y});
  }
  return this.templates.length>0;
 }
 update(s:number){if(!this.templates.length)return;const c=Math.floor(s/CHUNK);if(c===this.center)return;this.center=c;
  for(const [id,g] of this.chunks)if(id<c-3||id>c+5){this.root.remove(g);g.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();});this.chunks.delete(id);}
  for(let id=c-3;id<=c+5;id++){if(this.chunks.has(id)||tunnel(id*CHUNK+1))continue;const g=new T.Group();const batches=new Map<Part,T.Matrix4[]>();const d=new T.Object3D();const lights:T.Matrix4[]=[];const neon:T.Matrix4[][]=[[],[],[]];
   for(const side of [-1,1])for(let row=0;row<2;row++)for(let i=0;i<3;i++){const hash=(Math.imul(id+101,73856093)^Math.imul(i+row*3+1,19349663)^Math.imul(side,83492791))>>>0;const t=this.templates[hash%this.templates.length];const scale=Math.min(.65,42/Math.max(t.width,t.depth))*(.8+(hash%17)/40);const at=id*CHUNK+26+i*53+(row?12:0);const p=point(at,side*(45+row*65));d.position.set(p.x,p.y-5,p.z);d.rotation.set(0,(hash%4)*Math.PI/2,0);d.scale.setScalar(scale);d.updateMatrix();const buildingHeight=t.height*scale;const roll=(Math.imul(hash^(hash>>>16),0x45d9f3b)>>>0)/4294967296;if(buildingHeight<=24&&roll<.30){const width=Math.min(12,Math.min(t.width,t.depth)*scale*.85);if(width>=2){const roof=new T.Vector3(0,t.height,0).applyMatrix4(d.matrix);const sign=new T.Object3D();sign.position.set(roof.x,roof.y+width*192/1024*.5+.35,roof.z);const road=point(at);sign.rotation.y=Math.atan2(road.x-roof.x,road.z-roof.z);sign.scale.set(width,width*192/1024,1);sign.updateMatrix();neon[(hash>>>8)%3].push(sign.matrix.clone());}}for(const x of [-.30,.30]){const pos=new T.Vector3(t.width*x,t.height+1.5/scale,0).applyMatrix4(d.matrix);lights.push(new T.Matrix4().makeTranslation(pos.x,pos.y,pos.z));}for(const part of t.parts){const list=batches.get(part)??[];list.push(d.matrix.clone().multiply(part.matrix));batches.set(part,list);}}
   for(const [part,matrices] of batches){const mesh=new T.InstancedMesh(part.geometry,part.material,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();g.add(mesh);}for(const [geometry,material] of [[this.beaconGeometry,this.beaconMaterial],[this.haloGeometry,this.haloMaterial]] as const){const mesh=new T.InstancedMesh(geometry,material,lights.length);lights.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();g.add(mesh);}neon.forEach((matrices,i)=>{if(!matrices.length)return;const mesh=new T.InstancedMesh(this.neonGeometry,this.neonMaterials[i],matrices.length);matrices.forEach((m,j)=>mesh.setMatrixAt(j,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();g.add(mesh);});this.chunks.set(id,g);this.root.add(g);
  }
 }
}
