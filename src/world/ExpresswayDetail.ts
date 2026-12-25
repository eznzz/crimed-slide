import {roadPaint,hqTexture} from './RoadPaint';
import * as T from 'three';
import {fixtureDiffuser,fixtureHousing,fixtureHalo} from './FixtureDiffuser';
import {CHUNK,HALF_WIDTH,point,isUnderpassChunk,UNDERPASS_FIXTURE_SPACING,UNDERPASS_FIXTURE_OFFSET,UNDERPASS_FIXTURE_HEIGHT,UNDERPASS_DIFFUSER_THICKNESS,FIXTURE_HALO_GAP} from './ExpresswayProfile';
export function roadDetailTextures(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d')!;const data=ctx.createImageData(256,256);let seed=71;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=100+(seed>>>24)*.48;const i=(y*256+x)*4;data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=255;}
 ctx.putImageData(data,0,0);const bump=new T.CanvasTexture(canvas);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(3,3);return bump;
}
export class ExpresswayDetail{
 private marking=roadPaint(true);
 private amberPanel=new T.MeshStandardMaterial({color:0x74716a,roughness:.82,emissive:0x5b3210,emissiveIntensity:.24});
 private amberLamp=new T.MeshBasicMaterial({color:0xffb35b});
 private underConcrete=new T.MeshStandardMaterial({color:0x858e89,roughness:.96,emissive:0x304b39,emissiveIntensity:.23});
 private lampHousing=new T.MeshStandardMaterial({map:fixtureHousing(),roughness:.72,metalness:.25});
 private underHalo=fixtureHalo(0xc9f2d4);private underHaloGeometry=new T.PlaneGeometry(1,1);
 private underLamp=new T.MeshBasicMaterial({color:0xc9f2d4,map:fixtureDiffuser()});
 private chevron= hqTexture('chevron_right');
 private leftSign=this.curveSign(true);private rightSign=this.curveSign(false);
 private curveSign(left:boolean){const map=this.chevron.clone();map.wrapS=map.wrapT=T.ClampToEdgeWrapping;if(left){map.repeat.x=-1;map.offset.x=1;}return new T.MeshStandardMaterial({map,roughness:.78,metalness:0});}
 private signBack=new T.MeshStandardMaterial({color:0x9ca3a6,roughness:.8,metalness:.45});
 private tunnelWhite=new T.MeshBasicMaterial({color:0xe8f2ff});
 private tunnelDark=new T.MeshStandardMaterial({color:0x343e45,roughness:.85});
 private tunnelService=new T.MeshStandardMaterial({color:0x65727b,roughness:.8,metalness:.25});
 private box=new T.BoxGeometry(1,1,1);
 private rubber=new T.MeshStandardMaterial({color:0x25282b,roughness:.96,transparent:true,opacity:.22,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 private seam=new T.MeshStandardMaterial({color:0x36383a,roughness:1});
 private steel=new T.MeshStandardMaterial({color:0x828b91,metalness:.55,roughness:.65});
 private reflector=new T.MeshBasicMaterial({color:0xffd18a});
 private concrete=new T.MeshStandardMaterial({color:0x777b7e,roughness:.95});
 add(g:T.Group,id:number,inside:boolean,pavementFx=false,tunnelV2=false){
 const a=id*CHUNK,d=new T.Object3D();
 const params=new URLSearchParams(location.search),newPanels=params.get('noisePanels')!=='0',newBarriers=newPanels||params.get('smoothBarriers')!=='0';
 type Instance={s:number;o:number;y:number;x:number;h:number;z:number;angle?:number};const batches=new Map<T.Material,Instance[]>();
 const batch=(mat:T.Material,items:{s:number;o:number;y:number;x:number;h:number;z:number;angle?:number}[])=>{if(!items.length)return;const list=batches.get(mat)??[];for(const item of items)list.push(item);batches.set(mat,list);};
 const flush=()=>{for(const [mat,items] of batches){const mesh=new T.InstancedMesh(mat===this.underHalo?this.underHaloGeometry:this.box,mat,items.length);items.forEach((v,i)=>{const p=point(v.s,v.o),q=point(v.s+1,v.o);d.position.set(p.x,p.y+v.y,p.z);d.rotation.set(0,Math.atan2(p.x-q.x,p.z-q.z)+(v.angle??0),0);if(mat===this.underHalo)d.rotateX(Math.PI/2);d.scale.set(v.x,v.h,v.z);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);});mesh.computeBoundingSphere();g.add(mesh);}};
 type Item={s:number;o:number;y:number;x:number;h:number;z:number;angle?:number};const tracks:Item[]=[],seams:Item[]=[],rails:Item[]=[],reflectors:Item[]=[],beams:Item[]=[],markings:Item[]=[],panels:Item[]=[],frames:Item[]=[],amberLights:Item[]=[];
 const zone=((id%12)+12)%12,amber=zone<=2,underpass=isUnderpassChunk(id);
 const urban=zone>=8;const gantry:Item[]=[],leftBoards:Item[]=[],rightBoards:Item[]=[],routeBoards:Item[]=[];
 if(urban&&!inside){for(let s=a+12;s<a+CHUNK-8;s+=16){const p=point(s),before=point(s-8),after=point(s+8),turn=after.x+before.x-2*p.x;const side=turn>0?-1:1;if(Math.abs(turn)>.035){const o=side*(HALF_WIDTH+.43);(turn>0?rightBoards:leftBoards).push({s,o,y:1.55,x:.45,h:.60,z:.025});gantry.push({s:s+.07,o,y:1.22,x:.065,h:.62,z:.065});}}}

 batch(this.steel,gantry);batch(this.leftSign,leftBoards);batch(this.rightSign,rightBoards);
 const deck:Item[]=[],columns:Item[]=[],utilities:Item[]=[],greenLights:Item[]=[],lampBodies:Item[]=[];
 if(underpass&&!inside){for(let s=a+2;s<a+CHUNK;s+=4){deck.push({s,o:0,y:7.25,x:15.6,h:.65,z:4.08});for(const side of [-1,1])utilities.push({s,o:side*4.8,y:6.78,x:.16,h:.18,z:4.08});}for(let s=a+UNDERPASS_FIXTURE_SPACING/2;s<a+CHUNK;s+=UNDERPASS_FIXTURE_SPACING){deck.push({s,o:0,y:6.55,x:15.4,h:.65,z:.55});for(const side of [-1,1]){lampBodies.push({s,o:side*UNDERPASS_FIXTURE_OFFSET,y:UNDERPASS_FIXTURE_HEIGHT+.15,x:.52,h:.18,z:2.25},{s,o:side*UNDERPASS_FIXTURE_OFFSET,y:6.48,x:.12,h:.22,z:.16});greenLights.push({s,o:side*UNDERPASS_FIXTURE_OFFSET,y:UNDERPASS_FIXTURE_HEIGHT,x:.42,h:UNDERPASS_DIFFUSER_THICKNESS,z:2.1});if(Math.round((s-a-UNDERPASS_FIXTURE_SPACING/2)/UNDERPASS_FIXTURE_SPACING)%2===0){columns.push({s,o:side*7.0,y:3.35,x:1.05,h:6.7,z:1.3},{s,o:side*7.0,y:.35,x:1.65,h:.7,z:1.9},{s,o:side*7.0,y:6.35,x:1.7,h:.6,z:2.1});}}}}
 batch(this.underConcrete,deck.concat(columns));batch(this.steel,utilities);batch(this.lampHousing,lampBodies);batch(this.underLamp,greenLights);batch(this.underHalo,greenLights.map(v=>({...v,y:v.y-v.h/2-FIXTURE_HALO_GAP,x:.62,h:2.55,z:1})));
 
 const arrowPositions:number[]=[],arrowIndices:number[]=[],arrowUV:number[]=[];
 for(let s=a+24;s<a+CHUNK-8;s+=80)for(const o of [-3.25,0,3.25]){
  const base=arrowPositions.length/3;
  for(const [x,z] of [[-.12,-1.7],[.12,-1.7],[.12,.45],[.55,.45],[0,1.7],[-.55,.45],[-.12,.45]]){
   const p=point(s+z,o+x);arrowPositions.push(p.x,p.y+.035,p.z);arrowUV.push((x+.55)/1.1,(z+1.7)/3.4);
  }
  for(const i of [0,1,2,0,2,6,3,4,5])arrowIndices.push(base+i);
 }
 const arrows=new T.BufferGeometry();arrows.setAttribute('position',new T.Float32BufferAttribute(arrowPositions,3));arrows.setAttribute('uv',new T.Float32BufferAttribute(arrowUV,2));arrows.setIndex(arrowIndices);arrows.computeVertexNormals();g.add(new T.Mesh(arrows,this.marking));
 if(amber&&!inside&&!newPanels){for(let s=a+1;s<a+CHUNK;s+=2)for(const side of [-1,1]){panels.push({s,o:side*(HALF_WIDTH+.20),y:2.65,x:.16,h:3.2,z:1.98});frames.push({s:s-1,o:side*(HALF_WIDTH+.12),y:2.65,x:.16,h:3.3,z:.09});}for(let s=a+4;s<a+CHUNK;s+=8)for(const side of [-1,1]){frames.push({s,o:side*(HALF_WIDTH+.1),y:4.25,x:.24,h:.15,z:7.96});amberLights.push({s,o:side*(HALF_WIDTH-.04),y:3.9,x:.18,h:.13,z:1.1});}}
 batch(this.marking,markings);batch(this.amberPanel,panels);batch(this.steel,frames);batch(this.amberLamp,amberLights);
 for(let s=a+2;s<a+CHUNK;s+=4){for(const lane of [-3.7,0,3.7])for(const side of [-1,1])tracks.push({s,o:lane+side*.78,y:.012,x:.22,h:.008,z:3.98});}
 for(let s=a+8;s<a+CHUNK;s+=16){seams.push({s,o:0,y:.016,x:HALF_WIDTH*2-.2,h:.012,z:.035});for(const side of [-1,1]){if(inside)reflectors.push({s,o:side*(HALF_WIDTH-.13),y:1.12,x:.08,h:.09,z:.16});if(inside&&!tunnelV2)beams.push({s,o:side*(HALF_WIDTH-.13),y:2.9,x:.18,h:5.8,z:.28});}}
 if(!inside&&!newBarriers)for(let s=a+2;s<a+CHUNK;s+=4)for(const side of [-1,1])rails.push({s,o:side*(HALF_WIDTH-.04),y:.78,x:.13,h:.19,z:4.03});
 if(inside&&!tunnelV2)for(let s=a+8;s<a+CHUNK;s+=16)beams.push({s,o:0,y:5.55,x:HALF_WIDTH*2,h:.35,z:.42});
 const cable:Item[]=[],vents:Item[]=[],fixtures:Item[]=[],service:Item[]=[],recess:Item[]=[];
 if(inside&&!tunnelV2){for(let s=a+2;s<a+CHUNK;s+=4)for(const side of [-1,1]){cable.push({s,o:side*(HALF_WIDTH-.24),y:4.85,x:.13,h:.18,z:3.94},{s,o:side*(HALF_WIDTH-.24),y:4.53,x:.10,h:.10,z:3.94});}for(let s=a+4;s<a+CHUNK;s+=8)for(const side of [-1,1]){fixtures.push({s,o:side*2.7,y:5.48,x:.23,h:.08,z:2.5});service.push({s,o:side*2.7,y:5.57,x:.32,h:.10,z:2.7});}for(let s=a+12;s<a+CHUNK;s+=32){vents.push({s,o:0,y:5.38,x:2.0,h:.22,z:1.2});for(let j=0;j<7;j++)service.push({s:s-.45+j*.15,o:0,y:5.25,x:1.85,h:.045,z:.045});for(const side of [-1,1]){recess.push({s,o:side*(HALF_WIDTH+.48),y:1.35,x:.055,h:2.3,z:1.25});service.push({s,o:side*(HALF_WIDTH+.38),y:1.25,x:.08,h:1.8,z:.85});fixtures.push({s,o:side*(HALF_WIDTH+.30),y:2.65,x:.10,h:.12,z:.75});}}}
 batch(this.tunnelDark,vents.concat(recess));batch(this.tunnelService,cable.concat(service));batch(this.tunnelWhite,fixtures);
 if(pavementFx){batch(this.rubber,tracks);batch(this.seam,seams);}batch(this.steel,rails);batch(this.reflector,reflectors);batch(this.concrete,beams);flush();
 }
 dispose(){this.underHaloGeometry.dispose();this.chevron.dispose();this.box.dispose();for(const m of [this.rubber,this.seam,this.steel,this.reflector,this.concrete,this.marking,this.amberPanel,this.amberLamp,this.underConcrete,this.lampHousing,this.underHalo,this.underLamp,this.leftSign,this.rightSign,this.signBack,this.tunnelWhite,this.tunnelDark,this.tunnelService]){if(m instanceof T.MeshBasicMaterial||m instanceof T.MeshStandardMaterial)m.map?.dispose();m.dispose();}}
}
