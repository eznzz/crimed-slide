import * as T from 'three';
export function selectLod(eco:boolean,mode:number,distance:number,current:number){
 if(!eco||mode!==0)return 0;
 return current===2?(distance<18?1:2):(distance>22?2:1);
}
export class VehicleLod{
 private levels=new Map<number,T.Group>();
 private current=0;
 private loader?: (level:number)=>Promise<T.Group>;
 private pending=new Set<number>();
 private failed=new Set<number>();
 private original:{object:T.Object3D;visible:boolean}[]=[];
 constructor(private body:T.Group){}
 prepare(load:(level:number)=>Promise<T.Group>){
  this.original=this.body.children.map(object=>({object,visible:object.visible}));
  this.loader=load;
 }
 private request(level:number){
  if(!this.loader||level===0||this.levels.has(level)||this.pending.has(level)||this.failed.has(level))return;
  this.pending.add(level);
  void this.loader(level).then(group=>{group.visible=false;this.body.add(group);this.levels.set(level,group);}).catch(e=>{this.failed.add(level);console.warn('Offline LOD '+level+' unavailable',e);}).finally(()=>this.pending.delete(level));
 }
 update(eco:boolean,mode:number,distance:number){
  const desired=selectLod(eco,mode,distance,this.current);
  this.request(desired);
  const next=this.levels.has(desired)?desired:desired===2&&this.levels.has(1)?1:0;
  if(next===this.current)return;
  this.current=next;
  for(const o of this.original)o.object.visible=next===0&&o.visible;
  for(const [level,group] of this.levels)group.visible=level===next;
 }
}
