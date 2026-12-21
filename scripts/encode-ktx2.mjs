import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdtemp,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const npc=process.argv.includes('--npc');
const manifest=npc?null:JSON.parse(await readFile(process.argv[2]??'assets/vehicles/nissan-240sx.json','utf8'));
const names=['2006_isuzu_elf','traffic-mitsubishi_gto_twin_turbo','traffic-nissan_laurel_club_s_c35','traffic-subaru_impreza_wrx_sti_hatchback_grf-b','traffic-toyota_altezza_sxe10','traffic-toyota_aristo_v300_rs_limited','traffic-toyota_vellfire'];
const inputs=npc?names.flatMap(name=>[0,1,2].map(level=>'public/models/'+name+'-npc-lod'+level+'.glb')):['','-lod1','-lod2'].map(suffix=>manifest.output.replace(/\.glb$/,suffix+'.glb'));
const tool=process.env.TOKTX??'toktx';
execFileSync(tool,['--version'],{stdio:'inherit'});
const {KHRTextureBasisu}=await import('@gltf-transform/extensions');
const temp=await mkdtemp(join(tmpdir(),'crimed-basis-'));
try{
 for(const input of inputs){
  const output=input.replace(/\.glb$/,'-ktx2.glb');
  const doc=await io.read(input);
  let count=0;
  for(const texture of doc.getRoot().listTextures()){
   const image=texture.getImage();if(!image)continue;
   // Conservative UASTC for all maps; infer transfer function from material slots.
   const slots=new Set();
   for(const material of doc.getRoot().listMaterials()){
    for(const slot of ['BaseColor','Emissive','Normal','Occlusion','MetallicRoughness'])if(material['get'+slot+'Texture']?.()===texture)slots.add(slot);
   }
   const color=[...slots].some(s=>s==='BaseColor'||s==='Emissive');
   const data=[...slots].some(s=>s!=='BaseColor'&&s!=='Emissive');
   // Extension-only or mixed-use textures remain in the original format.
   if(!slots.size||color&&data)continue;
   const png=join(temp,'input.png'),ktx=join(temp,'output.ktx2');
   await writeFile(png,await sharp(image).png().toBuffer());
   execFileSync(tool,['--t2','--encode','uastc','--genmipmap','--assign_oetf',color?'srgb':'linear',ktx,png],{stdio:'inherit'});
   texture.setImage(new Uint8Array(await readFile(ktx))).setMimeType('image/ktx2');count++;
  }
  if(count)doc.createExtension(KHRTextureBasisu).setRequired(true);
  await io.write(output,doc);await io.read(output);
  console.log(JSON.stringify({output,converted:count,bytes:(await stat(output)).size}));
 }
}finally{await rm(temp,{recursive:true,force:true});}
