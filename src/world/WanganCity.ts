import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {validCityShapes,type CityShape} from './CityEnvelope';
import {CHUNK,point,tunnel} from './ExpresswayProfile';
type Part={geometry:T.BufferGeometry;material:T.Material;matrix:T.Matrix4};
type Building={parts:Part[];width:number;depth:number;height:number};
import {CitySigns,signLayout,signDimensions} from './CitySigns';
function makeCityProxies(templates:CityShape[]):Building[]{
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('City facade canvas unavailable');
 ctx.fillStyle='#101218';ctx.fillRect(0,0,512,512);
 const roughCanvas=document.createElement('canvas');roughCanvas.width=512;roughCanvas.height=512;const rough=roughCanvas.getContext('2d');if(!rough)throw Error('City roughness canvas unavailable');rough.fillStyle='#e6e6e6';rough.fillRect(0,0,512,512);
 const rows=templates.length, tile=480/rows;
 templates.forEach((t,i)=>{
  const y=16+i*tile, floors=Math.max(2,Math.min(16,Math.round(t.height/3.2)));
  for(let face=0;face<4;face++){
   const x=face*128, cols=Math.max(2,Math.min(12,Math.round((face%2?t.width:t.depth)/3)));
   for(let r=0;r<floors;r++)for(let c=0;c<cols;c++){
    const hash=(Math.imul(i+1,73856093)^Math.imul(face+1,19349663)^Math.imul(r*cols+c+1,83492791))>>>0;
    ctx.fillStyle=hash%5===0?'#242830':hash%3===0?'#555c66':'#737c88';
    rough.fillStyle=hash%5===0?'#777777':'#353535';rough.fillRect(x+4+(c+.18)*120/cols,y+2+(r+.18)*(tile-4)/floors,120/cols*.62,(tile-4)/floors*.58);
    ctx.fillRect(x+4+(c+.18)*120/cols,y+2+(r+.18)*(tile-4)/floors,120/cols*.62,(tile-4)/floors*.58);
   }
  }
 });
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const roughnessMap=new T.CanvasTexture(roughCanvas);roughnessMap.anisotropy=4;
 const material=new T.MeshStandardMaterial({map,roughnessMap,color:0x888888,roughness:1,metalness:0,envMapIntensity:0,emissive:0x000000});
 return templates.map((t,i)=>{
  const boxes=t.boxes;const pieces=boxes.map(b=>{const g=new T.BoxGeometry(b.width,b.height,b.depth);g.translate(b.x,b.y,b.z);return g;});
  for(const geometry of pieces){
  const uv=geometry.getAttribute('uv');
  for(let v=0;v<uv.count;v++){
   const face=Math.floor(v/4),u=uv.getX(v),w=uv.getY(v);
   const panel=face<2?face:face-2;
   if(face===2||face===3)uv.setXY(v,(2+u*8)/512,(2+w*8)/512);
   else {const py=geometry.getAttribute('position').getY(v);uv.setXY(v,(panel*128+2+u*124)/512,1-(16+i*tile+1+(1-Math.max(0,Math.min(1,py/t.height)))*(tile-2))/512);}
  }
  uv.needsUpdate=true;geometry.clearGroups();}
  const geometry=mergeGeometries(pieces)!;pieces.forEach(g=>g.dispose());
  return {...t,parts:[{geometry,material,matrix:new T.Matrix4()}]};
 });
}

