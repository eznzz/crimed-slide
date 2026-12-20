import {defineConfig} from 'vite';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const file='public/models/nissan-240sx-optimized.glb';
export default defineConfig({base:'./',define:{__CAR_VERSION__:JSON.stringify(existsSync(file)?[file,file.replace('.glb','-lod1.glb'),file.replace('.glb','-lod2.glb')].reduce((hash,path)=>existsSync(path)?hash.update(readFileSync(path)):hash,createHash('sha256')).digest('hex').slice(0,20):'dev')}});
