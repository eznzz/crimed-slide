import * as T from 'three';
import ts from 'typescript';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
// Run the same geometry calibration as runtime, using a temporary ESM build.
const dir=await mkdtemp(join(process.cwd(),'.npc-calibration-'));
let prepare,align;
try{
 for(const [name,source] of [['TrafficWheels','src/world/TrafficWheels.ts'],['TrafficWheelSeparation','src/world/TrafficWheelSeparation.ts'],['AlignParkedVehicle','src/vehicle/AlignParkedVehicle.ts']]){
 const code=ts.transpileModule(await readFile(source,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace("'./TrafficWheelSeparation'","'./TrafficWheelSeparation.mjs'");
 await writeFile(join(dir,name+'.mjs'),code);
 }
 ({prepareTrafficWheels:prepare}=await import(pathToFileURL(join(dir,'TrafficWheels.mjs')).href));
 ({alignParkedVehicle:align}=await import(pathToFileURL(join(dir,'AlignParkedVehicle.mjs')).href));
}finally{await rm(dir,{recursive:true,force:true});}
const fleet=[['gto',4.56],['impreza',4.42],['altezza',4.4],['aristo',4.8],['vellfire',4.93]];
export function calibrate(doc,ordinal){
 const [id,length]=fleet[ordinal],source=new T.Group(),mapping=new Map(),root=doc.getRoot();
 const scene=root.getDefaultScene()??root.listScenes()[0];if(!scene)return 0;
 const visit=(node,parent)=>{const group=new T.Group();group.name=node.getName();group.position.fromArray(node.getTranslation());group.quaternion.fromArray(node.getRotation());group.scale.fromArray(node.getScale());parent.add(group);
 for(const primitive of node.getMesh()?.listPrimitives()??[]){const pos=primitive.getAttribute('POSITION');if(!pos||primitive.getMode()!==4)continue;const geometry=new T.BufferGeometry(),attribute=new T.BufferAttribute(new Float32Array(pos.getArray()),3);geometry.setAttribute('position',attribute);const indices=primitive.getIndices();if(indices)geometry.setIndex(new T.BufferAttribute(indices.getArray(),1));const material=new T.MeshBasicMaterial();material.name=primitive.getMaterial()?.getName()??'';const mesh=new T.Mesh(geometry,material);mesh.name=node.getName();group.add(mesh);mapping.set(attribute,primitive);}
 for(const child of node.listChildren())visit(child,group);};
 for(const node of scene.listChildren())visit(node,source);
 const model=align(source,length);model.rotation.y=['altezza','impreza','gto'].includes(id)?0:Math.PI;const holder=new T.Group();holder.add(model);const count=prepare(holder,id);
 if(count!==4)return count; // keep original asset and runtime fallback if calibration is incomplete
 holder.updateMatrixWorld(true);
 const buffer=root.listBuffers()[0]??doc.createBuffer();
 const emit=(object,parent)=>{const node=doc.createNode(object.name).setTranslation(object.position.toArray()).setRotation(object.quaternion.toArray()).setScale(object.scale.toArray());parent.addChild(node);
 if(object.userData.npcWheel)node.setExtras({npcWheel:object.userData.npcWheel});if(object.userData.npcWheelSpin)node.setExtras({npcWheelSpin:true,...(object.userData.npcWheelAxis?{npcWheelAxis:object.userData.npcWheelAxis}:{})});
 if(object instanceof T.Mesh){const original=mapping.get(object.geometry.getAttribute('position'));if(!original)throw new Error('Missing primitive mapping');const primitive=doc.createPrimitive().setMode(original.getMode()).setMaterial(original.getMaterial());for(const semantic of original.listSemantics())primitive.setAttribute(semantic,original.getAttribute(semantic));const indices=object.geometry.index;if(indices)primitive.setIndices(doc.createAccessor().setType('SCALAR').setArray(indices.array).setBuffer(buffer));node.setMesh(doc.createMesh().addPrimitive(primitive));}
 for(const child of object.children)emit(child,node);};
 for(const node of scene.listChildren())scene.removeChild(node);
 const baked=doc.createNode('npc-calibrated').setExtras({npcCalibrated:true});scene.addChild(baked);for(const child of holder.children)emit(child,baked);
 return count;
}
