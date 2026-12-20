import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {textureCompress} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
import {readFile,stat} from 'node:fs/promises';
import sharp from 'sharp';
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const {output}=JSON.parse(await readFile('assets/vehicles/nissan-240sx.json','utf8'));
for(const suffix of ['','-lod1','-lod2']){
 const input=output.replace(/\.glb$/,suffix+'.glb');
 for(const [profile,size] of [['eco',512],['low',256]]){
  const doc=await io.read(input);
  await doc.transform(textureCompress({encoder:sharp,resize:[size,size],targetFormat:'webp'}));
  const path=input.replace(/\.glb$/,'-'+profile+'.glb');
  await io.write(path,doc);await io.read(path);
  console.log(JSON.stringify({profile,path,bytes:(await stat(path)).size}));
 }
}
