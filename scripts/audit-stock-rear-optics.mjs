import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import sharp from 'sharp';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const catalog=await readFile('src/vehicle/CarCatalog.ts','utf8');
const entries=[...catalog.matchAll(/id:"(stock-[^"]+)",name:"[^"]+",file:"\.\.\/vehicles\/stock\/([^"]+)"/g)].map(m=>[m[1],m[2]]);
if(entries.length!==13)throw Error('Expected 13 stock models');
const report=[];
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
for(const [id,file] of entries){
 const doc=await io.read('public/vehicles/stock/'+file),root=doc.getRoot(),scene=root.getDefaultScene()??root.listScenes()[0],parts=[],bounds=new T.Box3(),cache=new Map();
 const visit=node=>{const matrix=new T.Matrix4().fromArray(node.getWorldMatrix());for(const p of node.getMesh()?.listPrimitives()??[]){const pos=p.getAttribute('POSITION');if(!pos)continue;const a=[],v=new T.Vector3();for(let i=0;i<pos.getCount();i++){pos.getElement(i,a);bounds.expandByPoint(v.fromArray(a).applyMatrix4(matrix));}parts.push({p,matrix});}for(const c of node.listChildren())visit(c);};for(const n of scene.listChildren())visit(n);
 const rotate=bounds.getSize(new T.Vector3()).x>bounds.getSize(new T.Vector3()).z,rot=new T.Matrix4().makeRotationY(rotate?Math.PI/2:0),box=bounds.clone().applyMatrix4(rot),center=box.getCenter(new T.Vector3()),length=box.getSize(new T.Vector3()).z;
 const flip=['stock-brz','stock-abarth','stock-sti','stock-r34','stock-evo6','stock-fc3s','stock-z432','stock-fd'].includes(id)?-1:1;
 const cells=new Map(),frontCells=new Map();
 for(const {p,matrix} of parts){const mat=p.getMaterial(),name=mat?.getName()??'';if(!/light|lamp|red_g|red_glass/i.test(name)||/interior|gauge|orange|amber|indicator|reverse|clear/i.test(name))continue;
 const tex=mat.getBaseColorTexture(),pos=p.getAttribute('POSITION'),uv=p.getAttribute('TEXCOORD_'+(mat.getBaseColorTextureInfo()?.getTexCoord()??0));if(p.getMode()!==4)continue;
 let im;if(tex?.getImage()&&uv){im=cache.get(tex);if(!im){im=await sharp(tex.getImage()).ensureAlpha().raw().toBuffer({resolveWithObject:true});cache.set(tex,im);}}
 const idx=p.getIndices(),count=idx?.getCount()??pos.getCount(),factor=mat.getBaseColorFactor();
 for(let i=0;i+2<count;i+=3){const v=[],u=[];for(let k=0;k<3;k++){const a=[],b=[],n=idx?idx.getScalar(i+k):i+k;pos.getElement(n,a);if(uv)uv.getElement(n,b);v.push(new T.Vector3().fromArray(a).applyMatrix4(matrix).applyMatrix4(rot));u.push(b);}
 for(let a=0;a<=5;a++)for(let b=0;b<=5-a;b++){const w=[a/5,b/5,1-(a+b)/5],q=new T.Vector3();for(let k=0;k<3;k++)q.addScaledVector(v[k],w[k]);q.set((q.x-center.x)*flip/length,(q.y-box.min.y)/length,(q.z-center.z)*flip/length);if(Math.abs(q.z)<.30||Math.abs(q.x)<.06||q.y<.05||q.y>.38)continue;
 let rgb=factor.slice(0,3).map(x=>255*x);if(im){const {data,info}=im,x=u.reduce((s,p,k)=>s+p[0]*w[k],0),y=u.reduce((s,p,k)=>s+p[1]*w[k],0),j=(Math.min(info.height-1,Math.floor(((y%1+1)%1)*info.height))*info.width+Math.min(info.width-1,Math.floor(((x%1+1)%1)*info.width)))*info.channels;if(data[j+3]<128)continue;rgb=rgb.map((x,k)=>x*data[j+k]/255);}
 const [r,g,bl]=rgb;const rear=q.z>0;if(rear?(r<65||r<g*2.2||r<bl*1.6):(Math.min(r,g,bl)<100||Math.max(r,g,bl)-Math.min(r,g,bl)>65))continue;const target=rear?cells:frontCells;const key=q.toArray().map(x=>Math.round(x/.015)).join(','),cell=target.get(key)??{n:0,sum:new T.Vector3(),material:name};cell.n++;cell.sum.add(q);target.set(key,cell);
 }}}
 const summarize=map=>{const candidates=[...map.values()].sort((a,b)=>b.n-a.n).map(c=>({count:c.n,center:c.sum.divideScalar(c.n).toArray(),material:c.material}));return {left:candidates.filter(c=>c.center[0]<0).slice(0,12),right:candidates.filter(c=>c.center[0]>0).slice(0,12)};};
 const rear=summarize(cells),front=summarize(frontCells);report.push({id,rear,front});console.log('STOCK_REAR_LAMP '+JSON.stringify({id,...rear}));console.log('STOCK_FRONT_LAMP '+JSON.stringify({id,...front}));
}
await mkdir('artifacts',{recursive:true});await writeFile('artifacts/stock-optics.json',JSON.stringify(report,null,2));
