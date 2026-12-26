export function isLightToggleKey(e:Pick<KeyboardEvent,'code'|'repeat'|'ctrlKey'|'metaKey'|'altKey'|'target'>){
 return e.code==='KeyL'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!(typeof HTMLElement!=='undefined'&&e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]'));
}
