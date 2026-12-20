import {it,expect} from 'vitest';
import {Group,Mesh,BoxGeometry,MeshStandardMaterial,PerspectiveCamera} from 'three';
import {classifyCabinDetails,updateCabinVisibility,CABIN_DETAIL_LAYER} from '../src/vehicle/CabinVisibility';
import {optimizeBody} from '../src/vehicle/OptimizeBody';
it('preserves cabin classification across batching and camera modes',()=>{
 const root=new Group(),dash=new Group();dash.name='dash_ok';root.add(dash);
 const mat=new MeshStandardMaterial();
 for(let i=0;i<2;i++){dash.add(new Mesh(new BoxGeometry(),mat));root.add(new Mesh(new BoxGeometry(),mat));}
 expect(classifyCabinDetails(root)).toBe(2);optimizeBody(root);
 const masks:number[]=[];root.traverse(o=>{if(o instanceof Mesh)masks.push(o.layers.mask);});
 expect(masks.sort()).toEqual([1,1<<CABIN_DETAIL_LAYER]);
 const camera=new PerspectiveCamera();
 updateCabinVisibility(camera,true,0,true);expect(camera.layers.isEnabled(CABIN_DETAIL_LAYER)).toBe(false);
 updateCabinVisibility(camera,true,1,true);expect(camera.layers.isEnabled(CABIN_DETAIL_LAYER)).toBe(true);
 updateCabinVisibility(camera,true,0,false);expect(camera.layers.isEnabled(CABIN_DETAIL_LAYER)).toBe(true);
 updateCabinVisibility(camera,false,0,true);expect(camera.layers.isEnabled(CABIN_DETAIL_LAYER)).toBe(true);
});
