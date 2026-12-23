export function benchmarkStats(times:readonly number[]){
 const sorted=times.filter(t=>Number.isFinite(t)&&t>0).sort((a,b)=>a-b);
 const count=sorted.length,ms=sorted.reduce((a,b)=>a+b,0);
 const percentile=(p:number)=>sorted[Math.max(0,Math.ceil(count*p)-1)]??0;
 const tail=sorted.slice(-Math.max(1,Math.ceil(count*.01)));
 const low=tail.length?1000/(tail.reduce((a,b)=>a+b,0)/tail.length):0;
 const fps=ms?count*1000/ms:0,p95=percentile(.95),p99=percentile(.99),slowFrames=sorted.filter(t=>t>50).length;
 return {fps,p95,p99,low,slowFrames,framesOver33_3Ms:sorted.filter(t=>t>33.3).length,maxFrameMs:sorted[count-1]??0,frames:count,seconds:ms/1000,targets:{fps:fps>=59.5,low:low>=50,p95:p95<=18&&count>0,p99:p99<=22&&count>0,slowFrames:slowFrames===0&&count>0}};
}
