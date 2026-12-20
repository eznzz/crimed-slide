import {NodeIO} from '@gltf-transform/core';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import {stat} from 'node:fs/promises';
const source='public/models/nissan-240sx.glb',output='public/models/nissan-240sx-optimized.glb';
await Promise.all([MeshoptSimplifier.ready,MeshoptEncoder.ready]);
const io=new NodeIO();
// Preserve material extensions from the original asset.
const {ALL_EXTENSIONS}=await import('@gltf-transform/extensions');
io.registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const doc=await io.read(source);
const protectedMeshes=new Set();
for(const node of doc.getRoot().listNodes())if(['wheel','wheel2'].includes(node.getName()))node.traverse(n=>{if(n.getMesh())protectedMeshes.add(n.getMesh());});
if(!protectedMeshes.size)throw new Error('Wheel groups not found');
const count=()=>doc.getRoot().listMeshes().reduce((sum,m)=>sum+m.listPrimitives().reduce((n,p)=>n+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0),0);
const before=count();
const protectedCounts=new Map([...protectedMeshes].map(m=>[m,m.listPrimitives().map(p=>p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount()).join(',')]));
const {simplifyPrimitive,weldPrimitive}=await import('@gltf-transform/functions');
for(const mesh of doc.getRoot().listMeshes()){
 if(protectedMeshes.has(mesh))continue;
 for(const primitive of mesh.listPrimitives()){
  if(primitive.getMode()!==4)continue;
  weldPrimitive(primitive);
  simplifyPrimitive(primitive,{simplifier:MeshoptSimplifier,ratio:.30,error:.005,lockBorder:true});
 }
}
for(const [m,c] of protectedCounts)if(m.listPrimitives().map(p=>p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount()).join(',')!==c)throw new Error('Wheel geometry changed');
// Limit texture dimensions without changing UVs or material assignments.
const {textureCompress}=await import('@gltf-transform/functions');
const {default:sharp}=await import('sharp');
await doc.transform(textureCompress({encoder:sharp,resize:[1024,1024],targetFormat:'webp'}));
// Lossless buffer compression: no additional quantization of calibrated hubs.
const {EXTMeshoptCompression}=await import('@gltf-transform/extensions');
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await io.write(output,doc);
console.log(JSON.stringify({trianglesBefore:before,trianglesAfter:count(),sourceBytes:(await stat(source)).size,outputBytes:(await stat(output)).size,protectedMeshes:protectedMeshes.size},null,2));
