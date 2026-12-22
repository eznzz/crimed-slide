import * as T from 'three';
// Seamless spherical cloud field, baked once; no scenery or artificial sun.
export function nightSky(neutral=false):T.Texture{
 const w=2048,h=1024,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d')!,image=c.createImageData(w,h),d=image.data;
 const smooth=(x:number)=>x*x*(3-2*x);
 function hash(x:number,y:number,z:number){let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
 function noise(x:number,y:number,z:number){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),u=smooth(x-ix),v=smooth(y-iy),t=smooth(z-iz);let sum=0;for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let e=0;e<2;e++)sum+=hash(ix+a,iy+b,iz+e)*(a?u:1-u)*(b?v:1-v)*(e?t:1-t);return sum;}
 const cos=new Float32Array(w),sin=new Float32Array(w);for(let x=0;x<w;x++){cos[x]=Math.cos(x/w*Math.PI*2);sin[x]=Math.sin(x/w*Math.PI*2);}
 for(let y=0;y<h;y++){const lat=Math.PI*(.5-(y+.5)/h),up=Math.sin(lat),rad=Math.cos(lat),elev=Math.max(0,up),horizon=Math.exp(-elev*7);
 for(let x=0;x<w;x++){const i=(y*w+x)*4;
 if(up<0){d[i]=neutral?5:8;d[i+1]=neutral?5:12;d[i+2]=neutral?6:19;d[i+3]=255;continue;}
 const px=cos[x]*rad, pz=sin[x]*rad;
 let f=0,amp=.55,scale=3.5;for(let o=0;o<4;o++){f+=amp*noise(px*scale+17,up*scale*1.6+8,pz*scale+31);scale*=2.1;amp*=.48;}
 const cloud=Math.max(0,Math.min(1,(f-.38)*3.1)),light=cloud*(.45+.55*horizon);
 d[i]=5+9*horizon+14*light;d[i+1]=neutral?6+9*horizon+14*light:10+13*horizon+16*light;d[i+2]=neutral?7+10*horizon+15*light:23+18*horizon+20*light;d[i+3]=255;
 }}
 c.putImageData(image,0,0);
 const texture=new T.CanvasTexture(canvas);texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.SRGBColorSpace;return texture;
}
