import * as T from 'three';
import {fixtureDiffuser,fixtureHousing,fixtureHalo} from './FixtureDiffuser';
import {HALF_WIDTH,point,tunnel,STREET_LIGHT_COLOR,TUNNEL_FIXTURE_SPACING,TUNNEL_FIXTURE_OFFSET,TUNNEL_FIXTURE_HEIGHT,TUNNEL_DIFFUSER_THICKNESS,FIXTURE_HALO_GAP} from './ExpresswayProfile';
type Section=[number,number];
// Vertical lower walls, quarter-ellipse shoulders, flat central crown.
export function tunnelSection(extra=0):Section[]{
 const w=HALF_WIDTH+.7+extra, shoulder=3.35, crown=7.15+extra, radius=2.15+extra;
 const left:Section[]=[[-w,.48],[-w,2.4],[-w,shoulder]];
 for(let i=1;i<=8;i++){const t=i*Math.PI/16;left.push([-w+radius*(1-Math.cos(t)),shoulder+(crown-shoulder)*Math.sin(t)]);}
 return [...left,...left.slice().reverse().map(([x,y]):Section=>[-x,y])];
}
// Shared, deterministic tileable materials. No network assets or per-chunk textures.
function liningMap(panel:boolean){
 const n=1024,c=document.createElement('canvas');c.width=c.height=n;const ctx=c.getContext('2d')!,data=ctx.createImageData(n,n);
 let seed=193;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const u=x/n*Math.PI*2,v=y/n*Math.PI*2;
  const grain=(seed>>>24)/255-.5,stain=3*Math.sin(u*7)+2*Math.sin(u*19+Math.sin(v)*.7)+2*Math.cos(v*3+u*2);
  const seam=panel?(x%512<3||y%256<3):(x<3||y<3);
  const tone=(panel?211:151)+stain+grain*(panel?5:13)-(seam?42:0);
  const i=(y*n+x)*4;data.data.set([tone,tone+2,tone+1,255],i);
 }
 ctx.putImageData(data,0,0);
 if(!panel){ctx.fillStyle='#777d7e';for(const y of [64,960])for(const x of [128,384,640,896]){ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();}}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}
