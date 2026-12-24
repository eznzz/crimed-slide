import {describe,it,expect} from 'vitest';
import {importedYawCorrection} from '../src/vehicle/CarCatalog';
import {spiritRLightKind,prepareSpiritRMaterials} from '../src/vehicle/SpiritRMaterials';
import * as T from 'three';
describe('Spirit R asset integration',()=>{
 it('corrects the imported forward axis',()=>expect(importedYawCorrection('stock-fd')).toBe(Math.PI));
 it('binds only audited lens materials, not painted headlight covers or reflectors',()=>{
 expect(spiritRLightKind('AnimatedHeadLightR6','mazdaM_LightGlassNormal_Clear_Low1')).toBe('front');
 expect(spiritRLightKind('AnimatedHeadLightR6','mazdaM_CarPaint_Max_018')).toBeNull();
 expect(spiritRLightKind('TailLightL6','mazdaM_LightGlassNormal_Red_Low1')).toBe('rear');
 expect(spiritRLightKind('BumperR6','mazdaM_LightGlassNormal_Red_Low1')).toBeNull();
 });
 it('matches painted parts without recoloring rims or mirror glass',()=>{const g=new T.Group();const make=(name:string,color:number)=>{const m=new T.MeshStandardMaterial({color});m.name=name;const mesh=new T.Mesh(new T.BoxGeometry(),m);g.add(mesh);return mesh;};const body=make('mazdaM_CarPaintNormal_Max1',0x777777),trim=make('mazdaM_CarPaint_Max_018',0x333333),rim=make('mazdaM_Rim_Main_Max1',0x555555);const original=rim.material;prepareSpiritRMaterials(g);expect(trim.material.color.equals(body.material.color)).toBe(true);expect(rim.material).toBe(original);});
});

it('calibrates cabin dielectric materials without modifying source textures or chrome',()=>{const g=new T.Group();const map=new T.Texture();const metalnessMap=new T.Texture();const m=new T.MeshStandardMaterial({map,metalnessMap,metalness:.63,roughness:.43});m.name='mazdaM_Interior_Max1';const cabin=new T.Mesh(new T.BoxGeometry(),m);const chrome=new T.MeshStandardMaterial({metalness:1,roughness:0});chrome.name='mazdaM_Opaque_ChromeSmooth_Max1';const detail=new T.Mesh(new T.BoxGeometry(),chrome);g.add(cabin,detail);prepareSpiritRMaterials(g);expect(cabin.material.metalness).toBe(0);expect(cabin.material.roughness).toBe(.8);expect(cabin.material.map).toBe(map);expect(cabin.material.metalnessMap).toBeNull();expect(m.metalness).toBe(.63);expect(detail.material).toBe(chrome);});

it('uses depth-writing alpha cutout for the FD interior assembly only',()=>{const g=new T.Group();const m=new T.MeshStandardMaterial({transparent:true,depthWrite:false});m.name='mazdaM_Interior_Max1';const a=new T.Mesh(new T.BoxGeometry(),m),b=new T.Mesh(new T.BoxGeometry(),m);a.name='mazdaInterior5_Mesh_007_M_Interior_Max';b.name='DoorR4_Mesh_004';g.add(a,b);prepareSpiritRMaterials(g);expect(a.material.transparent).toBe(false);expect(a.material.depthWrite).toBe(true);expect(a.material.alphaTest).toBe(.5);expect(a.material.side).toBe(T.DoubleSide);expect(b.material.transparent).toBe(true);});

it('calibrates inner fender atlas and window surround without touching exterior paint or lenses',()=>{const g=new T.Group();const make=(name:string,mat:string)=>{const m=new T.MeshStandardMaterial({transparent:true,depthWrite:false,metalness:.7,roughness:.1});m.name=mat;const o=new T.Mesh(new T.BoxGeometry(),m);o.name=name;g.add(o);return o;};const inner=make('FenderFR6_Mesh_019','mazdaM_Engine_Max1'),other=make('Other','mazdaM_Engine_Max1'),surround=make('Glass6','mazdaM_Glass_WindowSurroundFront_Low1'),lens=make('TailLightL6','mazdaM_LightGlassNormal_Clear_Low1');const original=lens.material;prepareSpiritRMaterials(g);expect(inner.material.transparent).toBe(false);expect(inner.material.depthWrite).toBe(true);expect(inner.material.alphaTest).toBe(.5);expect(other.material.transparent).toBe(true);expect(surround.material.metalness).toBe(0);expect(surround.material.roughness).toBe(.8);expect(lens.material).toBe(original);});
