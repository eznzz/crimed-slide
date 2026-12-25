// Avoid redundant automation events without changing target values.
const targets=new WeakMap<AudioParam,number>();
export function targetAudio(param:AudioParam,value:number,time:number,constant:number){if(targets.get(param)===value)return;targets.set(param,value);param.setTargetAtTime(value,time,constant);}
