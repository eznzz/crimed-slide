export type HullPoint={x:number;z:number;index:number};
// Stable insertion repair of nearly sorted temporal order, bounded before native sort.
export function repairHullOrder<T extends HullPoint>(sorted:T[],limit=sorted.length*4):void{
 const compare=(a:T,b:T)=>a.x-b.x||a.z-b.z;
 let moves=0;
 for(let i=1;i<sorted.length;i++){
  const value=sorted[i];let j=i;
  while(j>0&&compare(sorted[j-1],value)>0){
   sorted[j]=sorted[j-1];j--;moves++;
   if(moves>limit){sorted[j]=value;sorted.sort(compare);return;}
  }
  sorted[j]=value;
 }
}