function metalMap(){
 const n=512,data=new Uint8Array(n*n*4);let seed=813;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=174+7*Math.sin(x/n*Math.PI*64)+5*Math.cos(y/n*Math.PI*8+x/n*Math.PI*12)+(seed>>>24)/255*9;const i=(y*n+x)*4;data.set([v,v+2,v+3,255],i);}
 const t=new T.DataTexture(data,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export class TunnelV2{
 private panelMap=liningMap(true);private concreteMap=liningMap(false);
 private panel=new T.MeshStandardMaterial({map:this.panelMap,roughness:.72,metalness:0,side:T.DoubleSide,emissive:STREET_LIGHT_COLOR,emissiveIntensity:.12});
 private concrete=new T.MeshStandardMaterial({map:this.concreteMap,roughness:.94,side:T.DoubleSide,emissive:STREET_LIGHT_COLOR,emissiveIntensity:.055});
 private outer=new T.MeshStandardMaterial({color:0x777d80,roughness:.95,side:T.DoubleSide});
 private metalTexture=metalMap();private metal=new T.MeshStandardMaterial({map:this.metalTexture,color:0xb4bdc0,metalness:.35,roughness:.65,side:T.DoubleSide});
 private dark=new T.MeshStandardMaterial({color:0x252d31,roughness:.9,side:T.DoubleSide});
 private red=new T.MeshStandardMaterial({color:0x8e2524,roughness:.65,emissive:0x4a0808,emissiveIntensity:.3});
 private housingMap=fixtureHousing();private housing=new T.MeshStandardMaterial({map:this.housingMap,roughness:.72,metalness:.25});
 private halo=fixtureHalo(STREET_LIGHT_COLOR);private haloGeometry=new T.PlaneGeometry(1,1);
 private ledMap=fixtureDiffuser();private led=new T.MeshBasicMaterial({color:STREET_LIGHT_COLOR,map:this.ledMap,fog:false});
 private green=new T.MeshBasicMaterial({color:0x69c6a2});
 private box=new T.BoxGeometry(1,1,1);
 private fan=new T.CylinderGeometry(.56,.56,2.6,16,1,true);
 private ring=new T.TorusGeometry(.53,.055,6,16);
 private signGeometry=new T.PlaneGeometry(.72,.36).rotateY(Math.PI/2);private signMap=this.makeSign();
 private sign=new T.MeshBasicMaterial({map:this.signMap,side:T.DoubleSide});
 private makeSign(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d')!;x.fillStyle='#176849';x.fillRect(0,0,512,256);x.fillStyle='#eef5ee';x.font='bold 84px sans-serif';x.textAlign='center';x.fillText('非常口',256,102);x.font='bold 48px sans-serif';x.fillText('EXIT',256,176);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
 private surface(a:number,b:number,section:Section[],mat:T.Material){const p:number[]=[],uv:number[]=[],idx:number[]=[];const rows=Math.ceil((b-a)/2),n=section.length;let distance=0;const u=section.map(([x,y],i)=>{if(i)distance+=Math.hypot(x-section[i-1][0],y-section[i-1][1]);return distance/2;});
 for(let i=0;i<=rows;i++){const s=a+(b-a)*i/rows;section.forEach(([o,y],j)=>{const v=point(s,o);p.push(v.x,v.y+y,v.z);uv.push(u[j],s/4);if(i&&j){const k=i*n+j;idx.push(k-n-1,k-n,k-1,k-1,k-n,k);}});}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,mat);}
 private portal(s:number,extra=.8){const inner=tunnelSection(),outer=tunnelSection(extra),p:number[]=[],uv:number[]=[],idx:number[]=[];inner.forEach(([x,y],i)=>{for(const [o,h] of [[x,y],outer[i]]){const v=point(s,o);p.push(v.x,v.y+h,v.z);uv.push(o/2,h/2);}if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1);}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,this.outer);}
 // Approach walls stay outside the existing barrier and road envelope.
 *approach(g:T.Group,a:number,b:number):Generator<T.Group,void,unknown>{
  const w=HALF_WIDTH+2.05;
  for(const boundary of [a,b]){
   const direction=boundary===a?1:-1;
   if(!tunnel(boundary-direction))continue;
   const length=24,rows=12;
   for(const side of [-1,1]){
    const p:number[]=[],uv:number[]=[],idx:number[]=[];
    for(let i=0;i<=rows;i++){
     const t=i/rows,s=boundary+direction*t*length,h=1.1+3.1*(1-t)*(1-t);
     for(const [o,y] of [[side*w,0],[side*w,h],[side*(w+.45),h],[side*(w+.45),0]]){
      const v=point(s,o);p.push(v.x,v.y+y,v.z);uv.push(y/2,s/4);
     }
     if(i)for(let j=0;j<3;j++){const k=i*4+j;idx.push(k-4,k-3,k,k,k-3,k+1);}
    }
    for(const i of [0,rows]){const k=i*4;idx.push(k,k+1,k+2,k,k+2,k+3);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    g.add(new T.Mesh(geo,this.outer));yield g;
   }
  }
 }
 *add(g:T.Group,a:number,b:number):Generator<T.Group,void,unknown>{
 const profile=tunnelSection(),w=HALF_WIDTH+.7;
 g.add(this.surface(a,b,profile.slice(0,2),this.panel),this.surface(a,b,profile.slice(-2),this.panel));yield g;
 g.add(this.surface(a,b,profile.slice(1,-1),this.concrete));yield g;
 g.add(this.surface(a,b,tunnelSection(.8),this.outer));for(const side of [-1,1])g.add(this.surface(a,b,[[side*w,.48],[side*(w+.8),.48]],this.outer));yield g;
 for(const s of [a,b])if(!tunnel(s===a?s-1:s+1)){const direction=s===a?-1:1;g.add(this.portal(s,1.15),this.portal(s+direction*.75,1.15),this.surface(Math.min(s,s+direction*.75),Math.max(s,s+direction*.75),tunnelSection(),this.concrete),this.surface(Math.min(s,s+direction*.75),Math.max(s,s+direction*.75),tunnelSection(1.15),this.outer));yield g;}
 const batches=new Map<T.Material,Map<T.BufferGeometry,T.Matrix4[]>>(),d=new T.Object3D();
 const add=(mat:T.Material,s:number,o:number,y:number,x:number,h:number,z:number,geo:T.BufferGeometry=this.box,rx=0)=>{const p=point(s,o),q=point(s+1,o);d.position.set(p.x,p.y+y,p.z);d.rotation.set(0,Math.atan2(p.x-q.x,p.z-q.z),0);d.rotateX(rx);d.scale.set(x,h,z);d.updateMatrix();let byGeo=batches.get(mat);if(!byGeo)batches.set(mat,byGeo=new Map());let list=byGeo.get(geo);if(!list)byGeo.set(geo,list=[]);list.push(d.matrix.clone());};
 for(const side of [-1,1]){
  for(const [o,y,width,height,mat] of [[w-.10,3.05,.14,.12,this.metal],[w-.09,2.75,.12,.08,this.dark]] as [number,number,number,number,T.Material][]){
   const x=side*o,lo=x-width/2,hi=x+width/2,bottom=y-height/2,top=y+height/2;
   // Separate faces retain crisp rectangular edges; global s aligns UVs at chunk boundaries.
   for(const section of [[[lo,bottom],[lo,top]],[[lo,top],[hi,top]],[[hi,top],[hi,bottom]],[[hi,bottom],[lo,bottom]]] as Section[][])g.add(this.surface(a,b,section,mat));
  }
  for(let s=a+2;s<b;s+=4)add(this.metal,s,side*(w-.11),2.95,.22,.46,.10);
 }
 for(let s=a+TUNNEL_FIXTURE_SPACING/2;s<b;s+=TUNNEL_FIXTURE_SPACING)for(const side of [-1,1]){add(this.housing,s,side*TUNNEL_FIXTURE_OFFSET,TUNNEL_FIXTURE_HEIGHT+.14,.60,.20,3.4);add(this.led,s,side*TUNNEL_FIXTURE_OFFSET,TUNNEL_FIXTURE_HEIGHT,.48,TUNNEL_DIFFUSER_THICKNESS,3.2);add(this.halo,s,side*TUNNEL_FIXTURE_OFFSET,TUNNEL_FIXTURE_HEIGHT-TUNNEL_DIFFUSER_THICKNESS/2-FIXTURE_HALO_GAP,.72,3.65,1,this.haloGeometry,Math.PI/2);add(this.metal,s,side*TUNNEL_FIXTURE_OFFSET,6.82,.12,.48,.12);}
 for(let s=a+40;s<b;s+=80)for(const o of [-.9,.9]){add(this.metal,s,o,6.32,1,1,1,this.fan,Math.PI/2);for(const end of [-1.3,1.3]){add(this.metal,s+end,o,6.32,1,1,1,this.ring);add(this.dark,s+end*.96,o,6.32,.93,.93,.04);for(const dx of [-.25,0,.25])add(this.metal,s+end*1.01,o+dx,6.32,.035,.8,.04);}add(this.metal,s,o,6.88,.14,.5,.18);add(this.metal,s-1,o,7.02,.36,.16,.28);add(this.metal,s+1,o,7.02,.36,.16,.28);}
 for(let s=a+20;s<b;s+=40)for(const side of [-1,1]){add(this.dark,s,side*(w-.07),1.35,.13,1.65,.92);add(this.red,s,side*(w-.16),1.35,.12,1.48,.76);add(this.metal,s,side*(w-.24),1.4,.04,.12,.22);add(this.green,s,side*(w-.19),2.3,.10,.10,.48);}
 if(((Math.floor(a/160)%3)+3)%3===1){const s=a+80;add(this.dark,s,-w+.10,1.65,.18,2.34,1.3);add(this.metal,s,-w+.22,1.65,.10,2.16,1.12);add(this.sign,s,-w+.29,2.92,1,1,1,this.signGeometry);}
 for(let s=a+10;s<b;s+=40)for(const side of [-1,1]){add(this.dark,s,side*(w-.18),3.12,.24,.18,.28);add(this.metal,s+.12,side*(w-.25),3.06,.22,.12,.19);}
 for(const [mat,byGeo] of batches)for(const [geo,list] of byGeo){const mesh=new T.InstancedMesh(geo,mat,list.length);list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();g.add(mesh);yield g;}
 }
 dispose(){for(const m of [this.panel,this.concrete,this.outer,this.metal,this.dark,this.red,this.housing,this.halo,this.led,this.green,this.sign])m.dispose();for(const t of [this.panelMap,this.concreteMap,this.signMap,this.metalTexture,this.ledMap,this.housingMap,this.halo.map!])t.dispose();for(const g of [this.box,this.fan,this.ring,this.signGeometry,this.haloGeometry])g.dispose();}
}
