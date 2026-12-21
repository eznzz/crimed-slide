import {it,expect} from 'vitest';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {separateWheelIslands} from '../src/world/TrafficWheelSeparation';
it('extracts four disconnected wheel islands without losing triangles',()=>{
 const root=new T.Group();
 const parts=[new T.BoxGeometry(1.6,1,4).translate(0,.95,0)];
 for(const x of [-.9,.9])for(const z of [-1.4,1.4])parts.push(new T.BoxGeometry(.24,.6,.6).translate(x,.3,z));
 const geometry=mergeGeometries(parts)!;
 root.add(new T.Mesh(geometry,new T.MeshStandardMaterial()));
 const count=geometry.index!.count;
 separateWheelIslands(root);
 const meshes=root.children.filter((o):o is T.Mesh=>o instanceof T.Mesh);
 expect(meshes.length).toBe(5);
 expect(meshes.reduce((n,m)=>n+m.geometry.index!.count,0)).toBe(count);
 for(const m of meshes.filter(m=>m.name==='npc-extracted-wheel'))expect(m.geometry.boundingBox!.getSize(new T.Vector3()).z).toBeCloseTo(.6);
});
