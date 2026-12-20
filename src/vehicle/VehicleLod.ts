import * as T from 'three';
export function selectLod(eco:boolean,mode:number,distance:number,current:number){
 if(!eco||mode!==0)return 0;
 return current===2?(distance<18?1:2):(distance>22?2:1);
}
export class VehicleLod{
 private levels=new Map<number,T.Group>();
 private current=0;
 private original:{object:T.Object3D;visible:boolean}[]=[];
 constructor(private body:T.Group){}
 async prepare(load:(level:number)=>Promise<T.Group>){
  this.original=this.body.children.map(object=>({object,visible:object.visible}));
  for(const level of [1,2]){
   try{const group=await load(level);group.visible=false;this.body.add(group);this.levels.set(level,group);}
   catch(e){console.warn('Offline LOD '+level+' unavailable',e);}
  }
 }
 update(eco:boolean,mode:number,distance:number){
  const desired=selectLod(eco,mode,distance,this.current);
  const next=this.levels.has(desired)?desired:desired===2&&this.levels.has(1)?1:0;
  if(next===this.current)return;
  this.current=next;
  for(const o of this.original)o.object.visible=next===0&&o.visible;
  for(const [level,group] of this.levels)group.visible=level===next;
 }
}
