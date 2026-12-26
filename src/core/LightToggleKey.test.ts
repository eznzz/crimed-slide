import {it,expect,vi} from 'vitest';
import {isLightToggleKey} from './LightToggleKey';
const event={code:'KeyL',repeat:false,ctrlKey:false,metaKey:false,altKey:false,target:null};
it('accepts one unmodified L press and rejects repeats and shortcuts',()=>{
 expect(isLightToggleKey(event)).toBe(true);
 for(const key of ['repeat','ctrlKey','metaKey','altKey'] as const)expect(isLightToggleKey({...event,[key]:true})).toBe(false);
 expect(isLightToggleKey({...event,code:'KeyK'})).toBe(false);
});
it('ignores L inside editable controls',()=>{
 class ElementStub extends EventTarget{constructor(private editable:boolean){super();}closest=vi.fn(()=>this.editable?this:null);}
 vi.stubGlobal('HTMLElement',ElementStub);
 try{const editable=new ElementStub(true);expect(isLightToggleKey({...event,target:editable})).toBe(false);expect(editable.closest).toHaveBeenCalledWith('input,textarea,select,[contenteditable=true]');expect(isLightToggleKey({...event,target:new ElementStub(false)})).toBe(true);}finally{vi.unstubAllGlobals();}
});
