import * as T from 'three';
import {HALF_WIDTH,point,tunnel} from './ExpresswayProfile';
type Section=[number,number];
// Vertical lower walls, quarter-ellipse shoulders, flat central crown.
export function tunnelSection(extra=0):Section[]{
 const w=HALF_WIDTH+.7+extra, shoulder=3.35, crown=7.15+extra, radius=2.15+extra;
 const left:Section[]=[[-w,.48],[-w,2.4],[-w,shoulder]];
 for(let i=1;i<=8;i++){const t=i*Math.PI/16;left.push([-w+radius*(1-Math.cos(t)),shoulder+(crown-shoulder)*Math.sin(t)]);}
 return [...left,...left.slice().reverse().map(([x,y]):Section=>[-x,y])];
}
function liningMap(panel:boolean){
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d')!;
 const data=ctx.createImageData(512,512);let seed=193;
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const stain=6*Math.sin(x*.041)+4*Math.sin(x*.013+y*.018),v=(panel?208:145)+(seed>>>24)/255*12-6+stain-(panel?16*Math.pow(y/512,5):0),i=(y*512+x)*4;data.data.set([v,v+2,v+1,255],i);}
 ctx.putImageData(data,0,0);ctx.fillStyle=panel?'#929c9b':'#62686b';ctx.fillRect(0,0,3,512);ctx.fillRect(0,0,512,3);
 if(panel){ctx.fillStyle='#a5afad';ctx.fillRect(0,254,512,3);}else{ctx.fillStyle='#73797a';for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(32+i*64,18,3,0,Math.PI*2);ctx.fill();}}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}
