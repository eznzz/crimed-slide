import * as T from 'three';
export function addVegetation(root:T.Group){
 const count=180;
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.13,.22,1,6),new T.MeshStandardMaterial({color:0x554638}),count);
 const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:1}),count);
 const o=new T.Object3D();let seed=9842;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<count;i++){
  let x=0,z=0;do{x=(rand()-.5)*280;z=(rand()-.5)*280;}while(Math.abs(x)<57&&Math.abs(z)<87);
  const h=4+rand()*5,r=1.5+rand()*1.7;
  o.position.set(x,h*.5,z);o.scale.set(1,h,1);o.updateMatrix();trunks.setMatrixAt(i,o.matrix);
  o.position.set(x,h,z);o.scale.set(r,h*.43,r);o.updateMatrix();crowns.setMatrixAt(i,o.matrix);
  crowns.setColorAt(i,new T.Color().setHSL(.24+rand()*.07,.3+rand()*.2,.19+rand()*.13));
 }
 root.add(trunks,crowns);
}
