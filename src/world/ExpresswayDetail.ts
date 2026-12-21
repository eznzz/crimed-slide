import * as T from 'three';
import {CHUNK,HALF_WIDTH,point} from './ExpresswayProfile';
export function roadDetailTextures(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d')!;const data=ctx.createImageData(256,256);let seed=71;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=100+(seed>>>24)*.48;const i=(y*256+x)*4;data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=255;}
 ctx.putImageData(data,0,0);const bump=new T.CanvasTexture(canvas);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(3,3);return bump;
}
export class ExpresswayDetail{
 private box=new T.BoxGeometry(1,1,1);
 private rubber=new T.MeshStandardMaterial({color:0x25282b,roughness:.96,transparent:true,opacity:.22,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 private seam=new T.MeshStandardMaterial({color:0x36383a,roughness:1});
 private steel=new T.MeshStandardMaterial({color:0x828b91,metalness:.55,roughness:.65});
 private reflector=new T.MeshBasicMaterial({color:0xffd18a});
 private concrete=new T.MeshStandardMaterial({color:0x777b7e,roughness:.95});
 add(g:T.Group,id:number,inside:boolean){
 const a=id*CHUNK,d=new T.Object3D();
 const batch=(mat:T.Material,items:{s:number;o:number;y:number;x:number;h:number;z:number}[])=>{if(!items.length)return;const mesh=new T.InstancedMesh(this.box,mat,items.length);items.forEach((v,i)=>{const p=point(v.s,v.o),q=point(v.s+1,v.o);d.position.set(p.x,p.y+v.y,p.z);d.rotation.set(0,Math.atan2(p.x-q.x,p.z-q.z),0);d.scale.set(v.x,v.h,v.z);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);});mesh.computeBoundingSphere();g.add(mesh);};
 type Item={s:number;o:number;y:number;x:number;h:number;z:number};const tracks:Item[]=[],seams:Item[]=[],rails:Item[]=[],reflectors:Item[]=[],beams:Item[]=[];
 for(let s=a+2;s<a+CHUNK;s+=4){for(const lane of [-3.7,0,3.7])for(const side of [-1,1])tracks.push({s,o:lane+side*.78,y:.012,x:.22,h:.008,z:3.98});}
 for(let s=a+8;s<a+CHUNK;s+=16){seams.push({s,o:0,y:.016,x:HALF_WIDTH*2-.2,h:.012,z:.035});for(const side of [-1,1]){reflectors.push({s,o:side*(HALF_WIDTH-.13),y:.65,x:.08,h:.09,z:.16});if(inside)beams.push({s,o:side*(HALF_WIDTH-.13),y:2.9,x:.18,h:5.8,z:.28});}}
 if(!inside)for(let s=a+2;s<a+CHUNK;s+=4)for(const side of [-1,1])rails.push({s,o:side*(HALF_WIDTH-.04),y:.78,x:.13,h:.19,z:4.03});
 if(inside)for(let s=a+8;s<a+CHUNK;s+=16)beams.push({s,o:0,y:5.55,x:HALF_WIDTH*2,h:.35,z:.42});
 batch(this.rubber,tracks);batch(this.seam,seams);batch(this.steel,rails);batch(this.reflector,reflectors);batch(this.concrete,beams);
 }
 dispose(){this.box.dispose();for(const m of [this.rubber,this.seam,this.steel,this.reflector,this.concrete])m.dispose();}
}
