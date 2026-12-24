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
  this.ptr=this.w.malloc(4096*4);
  if(!this.handle||!this.ptr)throw new Error('SR20DET allocation failed');
  this.samples=new Float32Array(this.w.memory.buffer,this.ptr,4096);
  this.port.postMessage('ready');
 }
 process(inputs,outputs,p){
  const channels=outputs[0], n=channels[0]?.length||0;
  if(!n)return true;
  const ok=this.w.sr20_render_control?this.w.sr20_render_control(this.handle,this.ptr,n,p.rpm[0],p.load[0],p.cut[0]):this.w.sr20_render(this.handle,this.ptr,n,p.rpm[0],p.load[0]*(1-p.cut[0]));
  for(const ch of channels){if(ok===n)ch.set(this.samples.subarray(0,n));else ch.fill(0);}
  return true;
 }
}
registerProcessor('crimed-motor-v9',MotorV9);
