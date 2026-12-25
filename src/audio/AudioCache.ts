import {fetchAudio} from './PersistentAudioCache';
// Mission-local decoded cache; deduplicates concurrent requests per context.
const caches=new WeakMap<AudioContext,Map<string,Promise<AudioBuffer|undefined>>>();
const stats=new WeakMap<AudioContext,{loaded:number;failed:number;bytes:number;hits:number;diskHits:number;networkLoads:number}>();
export function audioCacheStats(ctx:AudioContext){return {...stats.get(ctx)};}
let running=0;const queue:(()=>void)[]=[];
function pump(){while(running<4&&queue.length){running++;queue.shift()!();}}
export function loadAudio(ctx:AudioContext,url:string):Promise<AudioBuffer|undefined>{
 let cache=caches.get(ctx);if(!cache){cache=new Map();caches.set(ctx,cache);}
 let stat=stats.get(ctx);if(!stat){stat={loaded:0,failed:0,bytes:0,hits:0,diskHits:0,networkLoads:0};stats.set(ctx,stat);}const metrics=stat;
 const existing=cache.get(url);if(existing){metrics.hits++;return existing;}
 const pending=new Promise<AudioBuffer|undefined>(resolve=>{queue.push(()=>{void (async()=>{try{const b=await ctx.decodeAudioData(await fetchAudio(url,metrics));metrics.loaded++;metrics.bytes+=b.length*b.numberOfChannels*4;return b;}catch(e){console.warn('Audio asset unavailable',url,e);metrics.failed++;cache!.delete(url);return undefined;}})().then(resolve).finally(()=>{running--;pump();});});pump();});
 cache.set(url,pending);return pending;
}
