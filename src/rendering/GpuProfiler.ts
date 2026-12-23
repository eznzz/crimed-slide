type TimerExtension={TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number};
export class GpuProfiler{
 private ext:TimerExtension|null;
 private pending:{query:WebGLQuery;label:string}[]=[];private label='frame';private stages:Record<string,{sum:number;samples:number;max:number}>={};
 private active:WebGLQuery|null=null;
 private sum=0;private samples=0;private max=0;
 constructor(private gl:WebGL2RenderingContext){this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension|null;}
 begin(label='frame'){
  const gl=this.gl,e=this.ext;if(!e||gl.isContextLost())return;
  if(gl.getParameter(e.GPU_DISJOINT_EXT)){for(const q of this.pending)gl.deleteQuery(q.query);this.stages={};this.pending.length=0;this.sum=this.samples=this.max=0;return;}
  while(this.pending.length&&gl.getQueryParameter(this.pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
   const {query:q,label}=this.pending.shift()!,ms=Number(gl.getQueryParameter(q,gl.QUERY_RESULT))/1e6;gl.deleteQuery(q);if(Number.isFinite(ms)){const s=this.stages[label]??(this.stages[label]={sum:0,samples:0,max:0});s.sum+=ms;s.samples++;s.max=Math.max(s.max,ms);}
   if(Number.isFinite(ms)){this.sum+=ms;this.samples++;this.max=Math.max(this.max,ms);}
  }
  if(this.active||this.pending.length>=8)return;
  const q=gl.createQuery();if(!q)return;gl.beginQuery(e.TIME_ELAPSED_EXT,q);this.active=q;this.label=label;
 }
 end(){if(!this.active||!this.ext)return;this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.pending.push({query:this.active,label:this.label});this.active=null;}
 measure(label:string,run:()=>void){this.begin(label);try{run();}finally{this.end();}}
 snapshot(){const passes=Object.fromEntries(Object.entries(this.stages).map(([k,s])=>[k,{samples:s.samples,meanMs:s.sum/s.samples,maxMs:s.max}]));this.stages={};const result={passes,supported:!!this.ext,samples:this.samples,meanMs:this.samples?this.sum/this.samples:null,maxMs:this.samples?this.max:null,pending:this.pending.length};this.sum=this.samples=this.max=0;return result;}
}
