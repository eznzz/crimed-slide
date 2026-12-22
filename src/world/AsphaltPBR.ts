import * as T from 'three';
// Road UVs are in two-metre units; repeat 4 gives a 0.5 m tile.
export function asphaltMicrostructure(){
 const n=256, h=new Float32Array(n*n),rough=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4);
 const hash=(x:number,y:number)=>{let v=Math.imul(x,374761393)+Math.imul(y,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;};
 const mod=(x:number,m:number)=>(x%m+m)%m;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const gx=x/4,gy=y/4,cx=Math.floor(gx),cy=Math.floor(gy);let d=10;
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const a=cx+i,b=cy+j,wx=mod(a,64),wy=mod(b,64);d=Math.min(d,Math.hypot(gx-a-hash(wx,wy),gy-b-hash(wx+97,wy+53)));}
 h[y*n+x]=Math.max(0,1-d*1.35)*.75+hash(x,y)*.12;
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const i=(y*n+x)*4,v=h[y*n+x],dx=h[y*n+mod(x+1,n)]-h[y*n+mod(x-1,n)],dy=h[mod(y+1,n)*n+x]-h[mod(y-1,n)*n+x],q=new T.Vector3(-dx*.65,-dy*.65,1).normalize();
 normal.set([Math.round((q.x*.5+.5)*255),Math.round((q.y*.5+.5)*255),Math.round((q.z*.5+.5)*255),255],i);
 const r=Math.round(255*(.35+.55*v));rough.set([r,r,r,255],i);
 }
 const texture=(data:Uint8Array)=>{const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,4);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
 return {normalMap:texture(normal),roughnessMap:texture(rough)};
}

/** World-station anchored macro wear. UVs are two-metre units. */
export function applyAsphaltWear(material:T.MeshStandardMaterial,wetness:number){
 const wet=Math.max(0,Math.min(1,wetness));
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vRoadWear;').replace('#include <uv_vertex>','#include <uv_vertex>\nvRoadWear=uv*2.0;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vRoadWear;
float roadHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float roadNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(roadHash(i),roadHash(i+vec2(1,0)),f.x),mix(roadHash(i+vec2(0,1)),roadHash(i+vec2(1,1)),f.x),f.y);}
float wheelWear(vec2 p){float lane=mod(p.x+1.625,3.25)-1.625;float d=(abs(lane)-0.78)/0.24;return exp(-d*d)*(0.55+0.45*roadNoise(vec2(p.x*0.7,p.y*0.08)));}
float repairWear(vec2 p){vec2 cell=floor(vec2(p.x/1.6,p.y/18.0));vec2 f=fract(vec2(p.x/1.6,p.y/18.0));return step(0.86,roadHash(cell))*smoothstep(0.03,0.07,f.x)*(1.0-smoothstep(0.90,0.96,f.x))*smoothstep(0.08,0.13,f.y)*(1.0-smoothstep(0.78,0.84,f.y));}
`).replace('#include <map_fragment>',`#include <map_fragment>
// Lift dark source albedo in linear space while retaining aggregate detail.
float sourceGray=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
diffuseColor.rgb=vec3(clamp(0.22+sourceGray*0.85,0.22,0.55));
float wear=wheelWear(vRoadWear);
float patch=repairWear(vRoadWear);
float macro=roadNoise(vRoadWear*vec2(0.55,0.065));
float edge=smoothstep(4.65,5.75,abs(vRoadWear.x));
float seam=1.0-smoothstep(0.012,0.035,abs(vRoadWear.x-1.625+0.045*sin(vRoadWear.y*0.17)));
float crack=1.0-smoothstep(0.006,0.023,abs(fract(vRoadWear.y/13.0+roadNoise(vRoadWear*vec2(0.8,0.09))*0.13)-0.5)*13.0);
diffuseColor.rgb*=mix(0.98,1.18,macro)*(1.0-0.18*wear)*(1.0-0.22*patch)*(1.0-0.30*edge)*(1.0-0.38*seam)*(1.0-0.30*crack);
`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
float damp=${wet.toFixed(3)}*smoothstep(0.28,0.8,roadNoise(vRoadWear*vec2(0.8,0.12)));
roughnessFactor=clamp(0.58+roughnessFactor*0.20-0.04*wear+0.08*patch-0.12*damp,0.48,0.82);
`);
 };
 material.customProgramCacheKey=()=> 'wangan-asphalt-wear-v6-'+wet.toFixed(3);
 material.needsUpdate=true;
}
