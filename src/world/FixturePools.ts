import * as T from 'three';
import {CHUNK,HALF_WIDTH,point,STREET_LIGHT_COLOR,TUNNEL_FIXTURE_SPACING,TUNNEL_FIXTURE_OFFSET,UNDERPASS_FIXTURE_SPACING,UNDERPASS_FIXTURE_OFFSET} from './ExpresswayProfile';
// One bounded road-conforming batch per covered chunk; no new light uniforms.
export class FixturePools{
 private map=this.makeMap();
 private warm=this.material(STREET_LIGHT_COLOR);
 private green=this.material(0xc9f2d4);
 private makeMap(){const n=128,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,r=u*u+v*v,a=Math.max(0,1-r),i=(y*n+x)*4;d.set([255,255,255,Math.round(255*a*a*a)],i);}const t=new T.DataTexture(d,n,n);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
 private material(color:number){return new T.MeshBasicMaterial({map:this.map,color,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide});}
 add(g:T.Group,id:number,inside:boolean){const a=id*CHUNK,step=inside?TUNNEL_FIXTURE_SPACING:UNDERPASS_FIXTURE_SPACING,offset=inside?TUNNEL_FIXTURE_OFFSET:UNDERPASS_FIXTURE_OFFSET,p:number[]=[],uv:number[]=[],idx:number[]=[];const rows=8,cols=4;
 for(let s=a+step/2;s<a+CHUNK;s+=step)for(const side of [-1,1]){const base=p.length/3,halfLength=inside?step*.65:step*.48,halfWidth=inside?3.1:3.7;
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){const u=j/cols,v=i/rows,o=side*offset+(u*2-1)*halfWidth,q=point(s+(v*2-1)*halfLength,T.MathUtils.clamp(o,-HALF_WIDTH,HALF_WIDTH));p.push(q.x,q.y+.018,q.z);uv.push(u,v);}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const k=base+i*(cols+1)+j;idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeBoundingSphere();g.add(new T.Mesh(geo,inside?this.warm:this.green));}
 dispose(){this.warm.dispose();this.green.dispose();this.map.dispose();}
}
