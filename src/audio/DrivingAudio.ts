import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
export class DrivingAudio{
 muted=false;private ctx?:AudioContext;private master?:GainNode;private engine?:OscillatorNode;private engineGain?:GainNode;private turbo?:OscillatorNode;private turboGain?:GainNode;private tireGain?:GainNode;private wetGain?:GainNode;
 unlock(){
  if(this.ctx){if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});return;}
  try{
   const c=this.ctx=new AudioContext(),master=this.master=c.createGain();master.gain.value=this.muted?0:.18;
   const limiter=c.createDynamicsCompressor();master.connect(limiter).connect(c.destination);
   const tone=(type:OscillatorType)=>{const o=c.createOscillator(),g=c.createGain();o.type=type;g.gain.value=0;o.connect(g).connect(master);o.start();return {o,g};};
   const e=tone('triangle'),t=tone('sine');this.engine=e.o;this.engineGain=e.g;this.turbo=t.o;this.turboGain=t.g;
   const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   const noise=c.createBufferSource();noise.buffer=buffer;noise.loop=true;
   const band=(frequency:number)=>{const f=c.createBiquadFilter(),g=c.createGain();f.type='bandpass';f.frequency.value=frequency;f.Q.value=.7;g.gain.value=0;noise.connect(f).connect(g).connect(master);return g;};
   this.tireGain=band(950);this.wetGain=band(2800);noise.start();void c.resume().catch(()=>{});
  }catch{this.muted=true;}
 }
 toggle(){this.muted=!this.muted;if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:.18,this.ctx.currentTime,.04);}
 update(p:VehiclePhysics,throttle:number,surface:SurfaceSample,active:boolean){
  if(!this.ctx||!this.engine||!this.engineGain||!this.turbo||!this.turboGain||!this.tireGain||!this.wetGain)return;
  const t=this.ctx.currentTime,rpm=p.drivetrain.rpm,speed=Math.hypot(p.state.vx,p.state.vz);
  const slip=Math.max(...Object.values(p.wheels).map(w=>Math.max(Math.abs(w.slip),Math.abs(w.slipAngle))));
  const gain=(g:GainNode,v:number)=>g.gain.setTargetAtTime(active?v:0,t,.06);
  this.engine.frequency.setTargetAtTime(rpm/30,t,.035);gain(this.engineGain,.25+.45*throttle);
  this.turbo.frequency.setTargetAtTime(500+rpm*.22,t,.08);gain(this.turboGain,throttle*Math.max(0,rpm-2500)/5100*.12);
  gain(this.tireGain,Math.min(.6,slip*.8)*Math.min(1,speed/5));gain(this.wetGain,Math.min(.3,speed/100)*surface.wetness);
 }
}
