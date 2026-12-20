import {canonicalTriangles} from './protected-geometry.mjs';
import {NodeIO} from '@gltf-transform/core';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import {readFile,stat} from 'node:fs/promises';
const manifest=JSON.parse(await readFile(process.argv[2]??'assets/vehicles/nissan-240sx.json','utf8'));
const {source,output,protectedNodes,optimization}=manifest;
await Promise.all([MeshoptSimplifier.ready,MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO();
// Preserve material extensions from the original asset.
const {ALL_EXTENSIONS}=await import('@gltf-transform/extensions');
io.registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(source);
const protectedMeshes=new Set();
for(const node of doc.getRoot().listNodes())if(protectedNodes.includes(node.getName()))node.traverse(n=>{if(n.getMesh())protectedMeshes.add(n.getMesh());});
if(!protectedMeshes.size)throw new Error('Wheel groups not found');
const count=()=>doc.getRoot().listMeshes().reduce((sum,m)=>sum+m.listPrimitives().reduce((n,p)=>n+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0),0);
const snapshot=d=>{
 const result=new Map();
 for(const name of protectedNodes){
  const roots=d.getRoot().listNodes().filter(n=>n.getName()===name);
  if(roots.length!==1)throw new Error('Expected unique protected node '+name);
  const values=[];
  roots[0].traverse(n=>{
   const mesh=n.getMesh();if(!mesh)return;
   for(const primitive of mesh.listPrimitives()){
    if(primitive.getMode()!==4)throw new Error('Unsupported protected primitive mode');
    const a=primitive.getAttribute('POSITION');
    values.push({triangles:canonicalTriangles(a.getArray(),primitive.getIndices()?.getArray()),matrix:Array.from(n.getWorldMatrix())});
   }
  });
  result.set(name,values);
 }
 return result;
};
const original=snapshot(doc);
const before=count();
const protectedCounts=new Map([...protectedMeshes].map(m=>[m,m.listPrimitives().map(p=>p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount()).join(',')]));
const {simplifyPrimitive,weldPrimitive}=await import('@gltf-transform/functions');
for(const mesh of doc.getRoot().listMeshes()){
 if(protectedMeshes.has(mesh))continue;
 for(const primitive of mesh.listPrimitives()){
  if(primitive.getMode()!==4)continue;
  weldPrimitive(primitive);
  simplifyPrimitive(primitive,{simplifier:MeshoptSimplifier,ratio:optimization.ratio,error:optimization.error,lockBorder:true});
 }
}
for(const [m,c] of protectedCounts)if(m.listPrimitives().map(p=>p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount()).join(',')!==c)throw new Error('Wheel geometry changed');
// Limit texture dimensions without changing UVs or material assignments.
const {textureCompress}=await import('@gltf-transform/functions');
const {default:sharp}=await import('sharp');
await doc.transform(textureCompress({encoder:sharp,resize:[optimization.textureSize,optimization.textureSize],targetFormat:'webp'}));
// Lossless buffer compression: no additional quantization of calibrated hubs.
const {EXTMeshoptCompression}=await import('@gltf-transform/extensions');
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await io.write(output,doc);
const decoded=snapshot(await io.read(output));
for(const [name,parts] of original){
 const after=decoded.get(name);
 if(after.length!==parts.length)throw new Error('Protected primitive count changed: '+name);
 for(let i=0;i<parts.length;i++){
  const a=parts[i],b=after[i];
  if(a.triangles.length!==b.triangles.length||a.triangles.some((v,j)=>v!==b.triangles[j]))throw new Error('Protected oriented triangles changed: '+name);
  if(a.matrix.some((v,j)=>Math.abs(v-b.matrix[j])>1e-6))throw new Error('Protected matrix changed: '+name);
 }
}
console.log('Decoded protected wheel geometry verified');
console.log(JSON.stringify({trianglesBefore:before,trianglesAfter:count(),sourceBytes:(await stat(source)).size,outputBytes:(await stat(output)).size,protectedMeshes:protectedMeshes.size},null,2));

// Offline body LODs, independent of the live wheel rig.
for(const [level,ratio] of [[1,.45],[2,.15]]){
 const lod=await io.read(output);
 const removed=new Set();
 for(const node of lod.getRoot().listNodes().filter(n=>protectedNodes.includes(n.getName())))node.traverse(n=>removed.add(n));
 for(const node of removed)node.dispose();
 const meshes=new Set(lod.getRoot().listNodes().map(n=>n.getMesh()).filter(Boolean));
 let triangles=0;
 for(const mesh of meshes)for(const primitive of mesh.listPrimitives()){
  if(primitive.getMode()!==4)continue;
  const mat=primitive.getMaterial();
  if(!mat||mat.getAlphaMode()==='OPAQUE'&&!mat.getExtension('KHR_materials_transmission')){
   weldPrimitive(primitive);
   simplifyPrimitive(primitive,{simplifier:MeshoptSimplifier,ratio,error:.01,lockBorder:true});
  }
  triangles+=(primitive.getIndices()?.getCount()??primitive.getAttribute('POSITION').getCount())/3;
 }
 const {prune}=await import('@gltf-transform/functions');
 await lod.transform(prune({keepAttributes:true,keepLeaves:true}));
 const path=output.replace(/\.glb$/,'-lod'+level+'.glb');
 await io.write(path,lod);
 await io.read(path);
 console.log(JSON.stringify({lod:level,triangles,bytes:(await stat(path)).size}));
}
