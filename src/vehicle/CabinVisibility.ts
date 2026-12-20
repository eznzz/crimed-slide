import * as T from 'three';
// Explicit Nissan node names audited against the source GLB.
// Keep seats, roll cage, glass, doors and steering wheel visible from outside.
export const CABIN_DETAIL_LAYER=2;
const cabinGroups=new Set(['dash_ok','steeringcolumn_a','centerconsolebezels_a','carpets_ok','gaugepod_a']);
export function classifyCabinDetails(root:T.Object3D){
 let count=0;
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  for(let n:T.Object3D|null=o;n&&n!==root;n=n.parent){
   if(cabinGroups.has(n.name)){o.layers.set(CABIN_DETAIL_LAYER);count++;break;}
  }
 });
 return count;
}
export function updateCabinVisibility(camera:T.Camera,enabled:boolean,mode:number,economy:boolean){
 if(!enabled||mode!==0||!economy)camera.layers.enable(CABIN_DETAIL_LAYER);
 else camera.layers.disable(CABIN_DETAIL_LAYER);
}
