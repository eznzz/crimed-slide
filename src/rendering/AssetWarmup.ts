import * as T from 'three';
type Job={texture:T.Texture;done:()=>void;fail:(error:unknown)=>void};
type CompileJob={root:T.Object3D;camera:T.Camera;scene:T.Scene;done:()=>void;fail:(error:unknown)=>void};
export class AssetWarmup{
 private queue:Job[]=[];private known=new WeakSet<T.Texture>();private pending=new WeakMap<T.Texture,Promise<void>>();
 private compiles:CompileJob[]=[];private compiling=false;private uploaded=0;private compiled=0;private maxSubmissionMs=0;private deferred=0;private skipped=0;
 constructor(private renderer:T.WebGLRenderer){}
 prepare(root:T.Object3D){const textures=new Set<T.Texture>();root.traverse(o=>{if(!(o instanceof T.Mesh))return;for(const m of Array.isArray(o.material)?o.material:[o.material])for(const value of Object.values(m))if(value instanceof T.Texture)textures.add(value);});
 return Promise.all([...textures].map(t=>{if(this.known.has(t))return Promise.resolve();const existing=this.pending.get(t);if(existing)return existing;const promise=new Promise<void>((resolve,reject)=>this.queue.push({texture:t,done:resolve,fail:reject}));this.pending.set(t,promise);return promise;}));
 }
 async prepareModel(root:T.Object3D,camera:T.Camera,scene:T.Scene){await this.prepare(root);await new Promise<void>((done,fail)=>this.compiles.push({root,camera,scene,done,fail}));}
 tick(budgetMs=1.5){if(!this.queue.length&&!this.compiles.length)return;if(budgetMs<=0&&++this.skipped<30){this.deferred++;return;}this.skipped=0;const start=performance.now();const job=this.queue.shift();
 if(job){try{this.renderer.initTexture(job.texture);this.known.add(job.texture);this.uploaded++;job.done();}catch(e){job.fail(e);}finally{this.pending.delete(job.texture);}}
 else if(!this.compiling){const next=this.compiles.shift();if(next){this.compiling=true;try{void this.renderer.compileAsync(next.root,next.camera,next.scene).then(()=>{this.compiled++;next.done();},next.fail).finally(()=>{this.compiling=false;});}catch(e){this.compiling=false;next.fail(e);}}}
 this.maxSubmissionMs=Math.max(this.maxSubmissionMs,performance.now()-start);
 }
 get size(){return this.queue.length;}
 stats(){return {pendingTextures:this.size,pendingCompiles:this.compiles.length,compiling:this.compiling,uploaded:this.uploaded,compiled:this.compiled,maxSubmissionMs:this.maxSubmissionMs,deferredFrames:this.deferred};}
}
