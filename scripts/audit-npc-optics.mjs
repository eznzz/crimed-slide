import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {writeFile} from 'node:fs/promises';
import * as T from 'three';
import sharp from 'sharp';
const names=["traffic-mitsubishi_gto_twin_turbo","traffic-subaru_impreza_wrx_sti_hatchback_grf-b","traffic-toyota_aristo_v300_rs_limited","traffic_2005_toyota_townace_gl","traffic_2017_isuzu_npr"];
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const report=[];
for(const name of names){
 const doc=await io.read('public/vehicles/traffic/'+name+'.glb');
 const scene=doc.getRoot().getDefaultScene()??doc.getRoot().listScenes()[0];
 const sections=[],samples=[];const images=new Map();
 const visit=async node=>{
  const matrix=new T.Matrix4().fromArray(node.getWorldMatrix());
  for(const primitive of node.getMesh()?.listPrimitives()??[]){
   const material=primitive.getMaterial(),position=primitive.getAttribute('POSITION');
   if(!position||!material)continue;
   const emissive=material.getEmissiveFactor(),texture=material.getEmissiveTexture();
   const box=new T.Box3(),v=new T.Vector3(),a=[];
   for(let i=0;i<position.getCount();i++){position.getElement(i,a);box.expandByPoint(v.fromArray(a).applyMatrix4(matrix));}
   if(box.isEmpty())continue;
   const uv=primitive.getAttribute('TEXCOORD_'+(material.getEmissiveTextureInfo()?.getTexCoord()??0));
   if(texture&&uv&&emissive.some(x=>x>0)&&texture.getImage()){
    let image=images.get(texture);if(!image){image=await sharp(texture.getImage()).ensureAlpha().raw().toBuffer({resolveWithObject:true});images.set(texture,image);}
    const {data,info}=image,coords=[],xyz=[];
    const sample=(u,p)=>{const x=Math.min(info.width-1,Math.floor(((u[0]%1+1)%1)*info.width)),y=Math.min(info.height-1,Math.floor(((u[1]%1+1)%1)*info.height)),k=(y*info.width+x)*info.channels;const rgb=[0,1,2].map(c=>data[k+c]*emissive[c]);if(Math.max(...rgb)<100||data[k+3]<128)return;samples.push({material:material.getName(),position:p.clone().applyMatrix4(matrix).toArray(),rgb});};
    for(let i=0;i<Math.min(position.getCount(),uv.getCount());i++){uv.getElement(i,coords);position.getElement(i,xyz);sample(coords,v.fromArray(xyz));}
    if(primitive.getMode()===4){const indices=primitive.getIndices(),count=indices?.getCount()??position.getCount();const a=[],b=[],c=[],ua=[],ub=[],uc=[];for(let i=0;i+2<count;i+=3){const ia=indices?indices.getScalar(i):i,ib=indices?indices.getScalar(i+1):i+1,ic=indices?indices.getScalar(i+2):i+2;position.getElement(ia,a);position.getElement(ib,b);position.getElement(ic,c);uv.getElement(ia,ua);uv.getElement(ib,ub);uv.getElement(ic,uc);for(const [wa,wb,wc] of [[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]){sample([ua[0]*wa+ub[0]*wb+uc[0]*wc,ua[1]*wa+ub[1]*wb+uc[1]*wc],v.set(a[0]*wa+b[0]*wb+c[0]*wc,a[1]*wa+b[1]*wb+c[1]*wc,a[2]*wa+b[2]*wb+c[2]*wc));}}}
   }
   sections.push({node:node.getName(),material:material.getName(),activeEmissive:!!texture&&emissive.some(x=>x>0),emissive,vertices:position.getCount(),min:box.min.toArray(),max:box.max.toArray(),center:box.getCenter(new T.Vector3()).toArray()});
  }
  for(const child of node.listChildren())await visit(child);
 };
 for(const node of scene?.listChildren()??[])await visit(node);
 const bounds=new T.Box3();for(const section of sections){bounds.expandByPoint(new T.Vector3().fromArray(section.min));bounds.expandByPoint(new T.Vector3().fromArray(section.max));}
 const lengths=[4.56,4.42,4.8,4.44,5.9],ordinal=names.indexOf(name),size=bounds.getSize(new T.Vector3()),rotate=size.x>size.z;const pivot=new T.Matrix4().makeRotationY(rotate?Math.PI/2:0);const alignedBounds=bounds.clone().applyMatrix4(pivot);const scale=lengths[ordinal]/alignedBounds.getSize(new T.Vector3()).z;pivot.multiply(new T.Matrix4().makeScale(scale,scale,scale));alignedBounds.copy(bounds).applyMatrix4(pivot);const center=alignedBounds.getCenter(new T.Vector3());pivot.premultiply(new T.Matrix4().makeTranslation(-center.x,-alignedBounds.min.y,-center.z));
 if(ordinal>=2)pivot.premultiply(new T.Matrix4().makeRotationY(Math.PI));
 const groups={frontLeft:[],frontRight:[],rearLeft:[],rearRight:[]};for(const sample of samples){const p=new T.Vector3().fromArray(sample.position).applyMatrix4(pivot);if(Math.abs(p.z)<lengths[ordinal]*.30||p.y<.15||p.y>2.2||Math.abs(p.x)<.12)continue;const key=(p.z<0?'front':'rear')+(p.x<0?'Left':'Right');groups[key].push(p);}
 const candidates=Object.fromEntries(Object.entries(groups).map(([key,points])=>{if(!points.length)return [key,null];const b=new T.Box3().setFromPoints(points);const extent=b.getSize(new T.Vector3());const center=b.getCenter(new T.Vector3());const confidence=points.length>=6&&extent.x<=.85&&extent.y<=.65&&extent.z<=.85?'compact':'review';return [key,{count:points.length,center:center.toArray(),min:b.min.toArray(),max:b.max.toArray(),confidence}];}));
 const paired={front:false,rear:false};for(const end of ['front','rear']){const l=candidates[end+'Left'],r=candidates[end+'Right'];paired[end]=!!(l&&r&&l.confidence==='compact'&&r.confidence==='compact'&&Math.abs(l.center[0]+r.center[0])<.25&&Math.abs(l.center[1]-r.center[1])<.20&&Math.abs(l.center[2]-r.center[2])<.30);}
 report.push({name,sections,emissiveVertexSamples:samples,alignmentMatrix:pivot.toArray(),unverifiedLampCandidates:candidates,symmetricCandidatePairs:paired});console.log(JSON.stringify({name,unverifiedLampCandidates:candidates}));console.log(JSON.stringify({name,sections:sections.length,emissiveVertexSamples:samples.length}));
}
await writeFile('public/models/npc-original-optics-report.json',JSON.stringify(report,null,2));
console.log('Original NPC geometry audit written; centers are primitive bounds, not verified lamp anchors.');
