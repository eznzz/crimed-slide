import * as T from 'three';
// Experimental, source-aligned ground-relative hinge; no runtime binding.
export function popupTrialMatrix(pivot:T.Vector3,angle:number){
 return new T.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z).multiply(new T.Matrix4().makeRotationX(angle)).multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));
}
export function popupTrialBounds(g:T.BufferGeometry,sourceToAligned:T.Matrix4,pivot:T.Vector3,angle:number){
 const matrix=popupTrialMatrix(pivot,angle).multiply(sourceToAligned),p=g.getAttribute('position'),box=new T.Box3(),v=new T.Vector3();
 for(let i=0;i<p.count;i++)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(matrix));
 return box;
}
