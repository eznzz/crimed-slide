// WASM is compiled on the main thread; synchronous instantiation in worklet.
class MotorV9 extends AudioWorkletProcessor {
 static get parameterDescriptors(){return [
  {name:'rpm',defaultValue:850,minValue:650,maxValue:8000,automationRate:'k-rate'},
  {name:'load',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'},
  {name:'cut',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'}
 ];}
 constructor(options){
  super();
  const instance=new WebAssembly.Instance(options.processorOptions.module,{});
  this.w=instance.exports;
  this.w._initialize();
  this.handle=this.w.sr20_create(sampleRate);
  if(this.w.sr20_set_exhaust_profile&&this.handle)this.w.sr20_set_exhaust_profile(this.handle,options.processorOptions.exhaustProfile??1);
  this.ptr=this.w.malloc(4096*4*4);
  if(!this.handle||!this.ptr)throw new Error('SR20DET allocation failed');
  this.samples=new Float32Array(this.w.memory.buffer,this.ptr,4096*4);
  this.pendingAfterfire=0;
  this.port.onmessage=e=>{if(e.data?.type==='afterfire'&&Number.isFinite(e.data.strength))this.pendingAfterfire=Math.max(this.pendingAfterfire,Math.min(1,Math.max(0,e.data.strength)));};
  this.port.postMessage(this.w.sr20_render_stems?'stems-ready':'ready');
 }
 process(inputs,outputs,p){
  const channels=outputs[0], n=channels[0]?.length||0;
  if(!n)return true;
  const stems=outputs.length===4&&!!this.w.sr20_render_stems;
  const cut=stems&&this.pendingAfterfire>0?(p.cut[0]>.5?4:2)+this.pendingAfterfire:p.cut[0];
  this.pendingAfterfire=0;
  const ok=stems?this.w.sr20_render_stems(this.handle,this.ptr,n,p.rpm[0],p.load[0],cut):this.w.sr20_render_control?this.w.sr20_render_control(this.handle,this.ptr,n,p.rpm[0],p.load[0],p.cut[0]):this.w.sr20_render(this.handle,this.ptr,n,p.rpm[0],p.load[0]*(1-p.cut[0]));
  for(let i=0;i<outputs.length;i++)for(const ch of outputs[i]){
   if(ok===n&&(stems||i===0)){for(let j=0;j<n;j++)ch[j]=this.samples[i*n+j];}else ch.fill(0);
  }
  return true;
 }
}
registerProcessor('crimed-motor-v9',MotorV9);