export class TunnelV2{
 private panelMap=liningMap(true);private concreteMap=liningMap(false);
 private panel=new T.MeshStandardMaterial({map:this.panelMap,roughness:.72,metalness:0,side:T.DoubleSide,emissive:0xdce9ef,emissiveMap:this.panelMap,emissiveIntensity:.46});
 private concrete=new T.MeshStandardMaterial({map:this.concreteMap,roughness:.94,side:T.DoubleSide,emissive:0xc2cbd0,emissiveMap:this.concreteMap,emissiveIntensity:.23});
 private outer=new T.MeshStandardMaterial({color:0x777d80,roughness:.95,side:T.DoubleSide});
 private metal=new T.MeshStandardMaterial({color:0x69757a,metalness:.35,roughness:.65});
 private dark=new T.MeshStandardMaterial({color:0x252d31,roughness:.9});
 private red=new T.MeshStandardMaterial({color:0x8e2524,roughness:.65,emissive:0x4a0808,emissiveIntensity:.3});
 private led=new T.MeshBasicMaterial({color:0xf1f6ff});
 private green=new T.MeshBasicMaterial({color:0x69c6a2});
 private box=new T.BoxGeometry(1,1,1);
 private fan=new T.CylinderGeometry(.56,.56,2.6,16,1,true);
 private ring=new T.TorusGeometry(.53,.055,6,16);
 private signMap=this.makeSign();
 private sign=new T.MeshBasicMaterial({map:this.signMap,side:T.DoubleSide});
 private makeSign(){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d')!;x.fillStyle='#176849';x.fillRect(0,0,256,128);x.fillStyle='#eef5ee';x.font='bold 42px sans-serif';x.textAlign='center';x.fillText('非常口',128,51);x.font='bold 24px sans-serif';x.fillText('EXIT',128,88);return new T.CanvasTexture(c);}
 private surface(a:number,b:number,section:Section[],mat:T.Material){const p:number[]=[],uv:number[]=[],idx:number[]=[];const rows=Math.ceil((b-a)/2),n=section.length;let distance=0;const u=section.map(([x,y],i)=>{if(i)distance+=Math.hypot(x-section[i-1][0],y-section[i-1][1]);return distance/2;});
 for(let i=0;i<=rows;i++){const s=a+(b-a)*i/rows;section.forEach(([o,y],j)=>{const v=point(s,o);p.push(v.x,v.y+y,v.z);uv.push(u[j],s/4);if(i&&j){const k=i*n+j;idx.push(k-n-1,k-n,k-1,k-1,k-n,k);}});}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,mat);}
 private portal(s:number){const inner=tunnelSection(),outer=tunnelSection(.8),p:number[]=[],uv:number[]=[],idx:number[]=[];inner.forEach(([x,y],i)=>{for(const [o,h] of [[x,y],outer[i]]){const v=point(s,o);p.push(v.x,v.y+h,v.z);uv.push(o/2,h/2);}if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1);}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,this.outer);}
 *add(g:T.Group,a:number,b:number):Generator<T.Group,void,unknown>{
 const profile=tunnelSection(),w=HALF_WIDTH+.7;
 g.add(this.surface(a,b,profile.slice(0,2),this.panel),this.surface(a,b,profile.slice(-2),this.panel));yield g;
 g.add(this.surface(a,b,profile.slice(1,-1),this.concrete));yield g;
 g.add(this.surface(a,b,tunnelSection(.8),this.outer));yield g;
 for(const s of [a,b])if(!tunnel(s===a?s-1:s+1)){g.add(this.portal(s));yield g;}
 const batches=new Map<T.Material,Map<T.BufferGeometry,T.Matrix4[]>>(),d=new T.Object3D();
 const add=(mat:T.Material,s:number,o:number,y:number,x:number,h:number,z:number,geo:T.BufferGeometry=this.box,rx=0)=>{const p=point(s,o),q=point(s+1,o);d.position.set(p.x,p.y+y,p.z);d.rotation.set(0,Math.atan2(p.x-q.x,p.z-q.z),0);d.rotateX(rx);d.scale.set(x,h,z);d.updateMatrix();let byGeo=batches.get(mat);if(!byGeo)batches.set(mat,byGeo=new Map());let list=byGeo.get(geo);if(!list)byGeo.set(geo,list=[]);list.push(d.matrix.clone());};
 for(let s=a+2;s<b;s+=4)for(const side of [-1,1]){add(this.metal,s,side*(w-.10),3.05,.14,.12,3.98);add(this.dark,s,side*(w-.09),2.75,.12,.08,3.98);add(this.metal,s,side*(w-.11),2.95,.22,.46,.10);}
 for(let s=a+4;s<b;s+=8)for(const side of [-1,1]){add(this.metal,s,side*3.2,5.98,.36,.15,3.4);add(this.led,s,side*3.2,5.88,.25,.07,3.2);add(this.metal,s,side*3.2,6.52,.08,1.08,.08);}
 for(let s=a+40;s<b;s+=80)for(const o of [-.9,.9]){add(this.metal,s,o,6.32,1,1,1,this.fan,Math.PI/2);for(const end of [-1.3,1.3]){add(this.metal,s+end,o,6.32,1,1,1,this.ring);add(this.dark,s+end*.96,o,6.32,.93,.93,.04);for(const dx of [-.25,0,.25])add(this.metal,s+end*1.01,o+dx,6.32,.035,.8,.04);}add(this.metal,s,o,6.88,.14,.5,.18);}
 for(let s=a+20;s<b;s+=40)for(const side of [-1,1]){add(this.dark,s,side*(w-.07),1.35,.13,1.65,.92);add(this.red,s,side*(w-.16),1.35,.12,1.48,.76);add(this.metal,s,side*(w-.24),1.4,.04,.12,.22);add(this.green,s,side*(w-.19),2.3,.10,.10,.48);}
 if(((Math.floor(a/160)%3)+3)%3===1){const s=a+80;add(this.dark,s,-w+.10,1.65,.18,2.34,1.3);add(this.metal,s,-w+.22,1.65,.10,2.16,1.12);add(this.sign,s,-w+.29,2.92,.08,.32,.72);}
 for(const [mat,byGeo] of batches)for(const [geo,list] of byGeo){const mesh=new T.InstancedMesh(geo,mat,list.length);list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();g.add(mesh);yield g;}
 }
 dispose(){for(const m of [this.panel,this.concrete,this.outer,this.metal,this.dark,this.red,this.led,this.green,this.sign])m.dispose();for(const t of [this.panelMap,this.concreteMap,this.signMap])t.dispose();for(const g of [this.box,this.fan,this.ring])g.dispose();}
}
