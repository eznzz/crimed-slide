import * as T from 'three';
type Job={texture:T.Texture;done:()=>void;fail:(error:unknown)=>void};
export class AssetWarmup{
 private queue:Job[]=[];private known=new WeakSet<T.Texture>();private pending=new WeakMap<T.Texture,Promise<void>>();
 constructor(private renderer:T.WebGLRenderer){}
 prepare(root:T.Object3D){const textures=new Set<T.Texture>();root.traverse(o=>{if(!(o instanceof T.Mesh))return;for(const m of Array.isArray(o.material)?o.material:[o.material])for(const value of Object.values(m))if(value instanceof T.Texture)textures.add(value);});
 return Promise.all([...textures].map(t=>{if(this.known.has(t))return Promise.resolve();const existing=this.pending.get(t);if(existing)return existing;const promise=new Promise<void>((resolve,reject)=>this.queue.push({texture:t,done:resolve,fail:reject}));this.pending.set(t,promise);return promise;}));
 }
 tick(){const job=this.queue.shift();if(!job)return;try{this.renderer.initTexture(job.texture);this.known.add(job.texture);job.done();}catch(e){job.fail(e);}finally{this.pending.delete(job.texture);}}
 get size(){return this.queue.length;}
}
