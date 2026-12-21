export const fields=[
 ['power','Engine torque multiplier',.5,1.8,.05,1],
 ['grip','Tire grip multiplier',.5,1.5,.05,1],
 ['steering','Steering angle multiplier',.6,1.35,.05,1],
 ['steerRate','Steering speed multiplier',.5,2,.05,1],
 ['spring','Spring rate N/m',18000,65000,500,35200],
 ['damper','Damper rate N s/m',1500,6500,50,3570],
 ['brake','Brake torque multiplier',.5,1.5,.05,1],
 ['handbrake','Handbrake torque Nm',800,3000,50,1800],
 ['finalDrive','Final drive ratio',3,5.5,.01,4.08],
 ['upshift','Upshift RPM',4500,7200,100,6800],
 ['downshift','Downshift RPM',1200,3500,100,2300],
 ['lsd','LSD coupling',5,35,1,18]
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
