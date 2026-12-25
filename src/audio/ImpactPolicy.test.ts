import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
test('permanent silent collision baseline',()=>{expect(readFileSync('src/audio/DrivingAudio.ts','utf8')).toMatch(/impact\(_speed:number\):void\{\}/);});
