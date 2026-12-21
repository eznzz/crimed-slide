type TimerExtension={TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number};
export class GpuProfiler{
 private ext:TimerExtension|null;
 private pending:WebGLQuery[]=[];
 private active:WebGLQuery|null=null;
 private sum=0;private samples=0;private max=0;
 constructor(private gl:WebGL2RenderingContext){this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension|null;}
 begin(){
  const gl=this.gl,e=this.ext;if(!e||gl.isContextLost())return;
  if(gl.getParameter(e.GPU_DISJOINT_EXT)){for(const q of this.pending)gl.deleteQuery(q);this.pending.length=0;this.sum=this.samples=this.max=0;return;}
  while(this.pending.length&&gl.getQueryParameter(this.pending[0],gl.QUERY_RESULT_AVAILABLE)){
   const q=this.pending.shift()!,ms=Number(gl.getQueryParameter(q,gl.QUERY_RESULT))/1e6;gl.deleteQuery(q);
   if(Number.isFinite(ms)){this.sum+=ms;this.samples++;this.max=Math.max(this.max,ms);}
  }
  if(this.active||this.pending.length>=8)return;
  const q=gl.createQuery();if(!q)return;gl.beginQuery(e.TIME_ELAPSED_EXT,q);this.active=q;
 }
 end(){if(!this.active||!this.ext)return;this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.pending.push(this.active);this.active=null;}
 snapshot(){const result={supported:!!this.ext,samples:this.samples,meanMs:this.samples?this.sum/this.samples:null,maxMs:this.samples?this.max:null,pending:this.pending.length};this.sum=this.samples=this.max=0;return result;}
}
