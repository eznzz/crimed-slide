import {chunkStrips} from './ExpresswayStripData';
self.onmessage=(event:MessageEvent<number>)=>{const id=event.data,data=chunkStrips(id);const transfer=data.flatMap(d=>[d.position.buffer,d.uv.buffer,d.index.buffer,d.normal.buffer]);self.postMessage({id,data},{transfer});};
