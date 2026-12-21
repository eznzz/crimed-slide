import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
import {unit,firingHz,limiterActive,impactLevel} from './Synthesis';
import {EngineBank} from './EngineBank';
type Band={filter:BiquadFilterNode;gain:GainNode};
export class DrivingAudio{
 muted=false;private bank?:EngineBank;private ctx?:AudioContext;private master?:GainNode;private motor?:AudioWorkletNode;private fallback?:OscillatorNode;private motorGain?:GainNode;private fallbackGain?:GainNode;private motorFilter?:BiquadFilterNode;private turbo?:OscillatorNode;private turboGain?:GainNode;private tire?:Band;private roll?:Band;private wind?:Band;private noise?:AudioBuffer;private gear=0;private lastImpact=-1;private cut=false;
 unlock(){
 if(this.ctx){void this.ctx.resume().catch(()=>{});return;}
 try{
 const c=this.ctx=new AudioContext(),master=this.master=c.createGain();master.gain.value=this.muted?0:.65;
 const compressor=c.createDynamicsCompressor();compressor.threshold.value=-10;compressor.ratio.value=3;compressor.attack.value=.005;compressor.release.value=.15;master.connect(compressor).connect(c.destination);
 const motorGain=this.motorGain=c.createGain(),filter=this.motorFilter=c.createBiquadFilter();motorGain.gain.value=0;filter.type='lowpass';filter.frequency.value=1300;filter.Q.value=.55;filter.connect(motorGain).connect(master);
 const osc=this.fallback=c.createOscillator(),fg=this.fallbackGain=c.createGain();const real=new Float32Array(13),imag=new Float32Array(13);for(let i=1;i<13;i++)imag[i]=Math.exp(-i*.19)/Math.sqrt(i);osc.setPeriodicWave(c.createPeriodicWave(real,imag));osc.frequency.value=30;fg.gain.value=1;osc.connect(fg).connect(filter);osc.start();
 if(c.audioWorklet)void c.audioWorklet.addModule(import.meta.env.BASE_URL+'synthesis/motor.js').then(()=>{const node=new AudioWorkletNode(c,'crimed-motor',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1]});node.connect(filter);this.motor=node;fg.gain.setTargetAtTime(0,c.currentTime,.03);}).catch(()=>{});
 if(new URLSearchParams(location.search).get('audio')!=='synth'){const bank=this.bank=new EngineBank(c,master);void bank.load(import.meta.env.BASE_URL+'audio/engines/shonen-bank/').catch(e=>console.warn('Engine bank fallback',e));}
 const noise=this.noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const src=c.createBufferSource();src.buffer=noise;src.loop=true;src.start();
 const band=(hz:number,q:number):Band=>{const filter=c.createBiquadFilter(),gain=c.createGain();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;gain.gain.value=0;src.connect(filter).connect(gain).connect(master);return {filter,gain};};
 this.tire=band(1900,2.4);this.roll=band(340,.65);this.wind=band(520,.5);
 const turbo=this.turbo=c.createOscillator(),tg=this.turboGain=c.createGain();turbo.type='sine';turbo.frequency.value=650;tg.gain.value=0;turbo.connect(tg).connect(master);turbo.start();void c.resume().catch(()=>{});
 }catch{this.muted=true;}
 }
 toggle(){this.muted=!this.muted;if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:.65,this.ctx.currentTime,.035);}
 private burst(duration:number,hz:number,volume:number,q=.8){const c=this.ctx;if(!c||!this.master||!this.noise||c.state!=='running')return;const t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+duration);s.connect(f).connect(g).connect(this.master);s.start(t,Math.random());s.stop(t+duration+.01);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
 impact(speed:number){if(!this.ctx||speed<1.5||this.ctx.currentTime-this.lastImpact<.12)return;this.lastImpact=this.ctx.currentTime;const v=impactLevel(speed);this.burst(.32,115,.95*v);this.burst(.17,850,.8*v);this.burst(.09,2700,.45*v,2);}
 update(p:VehiclePhysics,throttle:number,surface:SurfaceSample,active:boolean,mode=1){
 const c=this.ctx;if(!c)return;const t=c.currentTime,rpm=p.drivetrain.rpm,speed=Math.hypot(p.state.vx,p.state.vz),load=unit(throttle);this.cut=limiterActive(rpm,load,this.cut);
 const param=(a:AudioParam|undefined,v:number,tau=.055)=>a?.setTargetAtTime(v,t,tau);
 const gain=(g:GainNode|undefined,v:number)=>param(g?.gain,active?v:0,.065);
 param((this.motor?.parameters as unknown as Map<string,AudioParam>|undefined)?.get('rpm'),rpm,.035);param((this.motor?.parameters as unknown as ReadonlyMap<string,AudioParam>|undefined)?.get('load'),load);param((this.motor?.parameters as unknown as ReadonlyMap<string,AudioParam>|undefined)?.get('cut'),this.cut?1:0,.008);
 param(this.fallback?.frequency,firingHz(rpm),.035);param(this.motorFilter?.frequency,(mode===0?550:850)+rpm*.19+load*950);gain(this.motorGain,this.bank?.ready?0:(.18+.28*load)*(this.cut&&!this.motor? .75:1));this.bank?.update(rpm,load,active,this.cut,mode);
 let slip=0;for(const w of Object.values(p.wheels)){slip+=unit(Math.max(Math.abs(w.slip)/.55,Math.abs(w.slipAngle)/.45))*unit(w.load/3200)*unit(Math.max(speed,Math.abs(w.omega)*.31)/4)/4;}
 param(this.tire?.filter.frequency,1250+slip*1500,.09);gain(this.tire?.gain,slip*.95*(1-surface.wetness*.25));gain(this.roll?.gain,unit(speed/30)*.22);gain(this.wind?.gain,.035+unit(speed/40)*.12);
 param(this.turbo?.frequency,650+rpm*.22,.09);gain(this.turboGain,load*unit((rpm-2300)/4200)*.035);
 const gear=p.drivetrain.gear;if(active&&this.gear&&gear!==this.gear){this.burst(.085,1400,.48,1.4);this.burst(.15,240,.42);this.burst(.19,3200,.18);}this.gear=gear;
 }
}
