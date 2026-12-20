export class KeyboardInput {
 private keys=new Set<string>(); private reset=false;
 constructor(){
  const allowed=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyR'];
  window.addEventListener('keydown',e=>{if(allowed.includes(e.code)){e.preventDefault();this.keys.add(e.code);if(e.code==='KeyR'&&!e.repeat)this.reset=true;}});
  window.addEventListener('keyup',e=>this.keys.delete(e.code));
  window.addEventListener('blur',()=>this.keys.clear());
 }
 read(){const k=(...s:string[])=>s.some(x=>this.keys.has(x))?1:0;
 return {throttle:k('KeyW','ArrowUp'),brake:k('KeyS','ArrowDown'),steer:k('KeyA','ArrowLeft')-k('KeyD','ArrowRight'),handbrake:k('Space')};}
 consumeReset(){const r=this.reset;this.reset=false;return r;}
}
