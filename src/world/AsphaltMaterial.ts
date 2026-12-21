import * as T from 'three';
import {TRACK_WIDTH,TRACK_LENGTH} from './TrackSurface';
export function asphaltMaterial(photographic=false){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=2048;const c=canvas.getContext('2d')!;
 let seed=123456;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const image=c.createImageData(2048,2048);
 for(let i=0;i<image.data.length;i+=4){const v=48+rnd()*24;image.data.set([v,v+2,v+3,255],i);}if(!photographic)c.putImageData(image,0,0);
 c.save();c.scale(2048/TRACK_WIDTH,2048/TRACK_LENGTH);c.translate(TRACK_WIDTH/2,TRACK_LENGTH/2);
 c.lineCap='round';c.lineJoin='round';
 for(let i=0;i<160;i++){const x=rnd()*100-50,z=rnd()*160-80;c.strokeStyle='rgba(12,13,15,.35)';c.lineWidth=.025+rnd()*.07;c.beginPath();c.moveTo(x,z);for(let j=1;j<6;j++)c.lineTo(x+j*.4,z+(rnd()-.5)*1.5);c.stroke();}
 for(let i=0;i<45;i++){const x=rnd()*76-38,z=rnd()*130-65,r=5+rnd()*19,a=rnd()*6.28;for(const offset of [0,1.45]){c.strokeStyle='rgba(9,10,12,.48)';c.lineWidth=.24;c.beginPath();c.arc(x,z,r+offset,a,a+.5+rnd()*1.8);c.stroke();}}
 c.strokeStyle='#b9b8a5';c.lineWidth=.12;c.setLineDash([2,1]);c.strokeRect(-45,-75,90,150);c.setLineDash([]);
 for(let x=-42;x<43;x+=3.5){c.beginPath();c.moveTo(x,-72);c.lineTo(x,-65);c.stroke();}
 c.fillStyle='#c0b94e';c.font='bold 4px sans-serif';c.textAlign='center';c.fillText('CRIMED SLIDE',0,24);c.font='bold 2px sans-serif';c.fillText('NIGHT SESSION / 01',0,28);
 c.save();c.translate(27,-28);c.rotate(-.25);c.font='italic bold 5px sans-serif';c.fillStyle='#a7a9a0';c.fillText('NO GRIP',0,0);c.fillStyle='#b7a642';c.fillText('DRIFT ZONE',0,5);c.restore();
 c.restore();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 // Independent repeating micro-surface, preserving the unique painted macro layer.
 const n=512,detail=new Uint8Array(n*n*4);
 for(let i=0;i<detail.length;i+=4){const v=Math.round(85+rnd()*120);detail.set([v,v,v,255],i);}
 const bump=new T.DataTexture(detail,n,n);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(32,48);bump.magFilter=T.LinearFilter;bump.minFilter=T.LinearMipmapLinearFilter;bump.generateMipmaps=true;bump.needsUpdate=true;
 if(photographic){bump.dispose();return new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,roughness:.95,envMapIntensity:.1});}
 return new T.MeshStandardMaterial({map,bumpMap:bump,bumpScale:.018,roughness:.9,metalness:0,envMapIntensity:.18});
}
