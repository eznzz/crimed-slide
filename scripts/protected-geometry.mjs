// Canonical oriented triangle multiset, independent of vertex numbering,
// triangle order and cyclic rotation. Reversed winding is not equivalent.
export function canonicalTriangles(positions,indices){
 const count=indices?.length??positions.length/3;
 if(count%3||positions.length%3)throw new Error('Invalid triangle buffer');
 const vertex=i=>{
  if(!Number.isInteger(i)||i<0||i>=positions.length/3)throw new Error('Invalid vertex index');
  const xyz=[positions[i*3],positions[i*3+1],positions[i*3+2]];
  if(!xyz.every(Number.isFinite))throw new Error('Invalid position');
  return xyz.map(v=>String(Math.round(v*1e6))).join(',');
 };
 const result=[];
 for(let i=0;i<count;i+=3){
  const a=vertex(indices?.[i]??i),b=vertex(indices?.[i+1]??i+1),c=vertex(indices?.[i+2]??i+2);
  result.push([a+';'+b+';'+c,b+';'+c+';'+a,c+';'+a+';'+b].sort()[0]);
 }
 return result.sort();
}
