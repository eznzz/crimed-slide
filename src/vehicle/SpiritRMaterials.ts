import * as T from 'three';
// Exact GLB material names, not mesh names (which include unrelated source slots).
export function spiritRLightKind(name:string,material:string):'front'|'rear'|'clear'|null{
 if(/^mazdam_lightglassnormal_red_low1$/i.test(material)&&/taillight[lr]6/i.test(name))return 'rear';
 if(/^mazdam_lightglassnormal_clear_low1$/i.test(material)){
  if(/animatedheadlight[lr]6/i.test(name))return 'front';
  return 'clear';
 }
 return null;
}
export function prepareSpiritRMaterials(model:T.Object3D){
 let paint:T.MeshStandardMaterial|undefined;
 model.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)&&o.material instanceof T.MeshStandardMaterial&&/^mazdam_carpaintnormal_max1$/i.test(o.material.name))paint=o.material;});
 const copies=new Map<T.Material,T.MeshStandardMaterial>();
 model.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material)||!(o.material instanceof T.MeshStandardMaterial))return;
 const m=o.material;
 const trim=/^mazdam_(?:opaque_plastic(?:rough|smooth)black|carpaint_trim_plasticsmoothblack)_max1$/i.test(m.name);
 const surround=/^mazdam_glass_windowsurroundfront_low1$/i.test(m.name);
 const interior=/^mazdam_interior(?:tiled(?:simple)?)?_max1$/i.test(m.name);
 if(!surround&&!interior&&!trim&&!/^mazdam_carpaint_max_018$/i.test(m.name)&&!/TNRRims_92A18NbTireBlur_Material1$/i.test(m.name))return;
 let copy=copies.get(m);if(!copy){copy=m.clone();if(/^mazdam_carpaint_max_018$/i.test(m.name)&&paint){copy.color.copy(paint.color);copy.metalness=paint.metalness;copy.roughness=paint.roughness;}else if(interior){copy.metalness=0;copy.roughness=Math.max(.8,copy.roughness);copy.metalnessMap=null;}else if(surround){copy.metalness=0;copy.roughness=.8;}else if(trim){copy.metalness=0;copy.roughness=Math.max(.55,copy.roughness);}else if(/TireBlur/i.test(m.name)){copy.metalness=0;copy.roughness=.85;}copies.set(m,copy);}o.material=copy;
 });
 // Inner fender strips and chassis engine atlas are source BLEND surfaces.
 // Keep texture cutouts but restore opaque depth; do not touch exterior paint.
 model.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material)||!(o.material instanceof T.MeshStandardMaterial))return;
 if(!/FenderF[RL]6_Mesh_01[89]|Chassis7_Mesh_/i.test(o.name)||!/^mazdam_engine_max1$/i.test(o.material.name))return;
 const m=o.material.clone();m.transparent=false;m.opacity=1;m.alphaTest=.5;m.depthWrite=true;m.depthTest=true;m.metalness=0;m.roughness=Math.max(.75,m.roughness);o.material=m;
 });
 // The source cabin atlas uses BLEND. Keep alpha cutouts, but avoid blended depth sorting on the interior assembly.
 model.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material)||!(o.material instanceof T.MeshStandardMaterial))return;
 if(!/Interior5_Mesh_007/i.test(o.name)||!/^mazdam_interior_max1$/i.test(o.material.name))return;
 const m=o.material.clone();m.transparent=false;m.opacity=1;m.alphaTest=.5;m.depthWrite=true;m.depthTest=true;m.side=T.DoubleSide;o.material=m;
 });
}
