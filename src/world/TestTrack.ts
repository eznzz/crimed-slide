import * as T from 'three';
import {TRACK_WIDTH,TRACK_LENGTH} from './TrackSurface';
import {asphaltMaterial} from './AsphaltMaterial';
type Item={x:number;y:number;z:number;a:number;sx?:number;sy?:number;sz?:number;color?:number};
function batch(root:T.Group,geometry:T.BufferGeometry,material:T.Material,items:Item[],name=''){
 if(!items.length)return;
 const mesh=new T.InstancedMesh(geometry,material,items.length),o=new T.Object3D();
 items.forEach((v,i)=>{o.position.set(v.x,v.y,v.z);o.rotation.y=v.a;o.scale.set(v.sx??1,v.sy??1,v.sz??1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(v.color!==undefined)mesh.setColorAt(i,new T.Color(v.color));});
 mesh.name=name;mesh.computeBoundingSphere();root.add(mesh);
}
export function createTestTrack():T.Group{
 const root=new T.Group();
 const ground=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:0x202329,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.02;root.add(ground);
 const road=new T.Mesh(new T.PlaneGeometry(TRACK_WIDTH,TRACK_LENGTH),asphaltMaterial());road.rotation.x=-Math.PI/2;road.name='arena-asphalt';root.add(road);
 const blocks:Item[]=[],boxes:Item[]=[],rails:Item[]=[],doors:Item[]=[],ribs:Item[]=[],locks:Item[]=[],warehouses:Item[]=[];
 let seed=8123;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const block=(x:number,z:number,a:number)=>blocks.push({x,y:0,z,a,color:[0x777777,0x99938b,0xb6b0a5,0x8c9395][Math.floor(rnd()*4)]});
 for(const side of [-1,1]){for(let z=-76;z<=76;z+=4)block(side*49,z,Math.PI/2);for(let x=-46;x<=46;x+=4)block(x,side*79,0);}
 const shape=new T.Shape();shape.moveTo(-.43,0);shape.lineTo(.43,0);shape.lineTo(.43,.2);shape.lineTo(.19,.62);shape.lineTo(.16,.88);shape.lineTo(-.16,.88);shape.lineTo(-.19,.62);shape.lineTo(-.43,.2);shape.closePath();
 const barrier=new T.ExtrudeGeometry(shape,{depth:3.8,bevelEnabled:false});barrier.translate(0,0,-1.9);barrier.rotateY(Math.PI/2);
 batch(root,barrier,new T.MeshStandardMaterial({color:0xffffff,roughness:.95}),blocks,'arena-concrete');
 const colors=[0x963c32,0x34576b,0x8b794a,0x58685d,0x777b80];
 function container(x:number,z:number,a:number,y:number,length:number){
 const h=2.59,w=2.44,color=colors[Math.floor(rnd()*colors.length)];
 const part=(list:Item[],lx:number,ly:number,lz:number,sx:number,sy:number,sz:number,c?:number)=>list.push({x:x+Math.cos(a)*lx+Math.sin(a)*lz,y:y+ly,z:z-Math.sin(a)*lx+Math.cos(a)*lz,a,sx,sy,sz,color:c});
 part(boxes,0,h/2,0,length,h,w,color);
 for(const side of [-1,1]){
 for(const end of [-1,1])part(rails,end*(length/2-.06),h/2,side*(w/2+.015),.12,h,.12,0x777777);
 for(const level of [.06,h-.06])part(rails,0,level,side*(w/2+.015),length,.12,.12,0x777777);
 for(let i=-length/2+.25;i<length/2-.2;i+=.3)part(ribs,i,h/2,side*(w/2+.025),.075,h-.24,.055,color);
 part(doors,length/2+.025,h/2,side*.59,.06,h-.24,1.12,color);
 part(locks,length/2+.075,h/2,side*.7,.065,h-.35,.055,0x999999);
 }
 }
 for(const side of [-1,1]){for(let z=-68;z<=68;z+=15){const length=rnd()<.4?6.06:12.19;container(side*55,z,Math.PI/2,0,length);if(rnd()<.65)container(side*55,z,Math.PI/2,2.59,length);}
 for(let x=-39;x<=39;x+=15){container(x,side*85,0,0,12.19);if(rnd()<.55)container(x,side*85,0,2.59,12.19);}
 warehouses.push({x:side*78,y:5,z:0,a:0,sx:18,sy:10,sz:95,color:0x333943});}
 const cube=new T.BoxGeometry(1,1,1);
 batch(root,cube,new T.MeshStandardMaterial({color:0xffffff,roughness:.83,metalness:.25}),boxes,'arena-metal');
 batch(root,cube,new T.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:.4}),ribs);
 batch(root,cube,new T.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:.4}),doors);
 batch(root,cube,new T.MeshStandardMaterial({color:0xffffff,roughness:.75,metalness:.5}),rails);
 batch(root,cube,new T.MeshStandardMaterial({color:0xffffff,roughness:.65,metalness:.6}),locks);
 batch(root,cube,new T.MeshStandardMaterial({color:0xffffff,roughness:1}),warehouses);
 return root;
}
