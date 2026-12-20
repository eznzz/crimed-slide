import {it,expect,vi} from 'vitest';
import {Group,Mesh,MeshStandardMaterial,Texture,BoxGeometry} from 'three';
import {VehicleTexturePool} from '../src/vehicle/VehicleTexturePool';
it('preserves textures when decoded pixels are unavailable',async()=>{
 const root=new Group(),a=new Texture(),b=new Texture();
 const ma=new MeshStandardMaterial({map:a}),mb=new MeshStandardMaterial({map:b});
 const dispose=vi.spyOn(b,'dispose');
 root.add(new Mesh(new BoxGeometry(),ma),new Mesh(new BoxGeometry(),mb));
 expect(await new VehicleTexturePool().share(root)).toBe(0);
 expect(ma.map).toBe(a);expect(mb.map).toBe(b);expect(dispose).not.toHaveBeenCalled();
});
