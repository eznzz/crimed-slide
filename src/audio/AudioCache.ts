// Mission-local decoded cache; deduplicates concurrent requests per context.
const caches=new WeakMap<AudioContext,Map<string,Promise<AudioBuffer|undefined>>>();
let running=0;const queue:(()=>void)[]=[];
function pump(){while(running<4&&queue.length){running++;queue.shift()!();}}
export function loadAudio(ctx:AudioContext,url:string):Promise<AudioBuffer|undefined>{
 let cache=caches.get(ctx);if(!cache){cache=new Map();caches.set(ctx,cache);}
 const existing=cache.get(url);if(existing)return existing;
 const pending=new Promise<AudioBuffer|undefined>(resolve=>{queue.push(()=>{void (async()=>{try{const r=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(String(r.status));return await ctx.decodeAudioData(await r.arrayBuffer());}catch(e){console.warn('Audio asset unavailable',url,e);cache!.delete(url);return undefined;}})().then(resolve).finally(()=>{running--;pump();});});pump();});
 cache.set(url,pending);return pending;
}
