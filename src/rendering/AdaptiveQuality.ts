export class AdaptiveQuality{
 private slow=0;private fast=0;
 constructor(public scale:number,private readonly ceiling:number){}
 update(fps:number,p95:number){
  if(fps<48||p95>25){this.slow++;this.fast=0;}
  else if(fps>=58&&p95<19){this.fast++;this.slow=0;}
  else{this.slow=0;this.fast=0;}
  if(this.slow>=2){this.scale=Math.max(Math.min(.5,this.ceiling),this.scale-.1);this.slow=0;}
  if(this.fast>=5){this.scale=Math.min(this.ceiling,this.scale+.05);this.fast=0;}
  return this.scale;
 }
}
