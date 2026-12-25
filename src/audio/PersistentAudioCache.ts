import versions from './AudioAssetVersions.json';
const hashes:Record<string,string>=versions;
const CACHE='nihongo-rush-audio-v1';
export async function fetchAudio(url:string,metrics:{diskHits:number;networkLoads:number}):Promise<ArrayBuffer>{
 const absolute=new URL(url,document.baseURI);const base=new URL(import.meta.env.BASE_URL,document.baseURI);
 const path=absolute.pathname.startsWith(base.pathname)?absolute.pathname.slice(base.pathname.length):'';
 const hash=hashes[path];let store:Cache|undefined,key:Request|undefined;
 if(hash&&absolute.origin===location.origin&&typeof caches!=='undefined'){
  absolute.searchParams.set('audioRevision',hash);key=new Request(absolute.href);
  try{store=await caches.open(CACHE);const hit=await store.match(key);if(hit){const bytes=await hit.arrayBuffer();metrics.diskHits++;return bytes;}}catch(e){console.warn('Audio disk cache read unavailable',e);}
 }
 const response=await fetch(key??url,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error(String(response.status));
 const bytes=await response.arrayBuffer();metrics.networkLoads++;
 if(store&&key){try{await store.put(key,new Response(bytes,{headers:{'Content-Type':response.headers.get('Content-Type')??'application/octet-stream'}}));const keys=await store.keys();await Promise.all(keys.filter(k=>{const u=new URL(k.url);return u.pathname===absolute.pathname&&k.url!==key!.url;}).map(k=>store!.delete(k)));}catch(e){console.warn('Audio disk cache write unavailable',e);}}
 return bytes;
}
