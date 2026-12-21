import type {TrafficObstacle} from './TrafficAI';
export class TrafficSpatialIndex{
 private cells=new Map<number,TrafficObstacle[]>();private spare:TrafficObstacle[][]=[];
 private maxSpeed=0;private maxLength=0;
 private cell(s:number){return Math.floor(s/64);}
 clear(){for(const list of this.cells.values()){list.length=0;this.spare.push(list);}this.cells.clear();this.maxSpeed=0;this.maxLength=0;}
 add(b:TrafficObstacle){const key=this.cell(b.s);let list=this.cells.get(key);if(!list){list=this.spare.pop()??[];this.cells.set(key,list);}list.push(b);this.maxSpeed=Math.max(this.maxSpeed,Math.abs(b.speed));this.maxLength=Math.max(this.maxLength,b.length);}
 query(s:number,speed:number,length:number,out:TrafficObstacle[],self?:TrafficObstacle){out.length=0;const range=Math.max(200,5*(Math.abs(speed)+this.maxSpeed)+(length+this.maxLength)/2+32);for(let key=this.cell(s-range);key<=this.cell(s+range);key++)for(const b of this.cells.get(key)??[]){if(b!==self)out.push(b);}return out;}
}
