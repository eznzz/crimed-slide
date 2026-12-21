import * as T from 'three';
export function nightSky():T.Texture{
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const c=canvas.getContext('2d')!;
 const g=c.createLinearGradient(0,0,0,512);g.addColorStop(0,'#030713');g.addColorStop(.35,'#0b172b');g.addColorStop(.5,'#263448');g.addColorStop(.65,'#111722');g.addColorStop(1,'#080b12');c.fillStyle=g;c.fillRect(0,0,1024,512);
 let seed=87;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<420;i++){const x=rnd()*1024,y=rnd()*190;c.fillStyle='rgba(190,210,240,'+(.08+rnd()*.45)+')';c.fillRect(x,y,.5+rnd(),.5+rnd());}
 for(let i=0;i<90;i++){const x=rnd()*1024,y=95+rnd()*145,r=20+rnd()*70;for(const dx of [-1024,0,1024]){const cloud=c.createRadialGradient(x+dx,y,0,x+dx,y,r);cloud.addColorStop(0,'rgba(82,96,120,.045)');cloud.addColorStop(1,'rgba(82,96,120,0)');c.fillStyle=cloud;c.fillRect(x+dx-r,y-r,r*2,r*2);}}
 const texture=new T.CanvasTexture(canvas);texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.SRGBColorSpace;return texture;
}
