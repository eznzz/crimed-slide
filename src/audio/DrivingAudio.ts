import {engineProfile} from '../vehicle/EngineProfile';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
import {unit,limiterActive,impactLevel} from './Synthesis';
import {selectCar,type CarProfile} from '../vehicle/CarCatalog';
type Band={filter:BiquadFilterNode;gain:GainNode};
export class DrivingAudio{
 constructor(private profile:CarProfile=selectCar(null)){}
 muted=false;private ctx?:AudioContext;private master?:GainNode;private motor?:AudioWorkletNode;private fallback?:OscillatorNode;private motorGain?:GainNode;private fallbackGain?:GainNode;private motorFilter?:BiquadFilterNode;private engineBuses:GainNode[]=[];private engineBusFilters:BiquadFilterNode[]=[];private roll?:Band;private tire?:Band;private roadHigh?:Band;private gearWhine?:OscillatorNode;private gearGain?:GainNode;private tunnelGain?:GainNode;private previousLoad=0;private previousGear=1;private shiftUntil=0;private readonly v8=new URLSearchParams(location.search).get('audioEngine')==='v8';private wind?:Band;private noise?:AudioBuffer;private lastImpact=-1;private cut=false;private nextPop=0;onBackfire?:()=>void;
 unlock(){
 if(this.ctx){void this.ctx.resume().catch(()=>{});return;}
 try{
 const c=this.ctx=new AudioContext(),master=this.master=c.createGain();master.gain.value=this.muted?0:.65;
 const compressor=c.createDynamicsCompressor();compressor.threshold.value=-3;compressor.knee.value=3;compressor.ratio.value=12;compressor.attack.value=.005;compressor.release.value=.15;master.connect(compressor).connect(c.destination);
 const motorGain=this.motorGain=c.createGain(),filter=this.motorFilter=c.createBiquadFilter();motorGain.gain.value=0;filter.type='lowpass';filter.frequency.value=16000;filter.Q.value=.55;filter.connect(motorGain).connect(master);
 const osc=this.fallback=c.createOscillator(),fg=this.fallbackGain=c.createGain();const real=new Float32Array(13),imag=new Float32Array(13);for(let i=1;i<13;i++)imag[i]=Math.exp(-i*.19)/Math.sqrt(i);osc.setPeriodicWave(c.createPeriodicWave(real,imag));osc.frequency.value=30;fg.gain.value=1;osc.connect(fg).connect(filter);osc.start();
 if(c.audioWorklet)void c.audioWorklet.addModule(import.meta.env.BASE_URL+(this.v8?'synthesis/motor-v8.js?v=8.2':'synthesis/motor.js?v=7.2')).then(()=>{const node=new AudioWorkletNode(c,this.v8?'crimed-motor-v8':'crimed-motor',{numberOfInputs:0,numberOfOutputs:this.v8?4:1,outputChannelCount:this.v8?[2,1,1,1]:[2],processorOptions:{id:this.profile.id,cylinders:this.profile.cylinders,tone:this.profile.tone,exhaust:this.profile.exhaust,rotary:this.profile.id==='rx7',maxRpm:engineProfile(this.profile.id).redline}});if(this.v8){for(let i=1;i<=3;i++){const eq=c.createBiquadFilter(),g=c.createGain();eq.type='lowpass';eq.frequency.value=6500;g.gain.value=0;node.connect(eq,i);eq.connect(g).connect(filter);this.engineBuses.push(g);this.engineBusFilters.push(eq);}}else node.connect(filter);this.motor=node;fg.gain.setTargetAtTime(0,c.currentTime,.03);}).catch(()=>{});
 const noise=this.noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const src=c.createBufferSource();src.buffer=noise;src.loop=true;src.start();
 const band=(hz:number,q:number):Band=>{const filter=c.createBiquadFilter(),gain=c.createGain();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;gain.gain.value=0;src.connect(filter).connect(gain).connect(master);return {filter,gain};};
 this.roll=band(340,.65);this.wind=band(520,.5);
 if(this.v8){this.tire=band(1800,1.8);this.roadHigh=band(950,.7);const whine=this.gearWhine=c.createOscillator(),wg=this.gearGain=c.createGain();whine.type='triangle';wg.gain.value=0;whine.connect(wg).connect(master);whine.start();const delay=c.createDelay(.3),wet=this.tunnelGain=c.createGain(),feedback=c.createGain(),lp=c.createBiquadFilter();delay.delayTime.value=.085;feedback.gain.value=.28;lp.type='lowpass';lp.frequency.value=2400;wet.gain.value=0;master.connect(delay);delay.connect(lp).connect(feedback).connect(delay);lp.connect(wet).connect(compressor);}

 void c.resume().catch(()=>{});
 }catch{this.muted=true;}
 }
 toggle(){this.muted=!this.muted;if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:.65,this.ctx.currentTime,.035);}
 private burst(duration:number,hz:number,volume:number,q=.8){const c=this.ctx;if(!c||!this.master||!this.noise||c.state!=='running')return;const t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+duration);s.connect(f).connect(g).connect(this.master);s.start(t,Math.random());s.stop(t+duration+.01);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
 impact(speed:number){if(!this.ctx||speed<1.5||this.ctx.currentTime-this.lastImpact<.12)return;this.lastImpact=this.ctx.currentTime;const v=impactLevel(speed);this.burst(.32,115,.95*v);this.burst(.17,850,.8*v);this.burst(.09,2700,.45*v,2);}
 update(p:VehiclePhysics,throttle:number,_surface:SurfaceSample,active:boolean,mode=1,tunnel=false){
 const c=this.ctx;if(!c)return;const t=c.currentTime,rpm=p.drivetrain.rpm,speed=Math.hypot(p.state.vx,p.state.vz),load=unit(throttle);if(this.v8&&p.drivetrain.gear!==this.previousGear){this.previousGear=p.drivetrain.gear;this.shiftUntil=t+.16;if(active)this.burst(.055,680,.075,1.3);}const engineLoad=this.v8&&t<this.shiftUntil?load*.12:load;this.cut=limiterActive(rpm,load,this.cut,engineProfile(this.profile.id).redline);if(active&&this.cut&&c.state==='running'&&t>=this.nextPop){this.nextPop=t+.13+Math.random()*.09;this.burst(.085,260,.55,1);this.burst(.045,1300,.24,1.1);this.onBackfire?.();}
 const param=(a:AudioParam|undefined,v:number,tau=.055)=>a?.setTargetAtTime(v,t,tau);
 const gain=(g:GainNode|undefined,v:number)=>param(g?.gain,active?v:0,.065);
 param((this.motor?.parameters as unknown as Map<string,AudioParam>|undefined)?.get('rpm'),rpm,.035);param((this.motor?.parameters as unknown as ReadonlyMap<string,AudioParam>|undefined)?.get('load'),engineLoad);param((this.motor?.parameters as unknown as ReadonlyMap<string,AudioParam>|undefined)?.get('cut'),this.cut?1:0,.008);
 param(this.fallback?.frequency,rpm*this.profile.cylinders/120,.035);param(this.motorFilter?.frequency,this.v8?12000:mode===0?4200:6500);if(this.v8){const cabin=mode===0;const weights=cabin?[.65,.85,1]:[1,.65,.7];const hz=cabin?[1700,3200,4200]:[6500,8500,7500];this.engineBuses.forEach((g,i)=>param(g.gain,weights[i]));this.engineBusFilters.forEach((f,i)=>param(f.frequency,hz[i]));}gain(this.motorGain,(.25+.35*load)*(this.cut&&!this.motor? .75:1));
 if(this.v8){const slip=Math.max(...Object.values(p.wheels).map(w=>Math.abs(w.slip)+Math.abs(w.slipAngle)));gain(this.tire?.gain,unit(slip*.8)*unit(speed/8)*.16);gain(this.roadHigh?.gain,unit(speed/35)*(.06+.08*_surface.roughness));param(this.tire?.filter.frequency,1000+unit(slip)*1600);param(this.gearWhine?.frequency,Math.max(40,speed*18+p.drivetrain.gear*12));gain(this.gearGain,unit(speed/25)*(.008+.012*load));param(this.tunnelGain?.gain,tunnel?.34:0,.35);if(active&&this.previousLoad>.65&&load<.2&&rpm>2800&&['240sx','180sx','s15','rx7','r34'].includes(this.profile.id))this.burst(.19,1900,.14,.7);this.previousLoad=load;}
 gain(this.roll?.gain,unit(speed/30)*.22);gain(this.wind?.gain,this.v8?unit(speed/40)**1.5*.155:.035+unit(speed/40)*.12);
 }
}
