import {readFile,writeFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {extractCityShapes,validCityShapes} from '../src/world/CityEnvelope.ts';
// Geometry-only GLB: preserve node/mesh/accessor ordering and transforms; omit texture decoding.
const source=await readFile('public/models/super_low-poly_background_buildings.glb');
if(source.readUInt32LE(0)!==0x46546c67||source.readUInt32LE(4)!==2)throw Error('Expected GLB v2');
const jsonLength=source.readUInt32LE(12);
const json=JSON.parse(source.subarray(20,20+jsonLength).toString());
function stripTextures(value){if(!value||typeof value!=='object')return;for(const key of Object.keys(value)){if(/Texture$/.test(key))delete value[key];else stripTextures(value[key]);}}
for(const material of json.materials??[])stripTextures(material);
delete json.images;delete json.textures;delete json.samplers;
const raw=Buffer.from(JSON.stringify(json)),padded=Buffer.alloc(Math.ceil(raw.length/4)*4,32);raw.copy(padded);
const rest=source.subarray(20+jsonLength),header=Buffer.alloc(20);source.copy(header,0,0,20);header.writeUInt32LE(20+padded.length+rest.length,8);header.writeUInt32LE(padded.length,12);
const glb=Buffer.concat([header,padded,rest]);
const asset=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
const shapes=extractCityShapes(asset.scene);
if(!validCityShapes(shapes))throw Error('Unexpected city hierarchy or invalid envelope: '+shapes.length);
const output=JSON.stringify(shapes);
await writeFile('public/models/city-proxy.json',output);
console.log('City proxy:',shapes.length,'templates;',Buffer.byteLength(output),'bytes; source',source.length,'bytes');

// Export exact generated data in CI for the one-time checked-in baseline migration.
console.log('CITY_BASELINE_JSON '+output);
