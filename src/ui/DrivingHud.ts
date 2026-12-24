import type {VehiclePhysics} from '../physics/VehiclePhysics';
export class DrivingHud{
 private root=document.createElement('section');
 constructor(parent:HTMLElement){
  this.root.className='driving-hud';this.root.hidden=true;
  const digits=(key:string,count:number)=>'<span class="digital-number" data-digital="'+key+'" aria-hidden="true">'+Array.from({length:count},()=>'<i class="digital-digit">'+Array.from({length:7},(_,i)=>'<b class="seg s'+i+'"></b>').join('')+'</i>').join('')+'</span><span class="hud-readable" data-'+key+'></span>';
  this.root.innerHTML='<div class="hud-meta"><div class="hud-top"><span>NIHONGO RUSH</span><span data-camera></span></div><div class="hud-foot"><span>SLIP <span data-slip>0°</span></span><span data-audio></span></div><div class="hud-foot" data-perf></div><div class="hud-controls">WASD · SPACE · SHIFT + / CTRL − · R RECOVER · C CAMERA · M SOUND · T RIG · L LIGHTS</div></div><div class="hud-instruments"><div class="hud-speed">'+digits('speed',3)+'<small>KM/H</small></div><div class="hud-gear">'+digits('gear',2)+'<small>GEAR</small></div><div class="hud-tach"><div class="hud-rpm">'+digits('rpm',5)+'<small>RPM</small></div><div class="rpm-track"><div class="rpm-fill"></div></div></div></div>';
  parent.append(this.root);
 }
 performance(fps:number,calls:number,triangles:number,scale:number,economy:boolean,low:number,p95:number,textures:number,geometries:number){this.set('perf',Math.round(fps)+' FPS · '+calls+' calls · '+Math.round(triangles/1000)+'k tris · '+Math.round(scale*100)+'% res · '+(economy?'ECO':'FULL')+' · 1% '+Math.round(low)+' · P95 '+p95.toFixed(1)+'ms · '+textures+' tex · '+geometries+' geo');}
 show(){this.root.hidden=false;}
 private set(key:string,value:string){this.root.querySelector('[data-'+key+']')!.textContent=value;const digits=this.root.querySelectorAll<HTMLElement>('[data-digital="'+key+'"] .digital-digit');const masks=[63,6,91,79,102,109,125,7,127,111];const str=(key==='gear'?value:value.replace(/[^0-9]/g,'')).padStart(digits.length,' ');digits.forEach((d,i)=>{const mask=str[i]===' '?0:str[i]==='D'?94:str[i]==='R'?80:masks[Number(str[i])]??0;Array.from(d.children).forEach((seg,j)=>seg.classList.toggle('on',!!(mask&(1<<j))));});}
 update(p:VehiclePhysics,mode:number,muted:boolean){
  const q=p.state,c=Math.cos(q.yaw),n=Math.sin(q.yaw),speed=Math.hypot(q.vx,q.vz);
  const slip=speed<.5?0:Math.atan2(-c*q.vx+n*q.vz,Math.max(.1,Math.abs(-n*q.vx-c*q.vz)))*180/Math.PI;
  this.set('speed',Math.round(speed*3.6).toString().padStart(3,'0'));this.set('gear',p.reversing?'R':(p.drivetrain.manual?'':'D')+String(p.drivetrain.gear));this.set('slip',slip.toFixed(0)+'°');
  this.set('rpm',Math.round(p.drivetrain.rpm)+' RPM');this.set('camera',['BUMPER','CHASE FAR','CHASE NEAR','ACTION','HOOD'][mode]);this.set('audio',muted?'SOUND OFF':'SOUND ON');
  const bar=this.root.querySelector<HTMLElement>('.rpm-fill')!;bar.style.width=Math.min(100,p.drivetrain.rpm/7600*100)+'%';bar.classList.toggle('red',p.drivetrain.rpm>6900);
 }
}
