import {localMeshBounds} from './LocalMeshBounds';
import {calibrationProfiles,calibrationMarker} from './VehicleCalibration';
import * as T from 'three';
import {spiritRLightKind} from './SpiritRMaterials';
import {PopupHeadlights} from './PopupHeadlights';
import {cars} from './CarCatalog';
let glintTexture:T.DataTexture|undefined;
function rearGlintTexture(){if(glintTexture)return glintTexture;const n=64,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=((x+.5)/n*2-1)**2+((y+.5)/n*2-1)**2,i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*Math.exp(-5*r)*Math.max(0,1-r));}glintTexture=new T.DataTexture(data,n,n);glintTexture.minFilter=glintTexture.magFilter=T.LinearFilter;glintTexture.needsUpdate=true;return glintTexture;}
// UV audit candidates in aligned model coordinates divided by catalog length.
// Source UV audit: non-popup front candidates, normalized by catalog length.
const stockFrontUV:Record<string,[number,number,number]>={
 'stock-z432':[.1572,.1652,-.4020],
 'stock-abarth':[.1647,.1965,-.4063],
 'stock-brz':[.1193,.1461,-.4152],
 'stock-s13':[.1486,.1374,-.4530],
 'stock-evo6':[.1041,.1354,-.4502],
 'stock-s15':[.1080,.1353,-.4542],
 'stock-r34':[.1326,.1260,-.4395],
 'stock-sti':[.1476,.1338,-.4317],
 'stock-m3':[.1034,.1349,-.4443],
};
const stockRearUV:Record<string,[number,number,number]>={
 'stock-z432':[.146,.164,.482],
 'stock-ae86':[.151,.169,.475],
 'stock-fc3s':[.135,.164,.468],
 'stock-s13':[.150,.152,.463],
 'stock-nsx':[.133,.183,.472],
 'stock-evo6':[.149,.225,.463],
 'stock-s15':[.1034,.1771,.4801],
 'stock-r34':[.149,.180,.465],
 'stock-sti':[.150,.195,.446],
 'stock-m3':[.118,.197,.467],
 'stock-abarth':[.154,.195,.453],
 'stock-brz':[.150,.178,.433],
 'stock-fd':[.137,.188,.4742],
};
export class VehicleLights{
 private glints:T.SpriteMaterial[]=[];
 private frontGlints:T.SpriteMaterial[]=[];
 private tails:T.PointLight[]=[];
 private rear:T.MeshStandardMaterial[]=[];
 private front:T.MeshStandardMaterial[]=[];
 private brake=false;
 private enabled=true;
 private popup?:PopupHeadlights;
 private beams:T.SpotLight[]=[];
 toggle(){this.enabled=!this.enabled;this.popup?.setEnabled(this.enabled);this.applyFront();this.applyRear();}
 private applyFront(){const on=this.enabled&&(!this.popup||this.popup.ready);for(const m of this.frontGlints)m.opacity=on?.65:0;for(const l of this.beams)l.intensity=on?(this.v14?480:950):0;for(const m of this.front)m.emissiveIntensity=on?(this.v14?1.5:2.5):0;}
 private applyRear(){const factor=this.brake?2:1;for(const m of this.glints){m.color.set(0xff1608).multiplyScalar(this.brake?2.8:1);m.opacity=this.brake?1:this.enabled?.75:0;}for(const l of this.tails)l.intensity=this.brake||this.enabled?(this.v14?.65:1.2)*factor:0;for(const m of this.rear)m.emissiveIntensity=this.brake?(this.v14?2.2:5):this.enabled?(this.v14?.85:1.8):0;}
 constructor(private body:T.Group,private car='240sx',private v14=false){}
 bind(){
 this.popup=PopupHeadlights.bind(this.body,this.car);
 const bounds=new T.Box3().setFromObject(this.body);this.body.updateWorldMatrix(true,true);
 const customBounds=!this.car.startsWith('stock-')?localMeshBounds(this.body):undefined;
 const center=customBounds?customBounds.getCenter(new T.Vector3()):this.body.worldToLocal(bounds.getCenter(new T.Vector3()));
 const frontZ=customBounds?customBounds.min.z:this.body.worldToLocal(new T.Vector3(bounds.min.x,bounds.min.y,bounds.min.z)).z;
 const rearZ=customBounds?customBounds.max.z:this.body.worldToLocal(new T.Vector3(bounds.max.x,bounds.max.y,bounds.max.z)).z;
 const width=customBounds?customBounds.max.x-customBounds.min.x:bounds.max.x-bounds.min.x;
 const redAnchors:T.Vector3[]=[];const customRearSizes=new Map<T.Vector3,T.Vector2>();
 const anchors={front:[] as T.Vector3[],rear:[] as T.Vector3[]};
 const visibleFront:T.Mesh[]=[],packedFrontMeshes:T.Mesh[]=[],s15FrontMeshes:T.Mesh[]=[];
 this.body.traverse(o=>{
 if(!(o instanceof T.Mesh)||Array.isArray(o.material)||!(o.material instanceof T.MeshStandardMaterial))return;
 const name=o.name.toLowerCase(),mat=o.material.name.toLowerCase();
 const stock=this.car.startsWith('stock-');
 if(this.car==='stock-fd'){
 const kind=spiritRLightKind(name,mat);if(!kind)return;
 const copy=o.material.clone();copy.metalness=0;copy.depthWrite=false;
 if(kind==='front'){copy.color.set(0xffffff);copy.opacity=Math.min(copy.opacity,.16);}
 if(kind==='clear'){o.material=copy;return;}
 if(kind==='front'||kind==='rear'){
 const box=new T.Box3().setFromObject(o);const a=this.body.worldToLocal(box.getCenter(new T.Vector3()));
 a.z=this.body.worldToLocal(new T.Vector3(box.min.x,box.min.y,kind==='rear'?box.max.z:box.min.z)).z;
 anchors[kind].push(a);if(kind==='rear')redAnchors.push(a);
 copy.emissive.set(kind==='rear'?0xff0803:0xfff0d8);copy.emissiveIntensity=kind==='rear'?(this.v14?.85:1.8):(this.v14?1.5:2.5);
 if(kind==='rear'){copy.opacity=.45;copy.roughness=.18;this.rear.push(copy);}else{copy.opacity=.65;this.front.push(copy);visibleFront.push(o);}
 }
 o.material=copy;return;
 }
 if(this.popup&&this.car==='stock-nsx'){
 let moving=false;for(let n:T.Object3D|null=o;n;n=n.parent){if(/AnimatedHeadLight[LR]_SetA_(37|49)$/i.test(n.name)){moving=true;break;}}
 if(moving||/animatedheadlight/i.test(name)){
 if(/light_seta_d/i.test(mat)){const copy=o.material.clone();copy.emissive.set(0xfff0d8);copy.emissiveMap=copy.emissiveMap??copy.map;if(copy.emissiveMap){copy.emissiveMap=copy.emissiveMap.clone();copy.emissiveMap.needsUpdate=true;copy.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#ifdef USE_EMISSIVEMAP
 vec4 nsxTex = texture2D(emissiveMap, vEmissiveMapUv);
 float nsxMask = 1.0-smoothstep(0.12,0.42,dot(nsxTex.rgb,vec3(0.2126,0.7152,0.0722)));
 totalEmissiveRadiance *= nsxMask;
 #endif`);};copy.customProgramCacheKey=()=> 'nsx-dark-projector-mask-v1';}copy.emissiveIntensity=this.enabled?(this.v14?1.5:2.5):0;o.material=copy;this.front.push(copy);visibleFront.push(o);const b=new T.Box3().setFromObject(o);if(!b.isEmpty())anchors.front.push(this.body.worldToLocal(b.getCenter(new T.Vector3())));}
 return;
 }
 }
 // AE86 popup reflector is separated from bumper lamps and painted lids.
 if(this.car==='stock-ae86'&&this.popup&&/^object_63(?:_\d+)?-popup-moving$/.test(name)&&mat==='mat_lights.191'){
 const copy=o.material.clone();copy.emissive.set(0xfff0d8);copy.emissiveMap=copy.emissiveMap??copy.map;copy.emissiveIntensity=this.enabled?(this.v14?1.5:2.5):0;o.material=copy;this.front.push(copy);visibleFront.push(o);return;
 }
 if(this.car==='stock-ae86'&&this.popup&&/^object_60(?:_\d+)?-popup-moving$/.test(name)&&mat==='mat_glass.210'){
 const glass=o.material.clone();glass.metalness=0;glass.transparent=true;glass.opacity=Math.min(glass.opacity,.16);glass.depthWrite=false;if(glass instanceof T.MeshPhysicalMaterial)glass.transmission=0;glass.needsUpdate=true;o.material=glass;return;
 }
 if(this.car==='stock-fc3s'&&/popup-(preview|moving)$/.test(name)){
 if(mat==='fcmat_lights_150'){const copy=o.material.clone();copy.emissive.set(0xfff0d8);copy.emissiveMap=copy.emissiveMap??copy.map;copy.emissiveIntensity=this.enabled?(this.v14?1.5:2.5):0;o.material=copy;this.front.push(copy);visibleFront.push(o);}
 if(mat==='light_glass'){const glass=o.material.clone();glass.metalness=0;glass.transparent=true;glass.opacity=Math.min(glass.opacity,.16);glass.depthWrite=false;if(glass instanceof T.MeshPhysicalMaterial)glass.transmission=0;o.material=glass;}
 return;
 }
 const nativeMap=stock&&!!o.material.emissiveMap&&/^(mi_light_dp\.083|spmat_lights_055|fcmat_lights_150)$/i.test(mat);
 const lens=stock&&/^(light_glass|glass_light|mi_glass_light\.042|red_glass|orange_glass|red_g|orange_g|clear_g(?:\.\d+)?|headlight_g(?:_in)?(?:\.\d+)?|m_lightglass.*_low)$/.test(mat);
 if(lens&&o.material.transparent){
 const glass=o.material.clone();const neutral=/^(light_glass|glass_light|mi_glass_light\.042|m_lightglassnormal_clear_low|headlight_g(?:_in)?(?:\.\d+)?)$/.test(mat);
 glass.metalness=0;glass.depthWrite=false;
 if(neutral){glass.color.set(0xffffff);glass.opacity=Math.min(glass.opacity,this.car==='stock-sti'?.04:.16);}
 if(glass instanceof T.MeshPhysicalMaterial&&glass.transmission>0){glass.transmission=0;glass.opacity=Math.min(glass.opacity,.25);}
 if(this.car==='stock-s15'&&mat==='m_lightglassnormal_red_low'){glass.color.set(0xd90906);glass.opacity=.68;glass.emissive.set(0x350000);glass.emissiveIntensity=.35;}
 glass.needsUpdate=true;o.material=glass;
 }
 const stockLamp=stock&&/vehicle_exterior_mm_lights|mat_lights\.|fcmat_lights_150|spmat_lights_055|mi_light_dp\.083|light_seta_d|lighta_material1|^light_map$|^m_light_max$|^m_lightbucket_max|^red_g$|red_glass|lightglass.*red|^headlight_g$/.test(mat);
 if(stockLamp&&!/interior|gauge|spoiler|wing|indicator|reverse|reflector/.test(name)){
 const p=o.geometry.getAttribute('position');const bins=[new T.Box3(),new T.Box3(),new T.Box3(),new T.Box3()];
 const transform=new T.Matrix4().copy(this.body.matrixWorld).invert().multiply(o.matrixWorld);const v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(transform);if(Math.abs(v.z-center.z)<Math.abs(rearZ-frontZ)*.30||Math.abs(v.x-center.x)<width*.12)continue;const end=v.z>center.z?1:0;const side=v.x>center.x?1:0;bins[end*2+side].expandByPoint(v);}
 for(let i=0;i<4;i++){const b=bins[i];if(!b.isEmpty()){const a=b.getCenter(new T.Vector3());anchors[i>=2?'rear':'front'].push(a);if(i>=2&&/red_g$|red_glass|lightglass.*red/.test(mat))redAnchors.push(a);}}
 }
 const nativeBox=nativeMap?new T.Box3().setFromObject(o):undefined;
 const nativeCenter=nativeBox?this.body.worldToLocal(nativeBox.getCenter(new T.Vector3())):undefined;
 const nativeEnd=nativeCenter&&Math.abs(nativeCenter.z-center.z)>Math.abs(rearZ-frontZ)*.25;
 let rear=(stockLamp&&/red_g$|red_glass|lightglass.*red/.test(mat))||(nativeEnd&&nativeCenter!.z>center.z)||(stock&&/tail.?light|rear.?lamp|brake.?light|stop.?lamp/.test(name+' '+mat))||name.includes('taillights_ok_tail')||mat==='tail'||(this.car==='ae86'&&mat==='ae86mi_light1'&&/sm_light_b/.test(name))||(this.car==='rx7'&&mat==='tailight')||(this.car==='r34'&&/taillights_brake|light_brake_center/.test(name))||(this.car==='gt3rs'&&/^(tailght_emissive|ext_tl_third_brake)$/.test(mat));
 let front=(stockLamp&&/^headlight_g$/.test(mat))||(nativeEnd&&nativeCenter!.z<center.z)||(stock&&/head.?light|head.?lamp|front.?lamp/.test(name+' '+mat))||name.includes('misc_a_240sx_headlight')||mat==='240sx_headlight__spec'||(this.car==='ae86'&&mat==='ae86mi_light1'&&/sk_light_f/.test(name))||(this.car==='rx7'&&/^headlight_[lr]$/.test(mat))||(this.car==='r34'&&/^(lamp_[ab]|lights_high)_/.test(name))||(this.car==='gt3rs'&&/^(headlight_led|frontlight)$/.test(mat));
 // Audit-confirmed mesh/material bindings; packed textures are not made emissive wholesale.
 const custom=!stock;const packedRear=custom&&((this.car==='s15'&&mat==='lights_lod0')||(this.car==='911'&&name.includes('taillights_ok')&&mat==='lights_lod0')||(this.car==='r34'&&mat==='ext_lights'&&/^object_(78|84|88|90|92)$/.test(name)));
 const packedFront=custom&&((this.car==='911'&&/wing_[lr]f_ok/.test(name)&&mat==='comet_lights')||(this.car==='r34'&&name==='object_68'&&mat==='ext_lights_alfa.001'));
 if(custom&&this.car==='s15'&&mat==='tail'){rear=false;if(/^object_64(?:_\d+)?$/.test(name))s15FrontMeshes.push(o);}
 if(packedRear)rear=true;if(packedFront)front=true;
 if(lens||(!rear&&!front))return;
 if(!packedFront&&/spoiler|wing|badge|logo|license|plate|housing|reflector/.test(name+' '+mat))return;
 const box=new T.Box3().setFromObject(o);if(!stockLamp&&!box.isEmpty()){
 const a=this.body.worldToLocal(box.getCenter(new T.Vector3()));
 if(!stock){const end=(a.z-center.z);if(rear&&end<Math.abs(rearZ-frontZ)*.25)return;if(front&&end>-Math.abs(rearZ-frontZ)*.25)return;const pos=o.geometry.getAttribute('position'),transform=new T.Matrix4().copy(this.body.matrixWorld).invert().multiply(o.matrixWorld),bins=[new T.Box3(),new T.Box3()],v=new T.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(transform);if(Math.abs(v.x-center.x)<width*.10)continue;bins[v.x<center.x?0:1].expandByPoint(v);}for(const b of bins){if(b.isEmpty())continue;const p=b.getCenter(new T.Vector3());p.z=rear?b.max.z:b.min.z;anchors[rear?'rear':'front'].push(p);if(rear){const s=b.getSize(new T.Vector3());customRearSizes.set(p,new T.Vector2(T.MathUtils.clamp(s.x*.8,.12,.38),T.MathUtils.clamp(s.y*.9,.09,.24)));}}}
 else {
 if(front&&this.popup&&box.max.x-box.min.x>width*.5){for(const side of [-1,1]){const p=a.clone();p.x=center.x+side*(box.max.x-box.min.x)*.40;anchors.front.push(p);}}
 else {anchors[rear?'rear':'front'].push(a);if(rear&&!stock)customRearSizes.set(a,new T.Vector2(T.MathUtils.clamp((box.max.x-box.min.x)*.8,.12,.38),T.MathUtils.clamp((box.max.y-box.min.y)*.9,.09,.24)));}
 }
 }
 if(packedFront&&!rear)packedFrontMeshes.push(o);
 if(packedRear||packedFront)return;
 if(stock&&rear){if(nativeMap){const original=o.material.clone();original.emissiveIntensity=0;o.material=original;}return;}
 const copy=o.material.clone();copy.emissive.set(nativeMap?0xffffff:rear?0xff0803:0xfff0d8);copy.emissiveMap=copy.emissiveMap??copy.map;copy.emissiveIntensity=rear?(this.v14?.85:1.8):(this.v14?1.5:2.5);o.material=copy;
 (rear?this.rear:this.front).push(copy);if(!rear)visibleFront.push(o);
 });
 const rearList=redAnchors.length?redAnchors:anchors.rear;
 const paired=[-1,1].map(side=>rearList.filter(p=>(p.x-center.x)*side>0).sort((a,b)=>Math.abs(a.x-center.x-side*width*.34)-Math.abs(b.x-center.x-side*width*.34))[0]);
 const pair=paired.filter((p):p is T.Vector3=>!!p);const mean=pair.length?pair.reduce((a,p)=>a.add(new T.Vector3(Math.abs(p.x-center.x),p.y,p.z)),new T.Vector3()).divideScalar(pair.length):new T.Vector3(width*.34,customBounds?customBounds.min.y+(customBounds.max.y-customBounds.min.y)*.45:bounds.min.y-this.body.getWorldPosition(new T.Vector3()).y+(bounds.max.y-bounds.min.y)*.45,rearZ);
 const uv=stockRearUV[this.car],frontUV=stockFrontUV[this.car],profile=cars.find(c=>c.id===this.car);
 // The aligned holder is translated by the rig's CG offset; transform the
 // ground-relative audit coordinates through that holder, not the body bounds.
 const holder=this.body.children.find(o=>o.name==='player-aligned-import');
 for(const side of [-1,1]){
 const x=center.x+side*width*.34;
 const anchor=(list:T.Vector3[],z:number)=>{const a=list.filter(p=>(p.x-center.x)*side>0).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];return a??new T.Vector3(x,.04,z);};const frontAnchor=anchor(anchors.front,frontZ),rearAnchor=new T.Vector3(center.x+side*mean.x,mean.y,mean.z);
 // Custom lamps use their own measured side rather than a mirrored average.
 const measured=paired[side<0?0:1];if(!this.car.startsWith('stock-')&&measured)rearAnchor.copy(measured);
 const override=calibrationProfiles[this.car],index=side<0?0:1;const frontOverride=override?.front?.[index],rearOverride=override?.rear?.[index];if(frontOverride)frontAnchor.fromArray(frontOverride.position);if(rearOverride)rearAnchor.fromArray(rearOverride.position);
 if(!frontOverride&&frontUV&&profile&&holder&&!this.popup){frontAnchor.set(side*frontUV[0]*profile.length,frontUV[1]*profile.length,frontUV[2]*profile.length).add(holder.position);}
 if(!rearOverride&&uv&&profile&&holder){const p=new T.Vector3(side*uv[0]*profile.length,uv[1]*profile.length,uv[2]*profile.length);p.add(holder.position);rearAnchor.copy(p);}
 if(!frontOverride&&this.car==='stock-ae86'&&this.popup&&holder){frontAnchor.set(side*.495,.68,-1.89).add(holder.position);}
 if(!frontOverride&&this.car==='stock-fc3s'&&this.popup&&holder){frontAnchor.set(side*.527,.65,-1.84).add(holder.position);}
 const fixedPopupAnchor=!!holder&&!!this.popup&&(this.car==='stock-ae86'||this.car==='stock-fc3s');
 const auditedUV=!!(frontUV&&profile&&holder&&!this.popup);
 const lamp=new T.SpotLight(0xffefd8,this.v14?480:950,65,.32,.55,2);lamp.position.copy(frontAnchor);lamp.position.z-=.06;lamp.target.position.set(frontAnchor.x,frontAnchor.y-.49,frontAnchor.z-22);this.body.add(lamp,lamp.target);this.beams.push(lamp);
 // Shared optical origin: explicit calibration, popup anchors and audited UV
 // candidates take precedence over emissive bounds. Never show a generic fallback glint.
 const glintBox=new T.Box3(),glintV=new T.Vector3(),glintTransform=new T.Matrix4();
 const expandFront=(meshes:T.Mesh[])=>{for(const mesh of meshes){glintTransform.copy(this.body.matrixWorld).invert().multiply(mesh.matrixWorld);const pos=mesh.geometry.getAttribute('position');for(let i=0;i<pos.count;i++){glintV.fromBufferAttribute(pos,i).applyMatrix4(glintTransform);if((glintV.x-center.x)*side>width*.12&&glintV.z<center.z-Math.abs(rearZ-frontZ)*.25)glintBox.expandByPoint(glintV);}}};
 expandFront(visibleFront);
 const packedCandidate=glintBox.isEmpty();if(packedCandidate)expandFront(packedFrontMeshes);
 // S15 atlas spans unrelated geometry: restrict the trial to audited lateral front cells.
 if(glintBox.isEmpty()&&holder){for(const mesh of s15FrontMeshes){glintTransform.copy(this.body.matrixWorld).invert().multiply(mesh.matrixWorld);const pos=mesh.geometry.getAttribute('position');for(let i=0;i<pos.count;i++){glintV.fromBufferAttribute(pos,i).applyMatrix4(glintTransform);const x=(glintV.x-holder.position.x)*side,y=glintV.y-holder.position.y,z=glintV.z-holder.position.z;if(x>=.60&&x<=.70&&y>=.45&&y<=.50&&z>=-1.90&&z<=-1.84)glintBox.expandByPoint(glintV);}}}
 const frontSource=frontOverride?'override':fixedPopupAnchor?'popup-anchor':auditedUV?'stock-uv':!glintBox.isEmpty()?(packedCandidate?'packed-geometry':'emissive-geometry'):'fallback';
 const hasGlint=frontSource!=='fallback';
 if(hasGlint){
 const glintAnchor=frontAnchor.clone();if(frontSource==='emissive-geometry'||frontSource==='packed-geometry'){glintBox.getCenter(glintAnchor);glintAnchor.z=glintBox.min.z-.015;}lamp.position.copy(glintAnchor);lamp.target.position.set(glintAnchor.x,glintAnchor.y-.49,glintAnchor.z-22);
 const frontGlint=new T.SpriteMaterial({map:rearGlintTexture(),color:0xffffff,opacity:this.enabled&&(!this.popup||this.popup.ready)?.65:0,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false});
 const frontSprite=new T.Sprite(frontGlint);frontSprite.name='player-front-glint';frontSprite.position.copy(glintAnchor);frontSprite.scale.set(frontOverride?.size?.[0]??.18,frontOverride?.size?.[1]??.13,1);this.body.add(frontSprite);this.frontGlints.push(frontGlint);}

 const tail=new T.PointLight(0xff1308,this.v14?.65:1.2,2.2,2);tail.position.copy(rearAnchor);tail.position.z+=.025;this.body.add(tail);this.tails.push(tail);
 const material=new T.SpriteMaterial({map:rearGlintTexture(),color:0xff1608,opacity:.75,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false});const sprite=new T.Sprite(material);sprite.name='player-rear-glint';sprite.position.copy(rearAnchor);sprite.position.z+=this.car==='stock-s15'?.075:.035;const size=measured?customRearSizes.get(measured):undefined;sprite.scale.set(rearOverride?.size?.[0]??size?.x??(this.car==='stock-fd'?.22:.26),rearOverride?.size?.[1]??size?.y??(this.car==='stock-fd'?.12:.17),1);if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('vehicleCal')==='1')console.info('Lamp calibration',this.car,side,{front:lamp.position.toArray(),frontGlint:hasGlint,rear:sprite.position.toArray(),size:sprite.scale.toArray(),source:rearOverride?'override':uv&&profile&&holder?'stock-uv':measured&&!this.car.startsWith('stock-')?'geometry':'fallback',frontSource});this.body.add(sprite);this.glints.push(material);{calibrationMarker(this.body,lamp.position,new T.Vector3(0,0,-1),0x66ccff,hasGlint);calibrationMarker(this.body,sprite.position,new T.Vector3(0,0,1),0xff3020,!!rearOverride||(!this.car.startsWith('stock-')&&!!measured)||!!(uv&&profile&&holder));}
 }
 }
 update(brake:boolean){if(this.popup?.update())this.applyFront();if(brake===this.brake)return;this.brake=brake;this.applyRear();}
}
