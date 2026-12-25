import * as T from 'three';
// Select whole triangles only; reject any triangle crossing the candidate region.
// The source mesh is never mutated. Coordinates are in the supplied reference frame.
export function partitionPopupGeometry(source:T.BufferGeometry,transform:T.Matrix4,region:T.Box3,connected=false,allowAll=false,ignoreCrossing=false){
 const g=source.index?source.toNonIndexed():source.clone(),p=g.getAttribute('position');
 const selected:number[]=[],remaining:number[]=[],v=new T.Vector3();
 const roots=Array.from({length:p.count},(_,i)=>i),keys=new Map<string,number>(),points:T.Vector3[]=[];
 const find=(i:number)=>{while(roots[i]!==i){roots[i]=roots[roots[i]];i=roots[i];}return i;};
 const join=(a:number,b:number)=>{roots[find(a)]=find(b);};
 const accepted=new Set<number>();
 if(connected){for(let i=0;i<p.count;i++){const q=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(transform);points.push(q);const key=q.toArray().map(x=>Math.round(x*100000)).join(',');const old=keys.get(key);if(old!==undefined)join(i,old);else keys.set(key,i);}
 for(let i=0;i+2<p.count;i+=3){join(i,i+1);join(i,i+2);}
 const boxes=new Map<number,T.Box3>();for(let i=0;i<p.count;i++){const k=find(i),b=boxes.get(k)??new T.Box3();b.expandByPoint(points[i]);boxes.set(k,b);}for(const [k,b] of boxes)if(region.containsBox(b))accepted.add(k);}
 for(let i=0;i+2<p.count;i+=3){if(connected){(accepted.has(find(i))?selected:remaining).push(i,i+1,i+2);continue;}let inside=0;for(let j=0;j<3;j++){v.fromBufferAttribute(p,i+j).applyMatrix4(transform);if(region.containsPoint(v))inside++;}
 if(!ignoreCrossing&&inside>0&&inside<3){g.dispose();return undefined;}
 (inside===3?selected:remaining).push(i,i+1,i+2);}
 if(!selected.length||(!remaining.length&&!allowAll)){g.dispose();return undefined;}
 const make=(indices:number[])=>{const out=new T.BufferGeometry();for(const name of Object.keys(g.attributes)){const a=g.getAttribute(name);const values=new Float32Array(indices.length*a.itemSize);for(let i=0;i<indices.length;i++)for(let j=0;j<a.itemSize;j++)values[i*a.itemSize+j]=a.getComponent(indices[i],j);out.setAttribute(name,new T.BufferAttribute(values,a.itemSize));}out.computeBoundingBox();out.computeBoundingSphere();return out;};
 // Restrict trial utility to simple static single-material geometry.
 if(source.groups.length>1||Object.keys(source.morphAttributes).length||source.hasAttribute('skinIndex')||source.hasAttribute('skinWeight')){g.dispose();return undefined;}
 const result={moving:make(selected),fixed:make(remaining)};g.dispose();return result;
}
