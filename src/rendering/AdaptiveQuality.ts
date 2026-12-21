export class AdaptiveQuality{
 private slow=0;private fast=0;
 constructor(public scale:number,private ceiling:number,private readonly floor=.5,private readonly downStep=.1) {}
 setCeiling(ceiling:number){this.ceiling=ceiling;this.scale=Math.max(Math.min(this.floor,ceiling),Math.min(ceiling,this.scale));}
 update(fps:number,p95:number){
  if(fps<48||p95>25){this.slow++;this.fast=0;}
  else if(fps>=58&&p95<19){this.fast++;this.slow=0;}
  else{this.slow=0;this.fast=0;}
  if(this.slow>=2){this.scale=Math.max(Math.min(this.floor,this.ceiling),this.scale-this.downStep);this.slow=0;}
  if(this.fast>=5){this.scale=Math.min(this.ceiling,this.scale+.05);this.fast=0;}
  return this.scale;
 }
}
