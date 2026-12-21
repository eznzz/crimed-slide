import type {VehiclePhysics} from '../physics/VehiclePhysics';
export class DrivingHud{
 private root=document.createElement('section');
 constructor(parent:HTMLElement){
  this.root.className='driving-hud';this.root.hidden=true;
  this.root.innerHTML='<div class="hud-top"><span>CRIMED SLIDE</span><span data-camera></span></div><div class="hud-values"><div><strong data-speed>000</strong><small>KM/H</small></div><div><strong data-gear>1</strong><small>GEAR</small></div><div><strong data-slip>0°</strong><small>SLIP</small></div></div><div class="rpm-track"><div class="rpm-fill"></div></div><div class="hud-foot"><span data-rpm></span><span data-audio></span></div><div class="hud-foot" data-perf></div><div class="hud-controls">WASD · SPACE · R RESET · C CAMERA · M SOUND · T RIG · Q QUALITY</div>';
  parent.append(this.root);
 }
 performance(fps:number,calls:number,triangles:number,scale:number,economy:boolean,low:number,p95:number,textures:number,geometries:number){this.set('perf',Math.round(fps)+' FPS · '+calls+' calls · '+Math.round(triangles/1000)+'k tris · '+Math.round(scale*100)+'% res · '+(economy?'ECO':'FULL')+' · 1% '+Math.round(low)+' · P95 '+p95.toFixed(1)+'ms · '+textures+' tex · '+geometries+' geo');}
 show(){this.root.hidden=false;}
 private set(key:string,value:string){this.root.querySelector('[data-'+key+']')!.textContent=value;}
 update(p:VehiclePhysics,mode:number,muted:boolean){
  const q=p.state,c=Math.cos(q.yaw),n=Math.sin(q.yaw),speed=Math.hypot(q.vx,q.vz);
  const slip=speed<.5?0:Math.atan2(-c*q.vx+n*q.vz,Math.max(.1,Math.abs(-n*q.vx-c*q.vz)))*180/Math.PI;
  this.set('speed',Math.round(speed*3.6).toString().padStart(3,'0'));this.set('gear',String(p.drivetrain.gear));this.set('slip',slip.toFixed(0)+'°');
  this.set('rpm',Math.round(p.drivetrain.rpm)+' RPM');this.set('camera',['BUMPER','CHASE FAR','CHASE NEAR','ACTION','HOOD'][mode]);this.set('audio',muted?'SOUND OFF':'SOUND ON');
  const bar=this.root.querySelector<HTMLElement>('.rpm-fill')!;bar.style.width=Math.min(100,p.drivetrain.rpm/7600*100)+'%';bar.classList.toggle('red',p.drivetrain.rpm>6900);
 }
}
