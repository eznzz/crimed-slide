import {mkdir,writeFile,readFile} from 'node:fs/promises';
import sharp from 'sharp';
const root='public/textures';
const manifest=JSON.parse(await readFile(root+'/arena.json','utf8'));
async function download(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(45000)});
 if(!r.ok)throw Error('HTTP '+r.status+' '+url);
 return Buffer.from(await r.arrayBuffer());
}
async function catalog(id){return JSON.parse(await download('https://api.polyhaven.com/files/'+id));}
async function asphalt(){
 if(manifest.asphalt)return;
 const id='asphalt_02',files=await catalog(id);
 const specs=[['diff','basecolor'],['nor_gl','normal'],['rough','roughness']];
 const images=await Promise.all(specs.map(async ([key,name])=>{
 const url=files[key]?.['2k']?.jpg?.url||files[key]?.['2k']?.png?.url;
 if(!url)throw Error('Missing '+key);
 return [name,await sharp(await download(url)).jpeg({quality:92}).toBuffer()];
 }));
 await mkdir(root+'/asphalt',{recursive:true});
 for(const [name,data] of images)await writeFile(root+'/asphalt/'+name+'.jpg',data);
 manifest.asphalt={baseColor:'asphalt/basecolor.jpg',normal:'asphalt/normal.jpg',roughness:'asphalt/roughness.jpg',tileMeters:2};
 manifest.asphaltSource={url:'https://polyhaven.com/a/'+id,license:'CC0',tileMetersProvisional:true};
}
async function sky(){
 if(manifest.sky)return;
 const id='night_street',files=await catalog(id);
 const url=files.hdri?.['4k']?.hdr?.url;
 if(!url)throw Error('Missing HDR');
 const data=await download(url);
 if(!data.subarray(0,32).toString().startsWith('#?'))throw Error('Invalid HDR header');
 await mkdir(root+'/sky',{recursive:true});await writeFile(root+'/sky/night.hdr',data);
 manifest.sky='sky/night.hdr';manifest.skySource={url:'https://polyhaven.com/a/'+id,license:'CC0'};
}
for(const [name,fn] of [['asphalt',asphalt],['sky',sky]])try{await fn();console.log('Environment ready:',name);}catch(e){console.warn('Environment fallback:',name,String(e));}
await writeFile(root+'/arena.json',JSON.stringify(manifest,null,2)+'\n');
