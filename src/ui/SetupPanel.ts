import {engineProfile,output,maxPowerScale,limitedPowerScale} from '../vehicle/EngineProfile';
import {fields,defaults,parseSetup,serializeSetup,type Setup} from '../vehicle/Setup';
export function setupPanel(app:HTMLElement,car:string,setup:Setup){
 const panel=document.createElement('section');panel.className='setup-panel';panel.hidden=true;
 const title=document.createElement('h2');title.textContent='LIVE VEHICLE SETUP / '+car.toUpperCase();panel.append(title);
 const status=document.createElement('p');status.textContent='Changes apply immediately. Park before editing.';
 const power=document.createElement('p');panel.append(power);const profile=engineProfile(car),base=output(profile);const updatePower=()=>{power.textContent='Estimated engine output: '+Math.round(base.ps*setup.power)+' PS / '+Math.round(base.nm*setup.power)+' Nm (estimated crank output)';};
 const controls=new Map<string,HTMLInputElement>();
 const refresh=()=>{setup.power=limitedPowerScale(profile,setup.power);for(const [key,input] of controls){input.value=String(setup[key as keyof Setup]);input.nextElementSibling!.textContent=input.value;}updatePower();};
 for(const [key,label,min,max,step] of fields){const row=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');row.textContent=label;input.type='range';input.min=String(min);input.max=String(key==='power'?maxPowerScale(profile):max);input.step=key==='power'?'any':String(step);input.addEventListener('input',()=>{setup[key]=key==='power'?limitedPowerScale(profile,Number(input.value)):Number(input.value);out.textContent=input.value;updatePower();});row.append(input,out);panel.append(row);controls.set(key,input);}
 const button=(label:string,action:()=>void)=>{const b=document.createElement('button');b.textContent=label;b.onclick=action;panel.append(b);};
 const storage='crimed-setup-v1-'+car;
 button('SAVE LOCAL',()=>{try{localStorage.setItem(storage,serializeSetup(car,setup));status.textContent='Saved locally';}catch{status.textContent='Local storage unavailable';}});
 button('EXPORT JSON',()=>{const url=URL.createObjectURL(new Blob([serializeSetup(car,setup)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='crimed-'+car+'-setup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;panel.append(file);
 button('IMPORT JSON',()=>file.click());file.onchange=async()=>{try{const f=file.files?.[0];if(!f)return;if(f.size>65536)throw new Error('File too large');Object.assign(setup,parseSetup(JSON.parse(await f.text()),car));refresh();status.textContent='Imported';}catch(e){status.textContent=String(e);}finally{file.value='';}};
 button('RESET DEFAULTS',()=>{Object.assign(setup,defaults());refresh();status.textContent='Defaults restored';});
 button('CLOSE',()=>{panel.hidden=true;});panel.append(status);app.append(panel);
 try{const saved=localStorage.getItem(storage);if(saved)Object.assign(setup,parseSetup(JSON.parse(saved),car));}catch{status.textContent='Saved setup invalid or unavailable';}refresh();
 const toggle=()=>{panel.hidden=!panel.hidden;};window.addEventListener('keydown',e=>{if(e.code==='F2'&&!e.repeat){e.preventDefault();toggle();}});const open=document.createElement('button');open.className='setup-open';open.textContent='SETUP / F2';open.onclick=toggle;app.append(open);return panel;
}
