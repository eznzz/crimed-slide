import {junctionDeck} from './JunctionDeck';
import {junctionStripData} from './JunctionStripData';
import {barrierPlacements as junctionBarrierPlacements} from './BarrierPlacement';
import {junctionChunk} from './JunctionLayout';
import {junctionMeshData} from './JunctionMeshData';
import type {StripData} from './ExpresswayStripData';
import {MAIN_SECTION,MARK_WIDTH} from './RoadCrossSection';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CHUNK,HALF_WIDTH,point,tunnel} from './ExpresswayProfile';
import {stripData} from './ExpresswayStripData';
import {ExpresswayDetail,roadDetailTextures} from './ExpresswayDetail';
import {asphaltMicrostructure} from './AsphaltPBR';
import {ConcreteBarrierAsset} from './ConcreteBarrierAsset';
import {barrierPlacements} from './BarrierPlacement';
export class ExpresswayRoad{
 private barrierAsset?:ConcreteBarrierAsset;
 private barrierLoading=false;
 private barrierFailed=false;
 private loadBarriers(){
 if(this.barrierLoading||this.barrierAsset||this.barrierFailed)return;
 this.barrierLoading=true;
 void ConcreteBarrierAsset.load().then(asset=>{
 this.barrierLoading=false;
 if(this.disposed){asset.dispose();return;}
 this.barrierAsset=asset;
 }).catch(()=>{this.barrierLoading=false;this.barrierFailed=true;});
 }
 private addModelBarriers(g:T.Group,a:number,b:number,w:number){
 const asset=this.barrierAsset;if(!asset)return false;
 const placements=[-1,1].flatMap(side=>barrierPlacements(a,b,()=>side*(w+asset.width/2),point,asset.length));
 g.add(asset.instances(placements));return true;
 }
 private detail=new ExpresswayDetail();
 readonly root=new T.Group();private chunks=new Map<number,T.Group>();private center=NaN;private disposed=false;private building?:{id:number;job:Generator<T.Group,T.Group,unknown>;group?:T.Group};
 dispose(){if(this.disposed)return;this.disposed=true;this.cancelBuild();for(const g of this.chunks.values()){this.root.remove(g);g.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();else if(o instanceof T.Mesh&&o.geometry!==this.box)o.geometry.dispose();});}this.chunks.clear();this.barrierAsset?.dispose();this.detail.dispose();this.box.dispose();const materials=[this.asphalt,this.bakedAsphalt,this.concrete,this.tunnelWall,this.tunnelRoof,this.roof,this.paint,this.lamp,this.steel,this.windows,this.signMaterial];const textures=new Set<T.Texture>();for(const m of materials){if(!m)continue;for(const value of Object.values(m))if(value instanceof T.Texture)textures.add(value);m.dispose();}for(const t of textures)t.dispose();}

 private bakedAsphalt?:T.MeshStandardMaterial;
 private asphalt=new T.MeshStandardMaterial({color:0xb8b8b8,roughness:.88,side:T.DoubleSide});
 private concrete=new T.MeshStandardMaterial({color:0x777a80,roughness:.9,side:T.DoubleSide});
 private tunnelWall=new T.MeshStandardMaterial({color:0xffffff,roughness:.94,side:T.DoubleSide,emissive:0x77705e,emissiveIntensity:.12});
 private tunnelRoof=new T.MeshStandardMaterial({color:0x92979a,roughness:.95,side:T.DoubleSide,emissive:0x77705e,emissiveIntensity:.08});
 private roof=new T.MeshStandardMaterial({color:0x41464c,roughness:.9,side:T.DoubleSide});
 private paint=new T.MeshBasicMaterial({color:0xc9c9b8,side:T.DoubleSide});
 private lamp=new T.MeshBasicMaterial({color:0xffe6bb});
 private steel=new T.MeshStandardMaterial({color:0x555e68,metalness:.5,roughness:.6});
 private box=new T.BoxGeometry(1,1,1);private windows=new T.MeshBasicMaterial({color:0xe5bc77});private signMaterial:T.MeshBasicMaterial;
 constructor(private baked=true,private detailed=true,private pavementFx=false,cinematic=false,private stableShell=true,pbrAsphalt=true,continuousLighting=true,private modelBarriers=false){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#146247';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.strokeRect(5,5,502,118);ctx.fillStyle='#fff';ctx.font='bold 34px sans-serif';ctx.fillText('湾岸線  WANGAN',24,48);ctx.font='24px sans-serif';ctx.fillText('B  Bayshore Route   ↑',24,96);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;this.signMaterial=new T.MeshBasicMaterial({map});const tex=new T.TextureLoader().load(import.meta.env.BASE_URL+'textures/asphalt_pit_lane_diff_1k.jpg');tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;this.asphalt.map=tex;if(cinematic){this.asphalt.roughness=.38;this.asphalt.metalness=.08;}if(pbrAsphalt){const maps=asphaltMicrostructure();this.asphalt.normalMap=maps.normalMap;this.asphalt.roughnessMap=maps.roughnessMap;this.asphalt.normalScale.set(.65,.65);this.asphalt.roughness=cinematic?.85:1;this.asphalt.metalness=0;tex.anisotropy=4;}else if(this.detailed&&this.pavementFx){this.asphalt.bumpMap=roadDetailTextures();this.asphalt.bumpScale=.035;}this.concrete.map=this.tunnelTexture(false);if(continuousLighting){this.asphalt.emissive.set(0xffdfad);this.asphalt.emissiveMap=this.openLightTexture();this.asphalt.emissiveIntensity=.20;}this.asphalt.needsUpdate=true;this.tunnelWall.map=this.tunnelTexture(false);this.tunnelRoof.map=this.tunnelTexture(true);if(this.baked){const glow=this.tunnelLightTexture();this.bakedAsphalt=this.asphalt.clone();this.bakedAsphalt.emissive.set(0xffdfad);this.bakedAsphalt.emissiveMap=glow;this.bakedAsphalt.emissiveIntensity=.22;for(const m of [this.tunnelWall,this.tunnelRoof]){m.emissive.set(0xffdfad);m.emissiveMap=glow;m.emissiveIntensity=m===this.tunnelWall?.32:.24;}}}
 private openLightTexture(){const n=128,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const o=((x+.5)/n-.5)*11.6,s=((y+.5)/n-.5)*40;const v=Math.exp(-s*s/125)*(Math.exp(-((o-4.8)**2)/18)+Math.exp(-((o+4.8)**2)/18));const i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=Math.round(255*Math.min(1,.08+.92*v));data[i+3]=255;}const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2/11.6,1/20);t.offset.set(.5,0);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
 private tunnelLightTexture(){const canvas=document.createElement('canvas');canvas.width=32;canvas.height=256;const ctx=canvas.getContext('2d')!;const data=ctx.createImageData(32,256);for(let y=0;y<256;y++){const d=Math.abs(y/256-.5)*2;const light=Math.round(255*(.12+.88*Math.exp(-5*d*d)));for(let x=0;x<32;x++){const i=(y*32+x)*4;data.data[i]=data.data[i+1]=data.data[i+2]=light;data.data[i+3]=255;}}ctx.putImageData(data,0,0);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,1/8);return t;}
 private tunnelTexture(ceiling:boolean){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d')!;const data=ctx.createImageData(256,256);let seed=12345;for(let y=0;y<256;y++)for(let x=0;x<256;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=(seed>>>24)/255;const base=(ceiling?143:178)+noise*24-12;const i=(y*256+x)*4;data.data[i]=base;data.data[i+1]=base+2;data.data[i+2]=base+3;data.data[i+3]=255;}ctx.putImageData(data,0,0);ctx.fillStyle='#777b7b';ctx.fillRect(0,0,256,2);ctx.fillRect(0,0,2,256);if(!ceiling){ctx.fillStyle='#a1a5a4';ctx.fillRect(0,127,256,2);ctx.fillStyle='#777c7b';ctx.fillRect(0,253,256,3);}const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;}
 private strip(start:number,end:number,a:number,b:number,ya:number,yb:number,mat:T.Material){const data=stripData(start,end,a,b,ya,yb);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(data.position,3));g.setAttribute('uv',new T.BufferAttribute(data.uv,2));g.setIndex(new T.BufferAttribute(data.index,1));g.setAttribute('normal',new T.BufferAttribute(data.normal,3));return new T.Mesh(g,mat);}

 private *make(id:number){const g=new T.Group(),a=id*CHUNK,b=a+CHUNK,inside=tunnel(a+1),w=HALF_WIDTH;const spec=new URLSearchParams(location.search).get('junctions')==='1'?junctionChunk(id):undefined;
 if(spec){
  const data=junctionMeshData(spec,a,b,point);
  const add=(data:StripData,mat:T.Material)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(data.position,3));geo.setAttribute('uv',new T.BufferAttribute(data.uv,2));geo.setAttribute('normal',new T.BufferAttribute(data.normal,3));geo.setIndex(new T.BufferAttribute(data.index,1));g.add(new T.Mesh(geo,mat));};
  for(const strip of data.pavement)add(strip,this.asphalt);
  for(const strip of data.markings)add(strip,this.paint);
  const edges=(s:number)=>{const d=junctionDeck(spec,s);return [Math.min(d.main[0],d.exit[0]),Math.max(d.main[1],d.exit[1])] as const;};
  const paintPoint=(s:number,o:number)=>{const p=point(s,o);return {...p,y:p.y+.02};};
  const box=new T.Object3D();
  for(const side of [0,1] as const){
   const edge=(s:number)=>edges(s)[side];
   add(junctionStripData(a,b,s=>{const o=edge(s)+(side===0?.925:-.925);return [o-MARK_WIDTH/2,o+MARK_WIDTH/2];},paintPoint),this.paint);
   const placements=junctionBarrierPlacements(a,b,s=>edge(s)+(side===0?-.175:.175),point,2.8);
   const wall=new T.InstancedMesh(this.box,this.concrete,placements.length);
   placements.forEach((p,i)=>{box.position.set(p.x,p.y+.525,p.z);box.rotation.set(p.pitch,p.yaw,0,'YXZ');box.scale.set(.35,1.05,p.length+.03);box.updateMatrix();wall.setMatrixAt(i,box.matrix);});g.add(wall);
  }
  for(const side of [0,1] as const){
   const pieces:ReturnType<typeof junctionBarrierPlacements>=[];
   for(let s=a;s<b;s+=2){const end=Math.min(b,s+2);const d=junctionDeck(spec,s),e=junctionDeck(spec,end);if(d.gore[1]-d.gore[0]<1.2||e.gore[1]-e.gore[0]<1.2)continue;
    pieces.push(...junctionBarrierPlacements(s,end,t=>junctionDeck(spec,t).gore[side]+(side===0?.175:-.175),point,2.8));}
   if(pieces.length){const wall=new T.InstancedMesh(this.box,this.concrete,pieces.length);pieces.forEach((p,i)=>{box.position.set(p.x,p.y+.525,p.z);box.rotation.set(p.pitch,p.yaw,0,'YXZ');box.scale.set(.35,1.05,p.length+.03);box.updateMatrix();wall.setMatrixAt(i,box.matrix);});g.add(wall);}
  }
  const lamps=new T.InstancedMesh(this.box,this.lamp,8),posts=new T.InstancedMesh(this.box,this.steel,8);
  for(let i=0;i<8;i++){const s=a+(Math.floor(i/2)+.5)*40,side=(i%2) as 0|1,p=point(s,edges(s)[side]+(side===0?-.45:.45));box.rotation.set(0,0,0);box.position.set(p.x,p.y+8,p.z);box.scale.set(.4,.14,1.5);box.updateMatrix();lamps.setMatrixAt(i,box.matrix);box.position.y=p.y+4;box.scale.set(.13,8,.13);box.updateMatrix();posts.setMatrixAt(i,box.matrix);}g.add(lamps,posts);
  yield g;return g;
 }
 const modeled=!inside&&this.modelBarriers&&this.addModelBarriers(g,a,b,w);g.add(this.strip(a,b,-w,w,0,0,inside&&this.bakedAsphalt?this.bakedAsphalt:this.asphalt));for(const side of [-1,1]){const o=side*w;if(!modeled)g.add(this.strip(a,b,inside?o+side*.7:o,inside?o+side*.7:o,inside?.48:0,inside?5.8:1.05,inside?this.tunnelWall:this.concrete),this.strip(a,b,inside?o+side*.7:o,inside?o+side*1.05:o+side*.35,inside?5.8:1.05,inside?5.8:1.05,this.concrete));g.add(this.strip(a,b,side*MAIN_SECTION.edge-MARK_WIDTH/2,side*MAIN_SECTION.edge+MARK_WIDTH/2,.02,.02,this.paint));}if(inside)g.add(this.strip(a,b,-w-.7,w+.7,5.8,5.8,this.tunnelRoof));for(let s=a;s<b;s+=16)for(const o of MAIN_SECTION.dividers)g.add(this.strip(s,s+7,o-MARK_WIDTH/2,o+MARK_WIDTH/2,.02,.02,this.paint));
 yield g;
 const count=inside?20:8,lamps=new T.InstancedMesh(this.box,this.lamp,count),posts=new T.InstancedMesh(this.box,this.steel,count),d=new T.Object3D();for(let i=0;i<count;i++){const s=a+(Math.floor(i/2)+.5)*CHUNK/(count/2),side=i%2?1:-1,p=point(s,side*(inside?4.7:6.25));d.position.set(p.x,p.y+(inside?5.5:8),p.z);d.scale.set(.4,.14,1.5);d.updateMatrix();lamps.setMatrixAt(i,d.matrix);d.position.y=p.y+(inside?5.65:4);d.scale.set(.13,inside?.25:8,.13);d.updateMatrix();posts.setMatrixAt(i,d.matrix);}g.add(lamps,posts);
 yield g;
 if(!inside){if(id%3===0){const p=point(a+80),sign=new T.Mesh(new T.PlaneGeometry(6.4,1.6),this.signMaterial);sign.position.set(p.x,p.y+6.6,p.z);g.add(sign);for(const side of [-1,1]){const q=point(a+80,side*6.3),post=new T.Mesh(this.box,this.steel);post.position.set(q.x,q.y+3.6,q.z);post.scale.set(.22,7.2,.22);g.add(post);}const beam=new T.Mesh(this.box,this.steel);beam.position.set(p.x,p.y+7.5,p.z);beam.scale.set(13,.25,.25);g.add(beam);}}
 yield g;
 if(inside){
 // Closed exterior shell.
 const shell=(o:number,y:number,width:number,h:number,start:number,end:number)=>{const count=Math.ceil((end-start)/4),mesh=new T.InstancedMesh(this.box,this.concrete,count);for(let i=0;i<count;i++){const len=(end-start)/count,s=start+(i+.5)*len,p=point(s,o),q=point(s+1,o);d.position.set(p.x,p.y+y,p.z);d.rotation.set(0,Math.atan2(q.x-p.x,q.z-p.z),0);d.scale.set(width,h,len+.15);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);}g.add(mesh);};
 if(this.stableShell){for(const side of [-1,1]){const inner=side*(w+.7),outer=side*(w+2);g.add(this.strip(a,b,outer,outer,0,6.7,this.concrete),this.strip(a,b,inner,outer,0,0,this.concrete));}g.add(this.strip(a,b,-w-2,w+2,6.7,6.7,this.concrete));}else{for(const side of [-1,1])shell(side*(w+1.35),2.9,1.3,5.8,a,b);shell(0,6.25,2*w+4,.9,a,b);}
 for(const s of [a,b])if(!tunnel(s===a?s-1:s+1)){for(const side of [-1,1])shell(side*(w+1.95),3.1,1.7,6.2,s-1,s+1);shell(0,6.35,2*w+4.8,1.1,s-1,s+1);}
 }
 if(inside){for(const side of [-1,1]){const o=side*w,edge=side*(w+.7),base=side*(w+.12);g.add(this.strip(a,b,o,base,0,.12,this.concrete),this.strip(a,b,base,base,.12,.48,this.concrete),this.strip(a,b,base,edge,.48,.48,this.concrete),this.strip(a,b,side*(w+.18),side*(w+.18),.48,.57,this.steel));}}
 yield g;
 if(this.detailed)this.detail.add(g,id,inside,this.pavementFx);
 yield g;
 const batches=new Map<T.Material,T.Mesh[]>();for(const obj of g.children){if(!(obj instanceof T.Mesh)||obj instanceof T.InstancedMesh||obj.geometry===this.box||Array.isArray(obj.material)||obj.material===this.signMaterial)continue;const list=batches.get(obj.material)??[];list.push(obj);batches.set(obj.material,list);}for(const [mat,list] of batches){if(list.length<2)continue;const merged=mergeGeometries(list.map(m=>m.geometry));if(!merged)continue;for(const m of list){g.remove(m);m.geometry.dispose();}merged.computeBoundingSphere();g.add(new T.Mesh(merged,mat));yield g;}
 return g;}
 private cancelBuild(){const g=this.building?.group;if(g)g.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();else if(o instanceof T.Mesh&&o.geometry!==this.box)o.geometry.dispose();});this.building=undefined;}
 update(s:number){if(this.disposed||!Number.isFinite(s)||Math.abs(s)>1e8)return;if(this.modelBarriers)this.loadBarriers();const c=Math.floor(s/CHUNK),initial=!Number.isFinite(this.center),jump=Math.abs(c-this.center)>1;this.center=c;
 const wanted=[c,c+1,c-1,c+2,c-2,c+3,c-3,c+4,c+5];
 if(this.building&&(this.building.id<c-3||this.building.id>c+5||((initial||jump)&&this.building.id!==c)))this.cancelBuild();
 const deadline=performance.now()+2;let completed=0;
 while(completed<(initial||jump?3:1)){
 if(!this.building){const i=wanted.find(i=>!this.chunks.has(i));if(i===undefined)break;this.building={id:i,job:this.make(i)};}
 const build=this.building;const urgent=initial||jump||build.id===c;
 do{const result=build.job.next();build.group=result.value;if(result.done){this.chunks.set(build.id,result.value);this.root.add(result.value);this.building=undefined;completed++;break;}}while(urgent||performance.now()<deadline);
 if(this.building||(!initial&&!jump&&performance.now()>=deadline))break;
 }
 for(const [i,g] of this.chunks)if(i<c-3||i>c+5){this.root.remove(g);g.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();else if(o instanceof T.Mesh&&o.geometry!==this.box)o.geometry.dispose();});this.chunks.delete(i);}
 }
}
