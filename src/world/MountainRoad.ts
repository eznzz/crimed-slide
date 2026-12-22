import * as T from 'three';
import {asphaltMicrostructure} from './AsphaltPBR';
import {CHUNK,HALF_WIDTH,point,terrainAt} from './MountainProfile';
export class MountainRoad {
 readonly root=new T.Group();
 private chunks=new Map<number,T.Group>();
 private center=NaN;
 private asphalt=new T.MeshStandardMaterial({color:0x34363a,roughness:.94});
 private earth=new T.MeshStandardMaterial({color:0x343d35,roughness:1,side:T.DoubleSide});
 private paint=new T.MeshStandardMaterial({color:0xbdb9a0,roughness:.9});
 private rail=new T.MeshStandardMaterial({color:0x81858a,metalness:.65,roughness:.55});
 private tree=new T.MeshStandardMaterial({color:0x26372c,roughness:1});
 private treeGeo=new T.ConeGeometry(1,1,7);
 constructor(pbrAsphalt=true){const tex=new T.TextureLoader().load(import.meta.env.BASE_URL+'textures/asphalt_pit_lane_diff_1k.jpg');tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;this.asphalt.map=tex;if(pbrAsphalt){const maps=asphaltMicrostructure();this.asphalt.normalMap=maps.normalMap;this.asphalt.roughnessMap=maps.roughnessMap;this.asphalt.normalScale.set(.65,.65);this.asphalt.metalness=0;this.asphalt.roughness=1;tex.anisotropy=4;}this.asphalt.needsUpdate=true;}
 private strip(id:number,offsets:number[],ground:boolean,material:T.Material,lift=0){const pos:number[]=[],uv:number[]=[],idx:number[]=[];const rows=96;for(let i=0;i<=rows;i++){const s=id*CHUNK+i*CHUNK/rows;for(const o of offsets){const p=point(s,o);pos.push(p.x,(ground?terrainAt(s,o):p.y)+lift,p.z);uv.push(o/2,s/2);}if(i)for(let j=0;j<offsets.length-1;j++){const a=(i-1)*offsets.length+j,b=a+offsets.length;idx.push(a,a+1,b,b,a+1,b+1);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return new T.Mesh(g,material);}
 private make(id:number){const g=new T.Group();g.add(this.strip(id,[-HALF_WIDTH,0,HALF_WIDTH],false,this.asphalt),this.strip(id,[-10,-7,-5.5,-HALF_WIDTH],true,this.earth),this.strip(id,[HALF_WIDTH,5.5,7,10],true,this.earth));for(const o of [-HALF_WIDTH+.25,HALF_WIDTH-.25])g.add(this.strip(id,[o-.055,o+.055],false,this.paint,.018));for(const o of [-HALF_WIDTH-.6,HALF_WIDTH+.6])g.add(this.strip(id,[o-.09,o+.09],false,this.rail,.65));const trees=new T.InstancedMesh(this.treeGeo,this.tree,64),dummy=new T.Object3D();for(let i=0;i<64;i++){const s=id*CHUNK+(i+.5)*CHUNK/64,o=(i%2?1:-1)*(7+((Math.sin(id*91+i*73)*43758)%1+1)*1.5),p=point(s,o),h=5+3*Math.abs(Math.sin(i*9+id));dummy.position.set(p.x,terrainAt(s,o)+h/2,p.z);dummy.scale.set(h*.22,h,h*.22);dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);}g.add(trees);return g;}
 update(s:number){if(!Number.isFinite(s)||Math.abs(s)>1e8)return;const center=Math.floor(s/CHUNK);if(center===this.center)return;this.center=center;for(let id=center-3;id<=center+5;id++)if(!this.chunks.has(id)){const g=this.make(id);this.chunks.set(id,g);this.root.add(g);}for(const [id,g] of this.chunks)if(id<center-3||id>center+5){this.root.remove(g);g.traverse(o=>{if(o instanceof T.Mesh&&o.geometry!==this.treeGeo)o.geometry.dispose();if(o instanceof T.InstancedMesh)o.dispose();});this.chunks.delete(id);}}
}
