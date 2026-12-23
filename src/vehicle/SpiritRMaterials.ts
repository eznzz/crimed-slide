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
 const interior=/^mazdam_interior(?:tiled(?:simple)?)?_max1$/i.test(m.name);
 if(!interior&&!trim&&!/^mazdam_carpaint_max_018$/i.test(m.name)&&!/TNRRims_92A18NbTireBlur_Material1$/i.test(m.name))return;
 let copy=copies.get(m);if(!copy){copy=m.clone();if(/^mazdam_carpaint_max_018$/i.test(m.name)&&paint){copy.color.copy(paint.color);copy.metalness=paint.metalness;copy.roughness=paint.roughness;}else if(interior){copy.metalness=0;copy.roughness=Math.max(.8,copy.roughness);copy.metalnessMap=null;}else if(trim){copy.metalness=0;copy.roughness=Math.max(.55,copy.roughness);}else if(/TireBlur/i.test(m.name)){copy.metalness=0;copy.roughness=.85;}copies.set(m,copy);}o.material=copy;
 });
}
