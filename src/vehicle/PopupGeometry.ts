import * as T from 'three';
// Select whole triangles only; reject any triangle crossing the candidate region.
// The source mesh is never mutated. Coordinates are in the supplied reference frame.
export function partitionPopupGeometry(source:T.BufferGeometry,transform:T.Matrix4,region:T.Box3){
 const g=source.index?source.toNonIndexed():source.clone(),p=g.getAttribute('position');
 const selected:number[]=[],remaining:number[]=[],v=new T.Vector3();
 for(let i=0;i+2<p.count;i+=3){let inside=0;for(let j=0;j<3;j++){v.fromBufferAttribute(p,i+j).applyMatrix4(transform);if(region.containsPoint(v))inside++;}
 if(inside>0&&inside<3){g.dispose();return undefined;}
 (inside===3?selected:remaining).push(i,i+1,i+2);}
 if(!selected.length||!remaining.length){g.dispose();return undefined;}
 const make=(indices:number[])=>{const out=new T.BufferGeometry();for(const name of Object.keys(g.attributes)){const a=g.getAttribute(name);const values=new Float32Array(indices.length*a.itemSize);for(let i=0;i<indices.length;i++)for(let j=0;j<a.itemSize;j++)values[i*a.itemSize+j]=a.getComponent(indices[i],j);out.setAttribute(name,new T.BufferAttribute(values,a.itemSize));}out.computeBoundingBox();out.computeBoundingSphere();return out;};
 // Restrict trial utility to simple static single-material geometry.
 if(source.groups.length>1||Object.keys(source.morphAttributes).length||source.hasAttribute('skinIndex')||source.hasAttribute('skinWeight')){g.dispose();return undefined;}
 const result={moving:make(selected),fixed:make(remaining)};g.dispose();return result;
}
