import {perspective,tireAudio,environmentImpulse,acousticZones,directionalRadiation} from './SpatialAudio';
import {engineProfile} from '../vehicle/EngineProfile';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
import {unit,limiterActive} from './Synthesis';
import {selectCar,type CarProfile} from '../vehicle/CarCatalog';
type Band={filter:BiquadFilterNode;gain:GainNode};
export class DrivingAudio{
 constructor(private profile:CarProfile=selectCar(null)){}
 muted=false;private ctx?:AudioContext;private master?:GainNode;private outputMeter?:AnalyserNode;private outputMeterRight?:AnalyserNode;private outputSamples?:Float32Array<ArrayBuffer>;private outputSamplesRight?:Float32Array<ArrayBuffer>;private outputCompressor?:DynamicsCompressorNode;private motor?:AudioWorkletNode;private fallback?:OscillatorNode;private motorGain?:GainNode;private fallbackGain?:GainNode;private motorFilter?:BiquadFilterNode;private engineBuses:GainNode[]=[];private engineBusFilters:BiquadFilterNode[]=[];private roll?:Band;private tires:{band:Band;pan:StereoPannerNode}[]=[];private enginePans:StereoPannerNode[]=[];private spatialPans:PannerNode[]=[];private radiation=directionalRadiation(0,0);private readonly spatial=new URLSearchParams(location.search).get('spatialAudio')==='1';private spray?:Band;private roadHigh?:Band;private tunnelGain?:GainNode;private tunnelSend?:GainNode;private wallSend?:GainNode;private overpassSend?:GainNode;private popBus?:GainNode;private previousLoad=0;private previousGear=1;private shiftUntil=0;private get v8(){return false;}private wind?:Band;private noise?:AudioBuffer;private cut=false;private nextPop=0;private launchActive=false;private exhaustCharge=0;private overrunUntil=0;private lastAudioTime=0;private lastThrottle=0;private get customExhaust(){return this.profile.file.includes('/custom/');}onBackfire?:()=>void;
 unlock(){
 if(this.ctx){void this.ctx.resume().catch(()=>{});return;}
 try{
 const c=this.ctx=new AudioContext(),master=this.master=c.createGain();master.gain.value=this.muted?0:.85;
 const compressor=c.createDynamicsCompressor();compressor.threshold.value=-4;compressor.knee.value=8;compressor.ratio.value=5;compressor.attack.value=.005;compressor.release.value=.15;master.connect(compressor);const meter=this.outputMeter=c.createAnalyser();meter.fftSize=4096;this.outputSamples=new Float32Array(meter.fftSize);this.outputCompressor=compressor;const right=this.outputMeterRight=c.createAnalyser();right.fftSize=4096;this.outputSamplesRight=new Float32Array(right.fftSize);const split=c.createChannelSplitter(2);compressor.connect(c.destination);compressor.connect(split);split.connect(meter,0);split.connect(right,1);
 const motorGain=this.motorGain=c.createGain(),filter=this.motorFilter=c.createBiquadFilter();motorGain.gain.value=0;filter.type='lowpass';filter.frequency.value=16000;filter.Q.value=.55;filter.connect(motorGain).connect(master);
 const osc=this.fallback=c.createOscillator(),fg=this.fallbackGain=c.createGain();const real=new Float32Array(13),imag=new Float32Array(13);for(let i=1;i<13;i++)imag[i]=Math.exp(-i*.19)/Math.sqrt(i);osc.setPeriodicWave(c.createPeriodicWave(real,imag));osc.frequency.value=30;fg.gain.value=1;osc.connect(fg).connect(filter);osc.start();
 if(c.audioWorklet)void c.audioWorklet.addModule(import.meta.env.BASE_URL+(this.v8?'synthesis/motor-v8.js?v=8.2':'synthesis/motor.js?v=7.2')).then(()=>{const node=new AudioWorkletNode(c,this.v8?'crimed-motor-v8':'crimed-motor',{numberOfInputs:0,numberOfOutputs:this.v8?4:1,outputChannelCount:this.v8?[2,1,1,1]:[2],processorOptions:{id:this.profile.id,cylinders:this.profile.cylinders,tone:this.profile.tone,exhaust:this.profile.exhaust,rotary:this.profile.id==='rx7',maxRpm:engineProfile(this.profile.id).redline}});if(this.v8){for(let i=1;i<=3;i++){const eq=c.createBiquadFilter(),g=c.createGain();eq.type='lowpass';eq.frequency.value=6500;g.gain.value=0;node.connect(eq,i);const pan=c.createStereoPanner();eq.connect(g).connect(pan).connect(filter);this.enginePans.push(pan);this.engineBuses.push(g);this.engineBusFilters.push(eq);}}else node.connect(filter);this.motor=node;fg.gain.setTargetAtTime(0,c.currentTime,.03);}).catch(()=>{});
 const noise=this.noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const src=c.createBufferSource();src.buffer=noise;src.loop=true;src.start();
 const band=(hz:number,q:number):Band=>{const filter=c.createBiquadFilter(),gain=c.createGain();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;gain.gain.value=0;src.connect(filter).connect(gain).connect(master);return {filter,gain};};
 this.roll=band(340,.65);this.wind=band(520,.5);
 if(this.v8){for(let i=0;i<4;i++){const filter=c.createBiquadFilter(),gain=c.createGain(),pan=c.createStereoPanner();filter.type='bandpass';filter.frequency.value=1800;filter.Q.value=1.8;gain.gain.value=0;src.connect(filter).connect(gain).connect(pan).connect(master);this.tires.push({band:{filter,gain},pan});}this.spray=band(2800,.65);this.roadHigh=band(950,.7);}
 {const conv=c.createConvolver(),wet=this.tunnelGain=c.createGain(),lp=c.createBiquadFilter(),imp=environmentImpulse(c.sampleRate,'tunnel'),buffer=c.createBuffer(2,imp[0].length,c.sampleRate);buffer.getChannelData(0).set(imp[0]);buffer.getChannelData(1).set(imp[1]);conv.normalize=false;conv.buffer=buffer;lp.type='lowpass';lp.frequency.value=acousticZones.tunnel.hz;wet.gain.value=0;const send=this.tunnelSend=c.createGain();send.gain.value=0;master.connect(send).connect(conv).connect(lp).connect(wet).connect(compressor);const wallConv=c.createConvolver(),wallLP=c.createBiquadFilter(),wallIR=environmentImpulse(c.sampleRate,'wall'),wallBuffer=c.createBuffer(2,wallIR[0].length,c.sampleRate);wallBuffer.getChannelData(0).set(wallIR[0]);wallBuffer.getChannelData(1).set(wallIR[1]);wallConv.normalize=false;wallConv.buffer=wallBuffer;wallLP.type='lowpass';wallLP.frequency.value=acousticZones.wall.hz;const wallSend=this.wallSend=c.createGain();wallSend.gain.value=0;master.connect(wallSend).connect(wallConv).connect(wallLP).connect(compressor);const bridgeConv=c.createConvolver(),bridgeLP=c.createBiquadFilter(),bridgeIR=environmentImpulse(c.sampleRate,'overpass'),bridgeBuffer=c.createBuffer(2,bridgeIR[0].length,c.sampleRate);bridgeBuffer.getChannelData(0).set(bridgeIR[0]);bridgeBuffer.getChannelData(1).set(bridgeIR[1]);bridgeConv.normalize=false;bridgeConv.buffer=bridgeBuffer;bridgeLP.type='lowpass';bridgeLP.frequency.value=acousticZones.overpass.hz;const bridgeSend=this.overpassSend=c.createGain();bridgeSend.gain.value=0;master.connect(bridgeSend).connect(bridgeConv).connect(bridgeLP).connect(compressor);const pop=this.popBus=c.createGain();pop.gain.value=1;pop.connect(master);}

 void c.resume().catch(()=>{});
 }catch{this.muted=true;}
 }
 readOutputLevel(){const meter=this.outputMeter,samples=this.outputSamples;if(!meter||!samples)return null;meter.getFloatTimeDomainData(samples);const right=this.outputSamplesRight;this.outputMeterRight?.getFloatTimeDomainData(right!);let energy=0,peak=0;for(let i=0;i<samples.length;i++){const l=samples[i],r=right?.[i]??l;energy+=(l*l+r*r)*.5;peak=Math.max(peak,Math.abs(l),Math.abs(r));}const db=(v:number)=>20*Math.log10(Math.max(1e-8,v));return {rmsDbFS:db(Math.sqrt(energy/samples.length)),peakDbFS:db(peak),compressionDb:this.outputCompressor?.reduction??0,windowMs:1000*samples.length/(this.ctx?.sampleRate??48000)};}
 updateSpatial(camera:{position:{x:number;y:number;z:number};quaternion:{x:number;y:number;z:number;w:number}},car:{position:{x:number;y:number;z:number};quaternion:{x:number;y:number;z:number;w:number}}){
 const c=this.ctx;if(!c||!this.spatialPans.length)return;
 const rotate=(x:number,y:number,z:number,q:typeof car.quaternion)=>{
  const a=2*(q.y*z-q.z*y),b=2*(q.z*x-q.x*z),d=2*(q.x*y-q.y*x);
  return [x+q.w*a+q.y*d-q.z*b,y+q.w*b+q.z*a-q.x*d,z+q.w*d+q.x*b-q.y*a];
 };
 const t=c.currentTime,set=(p:AudioParam,v:number)=>p.setTargetAtTime(v,t,.035);
 const f=rotate(0,0,-1,camera.quaternion),u=rotate(0,1,0,camera.quaternion),l=c.listener;
 // Listener-relative coordinates avoid large world coordinates on endless roads.
 set(l.positionX,0);set(l.positionY,0);set(l.positionZ,0);
 [l.forwardX,l.forwardY,l.forwardZ,l.upX,l.upY,l.upZ].forEach((p,i)=>set(p,[...f,...u][i]));
 const offsets=[[.35,.25,this.profile.length*.46],[.25,.55,-this.profile.length*.30],[0,.55,-this.profile.length*.30]];
 const rear=rotate(0,0,1,car.quaternion);
 const delta=[camera.position.x-car.position.x,camera.position.y-car.position.y,camera.position.z-car.position.z],distance=Math.max(.01,Math.hypot(...delta)),up=rotate(0,1,0,car.quaternion);
 this.radiation=directionalRadiation(delta.reduce((sum,v,i)=>sum+v*rear[i],0)/distance,delta.reduce((sum,v,i)=>sum+v*up[i],0)/distance);
 this.spatialPans.forEach((p,i)=>{const v=rotate(...offsets[i] as [number,number,number],car.quaternion);
 [p.positionX,p.positionY,p.positionZ].forEach((a,j)=>set(a,v[j]+[car.position.x-camera.position.x,car.position.y-camera.position.y,car.position.z-camera.position.z][j]));
 [p.orientationX,p.orientationY,p.orientationZ].forEach((a,j)=>set(a,i===1?-rear[j]:rear[j]));});
 }
 toggle(){this.muted=!this.muted;if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:.85,this.ctx.currentTime,.035);if(this.ctx&&this.tunnelGain)this.tunnelGain.gain.setTargetAtTime(this.muted?0:1.05,this.ctx.currentTime,.035);}
 private launchPop(strength=1){const c=this.ctx;if(!c||!this.master||this.muted||c.state!=='running')return;
 
 const t=c.currentTime,n=Math.ceil(c.sampleRate*.24),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
 let low=0,body=0;const pitch=.9+Math.random()*.2;
 for(let i=0;i<n;i++){const x=i/c.sampleRate,noise=Math.random()*2-1;low+=(noise-low)*(1-Math.exp(-2*Math.PI*1800/c.sampleRate));body+=(low-body)*(1-Math.exp(-2*Math.PI*230/c.sampleRate));
 const boom=(.72*Math.sin(2*Math.PI*85*pitch*x)+.24*Math.sin(2*Math.PI*157*pitch*x)+.12*Math.sin(2*Math.PI*285*pitch*x))*Math.exp(-x*24);
 const crack=.95*(low-body)*Math.exp(-x*75)+.24*(noise-low)*Math.exp(-x*180);
 d[i]=Math.tanh((boom+crack)*1.5)*Math.min(1,x/.0007)*Math.min(1,(.24-x)/.02);}
 const src=c.createBufferSource(),g=c.createGain();src.buffer=b;g.gain.value=.42*this.profile.exhaust*strength;src.connect(g);g.connect(this.popBus??this.master);src.onended=()=>{src.disconnect();g.disconnect();};src.start(t);}
 private burst(duration:number,hz:number,volume:number,q=.8){const c=this.ctx;if(!c||!this.master||!this.noise||c.state!=='running')return;const t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+duration);s.connect(f).connect(g).connect(this.master);s.start(t,Math.random());s.stop(t+duration+.01);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
 impact(_speed:number){}
 update(p:VehiclePhysics,throttle:number,_surface:SurfaceSample,active:boolean,mode=1,tunnel:boolean|number=false,wall=0,overpass=0){
 const c=this.ctx;if(!c)return;const t=c.currentTime,rpm=p.drivetrain.rpm,speed=Math.hypot(p.state.vx,p.state.vz),load=unit(throttle);if((this.v8)&&p.drivetrain.gear!==this.previousGear){this.previousGear=p.drivetrain.gear;this.shiftUntil=t+.16;}const shifting=(this.v8)&&t<this.shiftUntil;const engineLoad=shifting?load*.12:load;this.cut=limiterActive(rpm,load,this.cut,engineProfile(this.profile.id).redline);const redline=engineProfile(this.profile.id).redline;this.launchActive=this.customExhaust&&active&&speed<.5&&load>.85&&rpm>=redline-250;const elapsed=Math.max(0,Math.min(.1,t-this.lastAudioTime));this.lastAudioTime=t;
 if(this.customExhaust&&active){
  const hot=speed>3&&rpm>redline*.72&&load>.55;
  if(hot)this.exhaustCharge=Math.min(1,this.exhaustCharge+elapsed/3);
  else this.exhaustCharge=Math.max(0,this.exhaustCharge-elapsed/5);
  if(this.lastThrottle>.55&&load<.18&&rpm>redline*.55&&speed>3&&this.exhaustCharge>.55)this.overrunUntil=t+.25+1.1*this.exhaustCharge;
  if(load>.25||rpm<redline*.4||speed<1)this.overrunUntil=0;
 }else{this.exhaustCharge=0;this.overrunUntil=0;}
 this.lastThrottle=load;
 const overrun=t<this.overrunUntil;
 if(this.customExhaust&&active&&!this.muted&&(this.launchActive||this.cut||overrun)&&c.state==='running'&&t>=this.nextPop){this.nextPop=t+(this.launchActive?.085:overrun?.12:.15)+Math.random()*(overrun?.16:.045);this.launchPop(overrun?Math.max(.25,Math.min(1,(this.overrunUntil-t)*.85)):1);this.onBackfire?.();}
 const param=(a:AudioParam|undefined,v:number,tau=.055)=>a?.setTargetAtTime(v,t,tau);
 const gain=(g:GainNode|undefined,v:number)=>param(g?.gain,active?v:0,.065);
 // Disable synthetic continuous road/air noise during engine evaluation.
 const roadGain=(g:GainNode|undefined,_v:number)=>param(g?.gain,0,.065);
 param((this.motor?.parameters as unknown as Map<string,AudioParam>|undefined)?.get('rpm'),rpm,.035);param((this.motor?.parameters as unknown as ReadonlyMap<string,AudioParam>|undefined)?.get('load'),engineLoad);param((this.motor?.parameters as unknown as ReadonlyMap<string,AudioParam>|undefined)?.get('cut'),this.cut||(false)?1:0,.008);
 param(this.fallback?.frequency,rpm*this.profile.cylinders/120,.035);param(this.motorFilter?.frequency,(this.v8)?12000:mode===0?4200:6500);if(this.v8){const {weights,hz,pan}=perspective(mode);this.enginePans.forEach((g,i)=>param(g.pan,([-.12,.15,0][i])*pan));this.engineBuses.forEach((g,i)=>param(g.gain,this.spatialPans.length?[2.2,.20,1.35][i]*this.radiation.gain[i]:mode===4?[1.25,.45,1.5][i]:[2.2,.20,1.15][i]*weights[i]));this.engineBusFilters.forEach((f,i)=>param(f.frequency,this.spatialPans.length?this.radiation.hz[i]:mode===4?[2200,12000,11000][i]:hz[i]));}gain(this.motorGain,(1.15+.55*load)*(this.cut&&!this.motor? .75:1));
 if(this.v8){Object.entries(p.wheels).forEach(([id,w],i)=>{const channel=this.tires[i];if(!channel)return;const v=tireAudio(w.slip,w.slipAngle,w.load,speed,_surface.wetness);roadGain(channel.band.gain,v.gain);param(channel.band.filter.frequency,v.hz);param(channel.pan.pan,(id.endsWith('L')?-.65:.65)*perspective(mode).pan);});roadGain(this.spray?.gain,unit(speed/35)*_surface.wetness*.09);roadGain(this.roadHigh?.gain,unit(speed/35)*(.06+.08*_surface.roughness));if(active&&this.previousLoad>.65&&load<.2&&rpm>2800&&['240sx','180sx','s15','rx7','r34'].includes(this.profile.id))this.burst(.19,1900,.14,.7);this.previousLoad=load;}
 param(this.tunnelSend?.gain,active&&!this.muted?unit(Number(tunnel)):0,.12);param(this.wallSend?.gain,active&&!this.muted?acousticZones.wall.wet*unit(wall)*(1-unit(Number(tunnel))):0,.12);param(this.overpassSend?.gain,active&&!this.muted?acousticZones.overpass.wet*unit(overpass)*(1-unit(Number(tunnel))):0,.12);param(this.tunnelGain?.gain,this.muted?0:1.05,.035);
 roadGain(this.roll?.gain,unit(speed/30)*.22);roadGain(this.wind?.gain,(this.v8)?unit(speed/40)**1.5*.155:.035+unit(speed/40)*.12);
 }
}
