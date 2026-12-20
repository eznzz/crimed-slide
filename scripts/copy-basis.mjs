import {mkdir,copyFile} from 'node:fs/promises';
const source=new URL('../node_modules/three/examples/jsm/libs/basis/',import.meta.url);
const target=new URL('../public/basis/',import.meta.url);
await mkdir(target,{recursive:true});
for(const file of ['basis_transcoder.js','basis_transcoder.wasm'])await copyFile(new URL(file,source),new URL(file,target));
