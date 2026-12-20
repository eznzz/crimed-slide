import {defineConfig} from 'vite';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const file='public/models/nissan-240sx-optimized.glb';
export default defineConfig({base:'./',define:{__CAR_VERSION__:JSON.stringify(existsSync(file)?createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,20):'dev')}});
