export const fields=[
 ['power','Engine power / torque multiplier',.25,20,.05,1],
 ['grip','Tire grip multiplier',.25,2.5,.05,1],
 ['steering','Steering angle multiplier',.35,1.8,.05,1],
 ['steerRate','Steering speed multiplier',.25,4,.05,1],
 ['spring','Spring rate N/m',8000,120000,100,85000],
 ['damper','Damper rate N s/m',500,15000,10,11000],
 ['brake','Brake torque multiplier',.5,1.5,.05,1],
 ['handbrake','Handbrake torque Nm',200,8000,50,1800],
 ['finalDrive','Final drive ratio',2,7,.01,4.08],
 ['upshift','Upshift RPM',3000,9000,100,6800],
 ['downshift','Downshift RPM',900,4400,100,2300],
 ['lsd','LSD coupling',0,100,1,18]
] as const;
export type SetupKey=typeof fields[number][0];
export type Setup=Record<SetupKey,number>;
export function defaults():Setup{return Object.fromEntries(fields.map(f=>[f[0],f[5]])) as Setup;}
export function parseSetup(raw:unknown,car:string):Setup{
 if(!raw||typeof raw!=='object')throw new Error('Invalid setup');
 const doc=raw as {version?:unknown;car?:unknown;settings?:Record<string,unknown>};
 if(doc.version!==1||doc.car!==car||!doc.settings)throw new Error('Wrong schema or vehicle');
 const out=defaults();for(const [key,,min,max] of fields){const v=doc.settings[key];if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new Error('Invalid '+key);out[key]=v;}return out;
}
export function serializeSetup(car:string,settings:Setup){return JSON.stringify({version:1,car,settings},null,2);}
