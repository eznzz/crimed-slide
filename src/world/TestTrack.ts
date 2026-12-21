import * as T from 'three';
import {TRACK_WIDTH,TRACK_LENGTH} from './TrackSurface';
import {asphaltMaterial} from './AsphaltMaterial';
function batch(root:T.Group,geometry:T.BufferGeometry,material:T.Material,items:number[][]){
 const mesh=new T.InstancedMesh(geometry,material,items.length),o=new T.Object3D();
 items.forEach(([x,y,z,angle],i)=>{o.position.set(x,y,z);o.rotation.y=angle; o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
 mesh.computeBoundingSphere();root.add(mesh);return mesh;
}
export function createTestTrack():T.Group{
 const root=new T.Group();
 const ground=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:0x282b30,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.02;root.add(ground);
 const road=new T.Mesh(new T.PlaneGeometry(TRACK_WIDTH,TRACK_LENGTH),asphaltMaterial());road.rotation.x=-Math.PI/2;road.name='arena-asphalt';root.add(road);
 const blocks:number[][]=[],containers:number[][]=[];
 for(const side of [-1,1]){
 for(let z=-77;z<=77;z+=4)blocks.push([side*49,.45,z,Math.PI/2]);
 for(let x=-46;x<=46;x+=4)blocks.push([x,.45,side*79,0]);
 for(let z=-72;z<=72;z+=13)containers.push([side*55,1.3,z,Math.PI/2]);
 for(let x=-42;x<=42;x+=14)containers.push([x,1.3,side*85,0]);
 }
 batch(root,new T.BoxGeometry(3.8,.9,.85),new T.MeshStandardMaterial({color:0x777a78,roughness:.95}),blocks).name='arena-concrete';
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d')!;
 c.fillStyle='#777777';c.fillRect(0,0,512,128);
 for(let x=0;x<512;x+=16){c.fillStyle='#555555';c.fillRect(x,0,3,128);c.fillStyle='#aaaaaa';c.fillRect(x+3,0,2,128);}
 c.fillStyle='#444444';c.fillRect(0,0,512,5);c.fillRect(0,123,512,5);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const geo=new T.BoxGeometry(12,2.6,2.5);
 const palette=[0x963c32,0x34576b,0x8b794a,0x58685d];
 palette.forEach((color,i)=>batch(root,geo,new T.MeshStandardMaterial({color,map:tex,roughness:.83,metalness:.25}),containers.filter((_,j)=>j%4===i)).name='arena-metal');
 return root;
}
