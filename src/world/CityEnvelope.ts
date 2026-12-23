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
