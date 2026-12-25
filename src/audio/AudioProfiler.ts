export class AudioProfiler{
 private updateCount=0;private updateTotal=0;private updateMax=0;private trafficCount=0;private trafficTotal=0;private trafficMax=0;private next=0;
 record(kind:'update'|'traffic',ms:number){if(kind==='update'){this.updateCount++;this.updateTotal+=ms;this.updateMax=Math.max(this.updateMax,ms);}else{this.trafficCount++;this.trafficTotal+=ms;this.trafficMax=Math.max(this.trafficMax,ms);}}
 due(now:number){if(!this.next){this.next=now+2000;return false;}if(now<this.next)return false;this.next=now+2000;return true;}
 snapshot(){const result={update:{calls:this.updateCount,meanMs:this.updateTotal/Math.max(1,this.updateCount),maxMs:this.updateMax},traffic:{calls:this.trafficCount,meanMs:this.trafficTotal/Math.max(1,this.trafficCount),maxMs:this.trafficMax}};this.updateCount=this.updateTotal=this.updateMax=this.trafficCount=this.trafficTotal=this.trafficMax=0;return result;}
}
