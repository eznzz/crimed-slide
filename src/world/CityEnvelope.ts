import * as T from 'three';
export type CityBox={x:number;y:number;z:number;width:number;height:number;depth:number};
/** Conservative three-band envelope. Adjacent bands overlap at their boundary;
 * empty or degenerate bands retain the original footprint. */
export function cityEnvelope(points:number[],width:number,height:number,depth:number):CityBox[]{
 const box:CityBox={x:0,y:height/2,z:0,width,height,depth};
 if(!(width>0&&height>0&&depth>0)||points.length<12)return [box];
 const result:CityBox[]=[];
 for(let i=0;i<3;i++){
  const lo=height*i/3,hi=height*(i+1)/3;
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(let j=0;j+2<points.length;j+=3){const y=points[j+1];if(y<lo||y>hi)continue;minX=Math.min(minX,points[j]);maxX=Math.max(maxX,points[j]);minZ=Math.min(minZ,points[j+2]);maxZ=Math.max(maxZ,points[j+2]);}
  if(!(maxX-minX>width*.15&&maxZ-minZ>depth*.15)){minX=-width/2;maxX=width/2;minZ=-depth/2;maxZ=depth/2;}
  result.push({x:(minX+maxX)/2,y:(lo+hi)/2,z:(minZ+maxZ)/2,width:maxX-minX,height:hi-lo,depth:maxZ-minZ});
 }
 // Preserve exact outer bounds even when sparse source vertices miss a band.
 const minX=Math.min(...result.map(b=>b.x-b.width/2)),maxX=Math.max(...result.map(b=>b.x+b.width/2));
 const minZ=Math.min(...result.map(b=>b.z-b.depth/2)),maxZ=Math.max(...result.map(b=>b.z+b.depth/2));
 if(Math.abs(minX+width/2)>1e-4||Math.abs(maxX-width/2)>1e-4||Math.abs(minZ+depth/2)>1e-4||Math.abs(maxZ-depth/2)>1e-4)return [box];
 if(result.every(b=>Math.abs(b.width-width)<1e-4&&Math.abs(b.depth-depth)<1e-4&&Math.abs(b.x)<1e-4&&Math.abs(b.z)<1e-4))return [box];
 return result;
}

export type CityShape={width:number;depth:number;height:number;boxes:CityBox[]};
export function extractCityShapes(scene:T.Object3D):CityShape[]{
 scene.updateMatrixWorld(true);const groups:T.Object3D[]=[];
 scene.traverse(o=>{if(/Low.poly.Building.[1-7].*by.JJ|Low.poly.city.block1/i.test(o.name))groups.push(o);});
 const shapes:CityShape[]=[];
 for(const group of groups){
  const bounds=new T.Box3().setFromObject(group);if(bounds.isEmpty())continue;
  const center=bounds.getCenter(new T.Vector3());center.y=bounds.min.y;
  const offset=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z),points:number[]=[];let parts=0;
  group.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;parts++;const pos=o.geometry.getAttribute('position'),matrix=offset.clone().multiply(o.matrixWorld),v=new T.Vector3();for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyMatrix4(matrix);points.push(v.x,v.y,v.z);}});
  if(parts){const width=bounds.max.x-bounds.min.x,depth=bounds.max.z-bounds.min.z,height=bounds.max.y-bounds.min.y;shapes.push({width,depth,height,boxes:cityEnvelope(points,width,height,depth)});}
 }
 return shapes;
}
export function validCityShapes(value:unknown):value is CityShape[]{
 if(!Array.isArray(value)||value.length!==8)return false;
 return value.every(s=>s&&[s.width,s.depth,s.height].every(n=>Number.isFinite(n)&&n>0)&&Array.isArray(s.boxes)&&s.boxes.length>=1&&s.boxes.length<=3&&s.boxes.every((b:CityBox)=>b&&[b.x,b.y,b.z,b.width,b.height,b.depth].every(Number.isFinite)&&b.width>0&&b.height>0&&b.depth>0));
}
