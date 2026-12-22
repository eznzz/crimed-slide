import * as T from 'three';
// Road UVs are in two-metre units; repeat 4 gives a 0.5 m tile.
export function asphaltMicrostructure(repeatX=4,repeatY=4){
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
 const texture=(data:Uint8Array)=>{const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
 return {normalMap:texture(normal),roughnessMap:texture(rough)};
}
