import * as T from 'three';
import {CHUNK,HALF_WIDTH,point,tunnel} from './ExpresswayProfile';
export class ExpresswayRoad{
 readonly root=new T.Group();private chunks=new Map<number,T.Group>();private center=NaN;
 private asphalt=new T.MeshStandardMaterial({color:0x55565a,roughness:.88,side:T.DoubleSide});
 private concrete=new T.MeshStandardMaterial({color:0x777a80,roughness:.9,side:T.DoubleSide});
 private roof=new T.MeshStandardMaterial({color:0x41464c,roughness:.9,side:T.DoubleSide});
 private paint=new T.MeshBasicMaterial({color:0xc9c9b8,side:T.DoubleSide});
 private lamp=new T.MeshBasicMaterial({color:0xffe6bb});
 private steel=new T.MeshStandardMaterial({color:0x555e68,metalness:.5,roughness:.6});
 private box=new T.BoxGeometry(1,1,1);
 constructor(){const tex=new T.TextureLoader().load(import.meta.env.BASE_URL+'textures/asphalt_pit_lane_diff_1k.jpg');tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;this.asphalt.map=tex;}
 private strip(start:number,end:number,a:number,b:number,ya:number,yb:number,mat:T.Material){const pos:number[]=[],uv:number[]=[],idx:number[]=[];const rows=Math.ceil((end-start)/2);for(let i=0;i<=rows;i++){const s=start+(end-start)*i/rows;for(const [o,h] of [[a,ya],[b,yb]]){const p=point(s,o);pos.push(p.x,p.y+h,p.z);uv.push(o/2,s/2);}if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,mat);}
 private make(id:number){const g=new T.Group(),a=id*CHUNK,b=a+CHUNK,inside=tunnel(a+1),w=HALF_WIDTH;g.add(this.strip(a,b,-w,w,0,0,this.asphalt));for(const side of [-1,1]){const o=side*w;g.add(this.strip(a,b,o,o,0,inside?5.8:1.05,this.concrete),this.strip(a,b,o,o+side*.35,inside?5.8:1.05,inside?5.8:1.05,this.concrete),this.strip(a,b,o-side*.35-.055,o-side*.35+.055,.02,.02,this.paint));}if(inside)g.add(this.strip(a,b,-w,w,5.8,5.8,this.roof));for(let s=a;s<b;s+=16)for(const o of [-1.8,1.8])g.add(this.strip(s,s+7,o-.055,o+.055,.02,.02,this.paint));
 const count=inside?20:8,lamps=new T.InstancedMesh(this.box,this.lamp,count),posts=new T.InstancedMesh(this.box,this.steel,count),d=new T.Object3D();for(let i=0;i<count;i++){const s=a+(Math.floor(i/2)+.5)*CHUNK/(count/2),side=i%2?1:-1,p=point(s,side*(inside?4.7:5.6));d.position.set(p.x,p.y+(inside?5.5:8),p.z);d.scale.set(.4,.14,1.5);d.updateMatrix();lamps.setMatrixAt(i,d.matrix);d.position.y=p.y+(inside?5.65:4);d.scale.set(.13,inside?.25:8,.13);d.updateMatrix();posts.setMatrixAt(i,d.matrix);}g.add(lamps,posts);
 if(!inside){const buildings=new T.InstancedMesh(this.box,this.roof,16);for(let i=0;i<16;i++){const s=a+(i%8+.5)*20,p=point(s,(i<8?-1:1)*(22+8*Math.sin(id*3+i))),h=12+24*Math.abs(Math.sin(id*7+i*2));d.position.set(p.x,p.y+h/2-5,p.z);d.scale.set(10,h,15);d.updateMatrix();buildings.setMatrixAt(i,d.matrix);}g.add(buildings);}
 return g;}
 update(s:number){if(!Number.isFinite(s)||Math.abs(s)>1e8)return;const c=Math.floor(s/CHUNK);if(c===this.center)return;this.center=c;for(let i=c-3;i<=c+5;i++)if(!this.chunks.has(i)){const g=this.make(i);this.chunks.set(i,g);this.root.add(g);}for(const [i,g] of this.chunks)if(i<c-3||i>c+5){this.root.remove(g);g.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();else if(o instanceof T.Mesh)o.geometry.dispose();});this.chunks.delete(i);}}
}