export class WanganCity{
 private signs=new CitySigns();
 constructor(private compactLights=false){if(compactLights){this.beaconGeometry.dispose();this.haloGeometry.dispose();this.beaconGeometry=new T.SphereGeometry(.48,6,4);this.haloGeometry=new T.SphereGeometry(.85,6,4);}} readonly root=new T.Group();private templates:Building[]=[];private chunks=new Map<number,T.Group>();private center=NaN;private beaconGeometry=new T.SphereGeometry(.48,8,6);private beaconMaterial=new T.MeshBasicMaterial({color:0xff3030,toneMapped:false,fog:false});private haloGeometry=new T.SphereGeometry(.85,8,6);private haloMaterial=new T.MeshBasicMaterial({color:0xff2020,transparent:true,opacity:.12,toneMapped:false,fog:false,depthWrite:false,blending:T.AdditiveBlending});
 prepareShapes(shapes:unknown){if(!validCityShapes(shapes))return false;this.templates=makeCityProxies(shapes);return true;}
 get stats(){let batches=0,instances=0,triangles=0;for(const g of this.chunks.values())for(const o of g.children)if(o instanceof T.InstancedMesh){batches++;instances+=o.count;triangles+=o.count*(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;}return {assetSource:'manifest',compactLights:this.compactLights,mode:'proxy',templates:this.templates.length,parts:this.templates.reduce((n,t)=>n+t.parts.length,0),chunks:this.chunks.size,batches,instances,triangles};}
 update(s:number){if(!this.templates.length)return;const c=Math.floor(s/CHUNK);if(c===this.center)return;this.center=c;
  for(const [id,g] of this.chunks)if(id<c-3||id>c+5){this.root.remove(g);g.traverse(o=>{if(o instanceof T.InstancedMesh){if(o.userData.citySignBatch)o.geometry.dispose();o.dispose();}});this.chunks.delete(id);}
  for(let id=c-3;id<=c+5;id++){if(this.chunks.has(id)||tunnel(id*CHUNK+1))continue;const g=new T.Group();const batches=new Map<Part,T.Matrix4[]>();const d=new T.Object3D();const lights:T.Matrix4[]=[];const neon:{matrix:T.Matrix4;tile:number}[]=[];
   for(const side of [-1,1])for(let row=0;row<2;row++)for(let i=0;i<3;i++){const hash=(Math.imul(id+101,73856093)^Math.imul(i+row*3+1,19349663)^Math.imul(side,83492791))>>>0;const t=this.templates[hash%this.templates.length];const scale=Math.min(.65,42/Math.max(t.width,t.depth))*(.8+(hash%17)/40);const at=id*CHUNK+26+i*53+(row?12:0);const p=point(at,side*(45+row*65));d.position.set(p.x,p.y-5,p.z);d.rotation.set(0,(hash%4)*Math.PI/2,0);d.scale.setScalar(scale);d.updateMatrix();const buildingHeight=t.height*scale;const roll=(Math.imul(hash^(hash>>>16),0x45d9f3b)>>>0)/4294967296;if(buildingHeight<=24&&roll<.30){const layout=signLayout(hash,true);const {width,height:signHeight}=signDimensions(layout,1.35*Math.min(12,Math.min(t.width,t.depth)*scale*.85),true);if(width>=2){const road=point(at);const localRoad=new T.Vector3(road.x,p.y-5,road.z).applyMatrix4(d.matrix.clone().invert());const alongX=Math.abs(localRoad.x)>Math.abs(localRoad.z);const roof=new T.Vector3(alongX?Math.sign(localRoad.x)*t.width*.44:0,t.height,alongX?0:Math.sign(localRoad.z)*t.depth*.44).applyMatrix4(d.matrix);const sign=new T.Object3D();sign.position.set(roof.x,roof.y+signHeight*.5+.35,roof.z);sign.rotation.y=d.rotation.y+(alongX?Math.sign(localRoad.x)*Math.PI/2:localRoad.z<0?Math.PI:0);sign.scale.set(width,signHeight,1);sign.updateMatrix();neon.push({matrix:sign.matrix.clone(),tile:layout.tile});}}for(const x of [-.30,.30]){const pos=new T.Vector3(t.width*x,t.height+1.5/scale,0).applyMatrix4(d.matrix);lights.push(new T.Matrix4().makeTranslation(pos.x,pos.y,pos.z));}for(const part of t.parts){const list=batches.get(part)??[];list.push(d.matrix.clone().multiply(part.matrix));batches.set(part,list);}}
   for(const [part,matrices] of batches){const mesh=new T.InstancedMesh(part.geometry,part.material,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();g.add(mesh);}for(const [geometry,material] of [[this.beaconGeometry,this.beaconMaterial],[this.haloGeometry,this.haloMaterial]] as const){const mesh=new T.InstancedMesh(geometry,material,lights.length);lights.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();g.add(mesh);}const signMesh=this.signs.batch(neon);if(signMesh)g.add(signMesh);this.chunks.set(id,g);this.root.add(g);
  }
 }
}
