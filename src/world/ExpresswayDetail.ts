import * as T from 'three';
import {CHUNK,HALF_WIDTH,point} from './ExpresswayProfile';
export function roadDetailTextures(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d')!;const data=ctx.createImageData(256,256);let seed=71;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=100+(seed>>>24)*.48;const i=(y*256+x)*4;data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=255;}
 ctx.putImageData(data,0,0);const bump=new T.CanvasTexture(canvas);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(3,3);return bump;
}
export class ExpresswayDetail{
 private marking=new T.MeshStandardMaterial({color:0xd9d8c8,roughness:.86});
 private amberPanel=new T.MeshStandardMaterial({color:0x74716a,roughness:.82,emissive:0x5b3210,emissiveIntensity:.24});
 private amberLamp=new T.MeshBasicMaterial({color:0xffb35b});
 private underConcrete=new T.MeshStandardMaterial({color:0x858e89,roughness:.96,emissive:0x304b39,emissiveIntensity:.23});
 private underLamp=new T.MeshBasicMaterial({color:0xc9f2d4});
 private box=new T.BoxGeometry(1,1,1);
 private rubber=new T.MeshStandardMaterial({color:0x25282b,roughness:.96,transparent:true,opacity:.22,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 private seam=new T.MeshStandardMaterial({color:0x36383a,roughness:1});
 private steel=new T.MeshStandardMaterial({color:0x828b91,metalness:.55,roughness:.65});
 private reflector=new T.MeshBasicMaterial({color:0xffd18a});
 private concrete=new T.MeshStandardMaterial({color:0x777b7e,roughness:.95});
 add(g:T.Group,id:number,inside:boolean){
 const a=id*CHUNK,d=new T.Object3D();
 const batch=(mat:T.Material,items:{s:number;o:number;y:number;x:number;h:number;z:number;angle?:number}[])=>{if(!items.length)return;const mesh=new T.InstancedMesh(this.box,mat,items.length);items.forEach((v,i)=>{const p=point(v.s,v.o),q=point(v.s+1,v.o);d.position.set(p.x,p.y+v.y,p.z);d.rotation.set(0,Math.atan2(p.x-q.x,p.z-q.z)+(v.angle??0),0);d.scale.set(v.x,v.h,v.z);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);});mesh.computeBoundingSphere();g.add(mesh);};
 type Item={s:number;o:number;y:number;x:number;h:number;z:number;angle?:number};const tracks:Item[]=[],seams:Item[]=[],rails:Item[]=[],reflectors:Item[]=[],beams:Item[]=[],markings:Item[]=[],panels:Item[]=[],frames:Item[]=[],amberLights:Item[]=[];
 const zone=((id%12)+12)%12,amber=zone<=2,underpass=zone===3||zone===4;
 const deck:Item[]=[],columns:Item[]=[],utilities:Item[]=[],greenLights:Item[]=[];
 if(underpass&&!inside){for(let s=a+2;s<a+CHUNK;s+=4){deck.push({s,o:0,y:7.25,x:15.6,h:.65,z:4.08});for(const side of [-1,1])utilities.push({s,o:side*4.8,y:6.78,x:.16,h:.18,z:4.08});}for(let s=a+4;s<a+CHUNK;s+=8){deck.push({s,o:0,y:6.55,x:15.4,h:.65,z:.55});for(const side of [-1,1]){greenLights.push({s,o:side*3.8,y:6.14,x:.22,h:.12,z:2.1});if((s-a-4)%16===0){columns.push({s,o:side*7.0,y:3.35,x:1.05,h:6.7,z:1.3},{s,o:side*7.0,y:.35,x:1.65,h:.7,z:1.9},{s,o:side*7.0,y:6.35,x:1.7,h:.6,z:2.1});}}}}
 batch(this.underConcrete,deck.concat(columns));batch(this.steel,utilities);batch(this.underLamp,greenLights);
 for(let s=a+4;s<a+CHUNK-4;s+=8)for(const side of [-1,1])markings.push({s,o:side*(HALF_WIDTH-.23),y:.025,x:.12,h:.012,z:.48,angle:side*Math.PI/4});
 for(let s=a+40;s<a+CHUNK-8;s+=80)for(const o of [-3.7,0,3.7]){markings.push({s,o,y:.027,x:.14,h:.012,z:2.4});for(const side of [-1,1])markings.push({s:s+1.1,o:o+side*.28,y:.027,x:.14,h:.012,z:.9,angle:side*Math.PI/4});}
 if(amber&&!inside){for(let s=a+1;s<a+CHUNK;s+=2)for(const side of [-1,1]){panels.push({s,o:side*(HALF_WIDTH+.20),y:2.65,x:.16,h:3.2,z:1.98});frames.push({s:s-1,o:side*(HALF_WIDTH+.12),y:2.65,x:.16,h:3.3,z:.09});}for(let s=a+4;s<a+CHUNK;s+=8)for(const side of [-1,1]){frames.push({s,o:side*(HALF_WIDTH+.1),y:4.25,x:.24,h:.15,z:8.03});amberLights.push({s,o:side*(HALF_WIDTH-.04),y:3.9,x:.18,h:.13,z:1.1});}}
 batch(this.marking,markings);batch(this.amberPanel,panels);batch(this.steel,frames);batch(this.amberLamp,amberLights);
 for(let s=a+2;s<a+CHUNK;s+=4){for(const lane of [-3.7,0,3.7])for(const side of [-1,1])tracks.push({s,o:lane+side*.78,y:.012,x:.22,h:.008,z:3.98});}
 for(let s=a+8;s<a+CHUNK;s+=16){seams.push({s,o:0,y:.016,x:HALF_WIDTH*2-.2,h:.012,z:.035});for(const side of [-1,1]){reflectors.push({s,o:side*(HALF_WIDTH-.13),y:.65,x:.08,h:.09,z:.16});if(inside)beams.push({s,o:side*(HALF_WIDTH-.13),y:2.9,x:.18,h:5.8,z:.28});}}
 if(!inside)for(let s=a+2;s<a+CHUNK;s+=4)for(const side of [-1,1])rails.push({s,o:side*(HALF_WIDTH-.04),y:.78,x:.13,h:.19,z:4.03});
 if(inside)for(let s=a+8;s<a+CHUNK;s+=16)beams.push({s,o:0,y:5.55,x:HALF_WIDTH*2,h:.35,z:.42});
 batch(this.rubber,tracks);batch(this.seam,seams);batch(this.steel,rails);batch(this.reflector,reflectors);batch(this.concrete,beams);
 }
 dispose(){this.box.dispose();for(const m of [this.rubber,this.seam,this.steel,this.reflector,this.concrete,this.marking,this.amberPanel,this.amberLamp,this.underConcrete,this.underLamp])m.dispose();}
}
