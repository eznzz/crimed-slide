import {defineConfig} from 'vite';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='public/models/nissan-240sx-optimized';
const paths=['','-lod1','-lod2'].flatMap(s=>['','-ktx2','-eco','-low'].map(q=>base+s+q+'.glb'));
const hash=createHash('sha256');
for(const path of ['public/models/nissan-240sx.glb','public/models/nissan_180sx.glb','public/models/nissan_s15_drift.glb','public/models/porsche_911_rauh-welt.glb',...paths]){hash.update(path);if(existsSync(path))hash.update(readFileSync(path));else hash.update('missing');}
export default defineConfig({base:'./',define:{__CAR_VERSION__:JSON.stringify(hash.digest('hex').slice(0,20))}});
