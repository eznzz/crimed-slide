export class KeyboardInput {
 private keys=new Set<string>(); private reset=false;private shift=0;
 constructor(){
  const allowed=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyR','ShiftLeft','ShiftRight','ControlLeft','ControlRight'];
  window.addEventListener('keydown',e=>{if(allowed.includes(e.code)){e.preventDefault();this.keys.add(e.code);if(e.code==='KeyR'&&!e.repeat)this.reset=true;if(!e.repeat&&e.code.startsWith('Shift'))this.shift=1;if(!e.repeat&&e.code.startsWith('Control'))this.shift=-1;}});
  window.addEventListener('keyup',e=>this.keys.delete(e.code));
  window.addEventListener('blur',()=>this.keys.clear());
 }
 read(){const k=(...s:string[])=>s.some(x=>this.keys.has(x))?1:0;
 const shift=this.shift;this.shift=0;return {shift,throttle:k('KeyW','ArrowUp'),brake:k('KeyS','ArrowDown'),steer:k('KeyA','ArrowLeft')-k('KeyD','ArrowRight'),handbrake:k('Space')};}
 consumeReset(){const r=this.reset;this.reset=false;return r;}
}
