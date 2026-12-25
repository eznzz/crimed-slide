import {it,expect} from 'vitest';
import * as T from 'three';
import {partitionPopupGeometry} from './PopupGeometry';
const fixture=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0, 3,0,0,4,0,0,3,1,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],2));return g;};
it('partitions complete triangles without changing source attributes',()=>{const g=fixture(),r=partitionPopupGeometry(g,new T.Matrix4(),new T.Box3(new T.Vector3(-1,-1,-1),new T.Vector3(1.1,2,1)));expect(r?.moving.getAttribute('position').count).toBe(3);expect(r?.fixed.getAttribute('uv').count).toBe(3);expect(g.getAttribute('position').count).toBe(6);});
it('rejects a boundary crossing a triangle',()=>{expect(partitionPopupGeometry(fixture(),new T.Matrix4(),new T.Box3(new T.Vector3(-1,-1,-1),new T.Vector3(.5,2,1)))).toBeUndefined();});

it('connected mode leaves boundary-crossing components intact',()=>{const g=fixture();const p=g.getAttribute('position');g.setAttribute('position',new T.Float32BufferAttribute([...Array.from(p.array), .2,.2,0,2,.2,0,2,.4,0],3));g.deleteAttribute('uv');const r=partitionPopupGeometry(g,new T.Matrix4(),new T.Box3(new T.Vector3(-1,-1,-1),new T.Vector3(1.1,2,1)),true);expect(r?.moving.getAttribute('position').count).toBe(3);expect(r?.fixed.getAttribute('position').count).toBe(6);});
