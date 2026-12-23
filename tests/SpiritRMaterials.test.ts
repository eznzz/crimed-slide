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
