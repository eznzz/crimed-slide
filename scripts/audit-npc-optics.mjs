import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {writeFile} from 'node:fs/promises';
import * as T from 'three';
const names=['traffic-mitsubishi_gto_twin_turbo','traffic-subaru_impreza_wrx_sti_hatchback_grf-b','traffic-toyota_altezza_sxe10','traffic-toyota_aristo_v300_rs_limited','traffic-toyota_vellfire'];
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const report=[];
for(const name of names){
 const doc=await io.read('public/models/'+name+'.glb');
 const scene=doc.getRoot().getDefaultScene()??doc.getRoot().listScenes()[0];
 const sections=[];
 const visit=node=>{
  const matrix=new T.Matrix4().fromArray(node.getWorldMatrix());
  for(const primitive of node.getMesh()?.listPrimitives()??[]){
   const material=primitive.getMaterial(),position=primitive.getAttribute('POSITION');
   if(!position||!material)continue;
   const emissive=material.getEmissiveFactor(),texture=material.getEmissiveTexture();
   const box=new T.Box3(),v=new T.Vector3(),a=[];
   for(let i=0;i<position.getCount();i++){position.getElement(i,a);box.expandByPoint(v.fromArray(a).applyMatrix4(matrix));}
   if(box.isEmpty())continue;
   sections.push({node:node.getName(),material:material.getName(),activeEmissive:!!texture&&emissive.some(x=>x>0),emissive,vertices:position.getCount(),min:box.min.toArray(),max:box.max.toArray(),center:box.getCenter(new T.Vector3()).toArray()});
  }
  for(const child of node.listChildren())visit(child);
 };
 for(const node of scene?.listChildren()??[])visit(node);
 report.push({name,sections});
}
await writeFile('public/models/npc-original-optics-report.json',JSON.stringify(report,null,2));
console.log('Original NPC geometry audit written; centers are primitive bounds, not verified lamp anchors.');
