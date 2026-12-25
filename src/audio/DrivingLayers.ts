import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';

export const referenceAudioProfile = {
  id: 'stock-s15',
  label: 'Nissan Silvia S15 / SR20 (reference candidate)',
  gain: {engine: 1, road: 0.13, tires: 0.30, environment: 0.12},
  road: {onsetKmh: 8, fullKmh: 125, highpassHz: 120, lowpassHz: 1500},
  skid: {onset: 0.10, full: 0.48, minKmh: 9},
  // Explicit paths: source imports are never published automatically.
  assets: {environment: 'audio/environment/night_city.ogg', skid: 'audio/tires/skid.ogg'},
} as const;

export const clamp01 = (x:number) => Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0;
export function drivingLayersTelemetry(p:VehiclePhysics, surface:SurfaceSample, active:boolean) {
  if (!active) return {road:0, skid:0};
  const speed = Number.isFinite(p.telemetry.speedKmh) ? Math.max(0,p.telemetry.speedKmh) : 0;
  const r=referenceAudioProfile;
  const road = clamp01((speed-r.road.onsetKmh)/(r.road.fullKmh-r.road.onsetKmh))
    * (0.65+0.35*clamp01(surface.roughness)) * (1-0.18*clamp01(surface.wetness));
  const slip = Math.max(0,...Object.values(p.wheels).map(w=>
    Math.max(Number.isFinite(w.slip)?Math.abs(w.slip):0,Number.isFinite(w.slipAngle)?Math.abs(w.slipAngle)*0.65:0)));
  const skid = clamp01((slip-r.skid.onset)/(r.skid.full-r.skid.onset))
    * clamp01(speed/r.skid.minKmh)
    * (1-0.22*clamp01(surface.wetness));
  return {road,skid};
}

export class DrivingLayers {
  private ctx:AudioContext;
  private roadGain:GainNode;
  private skidGain:GainNode;
  private ambienceGain:GainNode;
  private roadSource:AudioBufferSourceNode;
  private skidSource?:AudioBufferSourceNode;
  private ambienceSource?:AudioBufferSourceNode;
  private disposed=false;
  constructor(ctx:AudioContext, destination:AudioNode, baseUrl:string) {
    this.ctx=ctx;
    const r=referenceAudioProfile;
    this.roadGain=ctx.createGain();this.roadGain.gain.value=0;
    this.skidGain=ctx.createGain();this.skidGain.gain.value=0;
    this.ambienceGain=ctx.createGain();this.ambienceGain.gain.value=0;
    this.roadGain.connect(destination);this.skidGain.connect(destination);this.ambienceGain.connect(destination);
    // Stationary, seeded noise loop: playback never restarts with each physics update.
    const length=ctx.sampleRate*2, buffer=ctx.createBuffer(1,length,ctx.sampleRate);
    const samples=buffer.getChannelData(0);let seed=0x5f3759df;
    for(let i=0;i<length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;samples[i]=((seed>>>0)/2147483648-1)*0.5;}
    const source=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter();
    hp.type='highpass';hp.frequency.value=r.road.highpassHz;
    lp.type='lowpass';lp.frequency.value=r.road.lowpassHz;
    source.buffer=buffer;source.loop=true;source.connect(hp).connect(lp).connect(this.roadGain);
    source.start();this.roadSource=source;
    void this.loadLoop(baseUrl+r.assets.environment,this.ambienceGain).then(s=>{this.ambienceSource=s;});
    void this.loadLoop(baseUrl+r.assets.skid,this.skidGain).then(s=>{this.skidSource=s;});
  }
  private async loadLoop(url:string,gain:GainNode):Promise<AudioBufferSourceNode|undefined>{
    try {
      const response=await fetch(url);
      if(!response.ok||this.disposed)return undefined;
      const bytes=await response.arrayBuffer();
      if(this.disposed)return undefined;
      const decoded=await this.ctx.decodeAudioData(bytes);
      if(this.disposed)return undefined;
      const source=this.ctx.createBufferSource();source.buffer=decoded;source.loop=true;source.connect(gain);source.start();
      return source;
    } catch {return undefined;} // Optional media never disables the engine.
  }
  update(p:VehiclePhysics,surface:SurfaceSample,active:boolean){
    if(this.disposed)return;
    const t=this.ctx.currentTime,r=referenceAudioProfile,{road,skid}=drivingLayersTelemetry(p,surface,active);
    this.roadGain.gain.setTargetAtTime(r.gain.road*road,t,.09);
    this.skidGain.gain.setTargetAtTime(r.gain.tires*skid,t,.055);
    this.ambienceGain.gain.setTargetAtTime(active?r.gain.environment:0,t,.3);
  }
  dispose(){
    if(this.disposed)return;this.disposed=true;
    for(const s of [this.roadSource,this.skidSource,this.ambienceSource]){if(!s)continue;try{s.stop();}catch{}s.disconnect();}
    this.roadGain.disconnect();this.skidGain.disconnect();this.ambienceGain.disconnect();
  }
}
