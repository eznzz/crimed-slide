import * as T from 'three';
export const phrases=[['道中お気をつけて','#ff76b5'],['幸せでいてね','#80eaff'],['自分と心を大切に','#ffce83'],['走行','#a2c6d6'],['加速','#d88b86'],['深夜','#a9b6c4'],['夜風','#7fa9a9'],['速度','#c6c3ad'],['閃光','#a0b9cf'],['無限','#c68ca8'],['工房','#c6c3ad'],['整備','#7fa9a9']] as const;
const formats=[[1.5,.6],[4,1],[.9,3.5],[2,2],[6,1.8],[10,2.5]] as const;
export function signLayout(hash:number,proxy:boolean){const phrase=(hash>>>8)%(proxy?12:3);const format=phrase<3?4:(hash>>>20)%6;const [width,height]=formats[format];return {tile:phrase*6+format,width:phrase<3?16.2:width,height:phrase<3?16.2*192/1024:height};}
// Scale after roof-fit so the previous width cap cannot swallow the requested enlargement.
export function signDimensions(layout:ReturnType<typeof signLayout>,roofWidth:number,proxy:boolean){
 const factor=proxy?(Math.floor(layout.tile/6)<3?1.2:4):1;
 const baseWidth=Math.min(layout.width,roofWidth);
 return {width:baseWidth*factor,height:baseWidth*layout.height/layout.width*factor};
}
export class CitySigns{
 private material:T.MeshBasicMaterial;
 constructor(){const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=2048;const ctx=canvas.getContext('2d')!;for(let p=0;p<phrases.length;p++)for(let f=0;f<6;f++){const tile=p*6+f,x=(tile%8)*256,y=Math.floor(tile/8)*224;const [phrase,color]=phrases[p];const vertical=f===2&&p>=3;ctx.save();ctx.beginPath();ctx.rect(x+8,y+8,240,208);ctx.clip();if(p>=3){ctx.fillStyle='#11151c';ctx.fillRect(x+12,y+12,232,200);}ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 '+(p<3?38:vertical?62:78)+'px "Noto Sans JP", "Yu Gothic", sans-serif';ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=p<3?8:4;if(vertical){Array.from(phrase).forEach((ch,i)=>ctx.fillText(ch,x+128,y+112+(i-(phrase.length-1)/2)*70,200));}else ctx.fillText(phrase,x+128,y+112,224);ctx.restore();}const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;this.material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});this.material.onBeforeCompile=s=>{s.vertexShader='attribute vec2 signTile;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=signTile+uv*vec2(240.0/2048.0,208.0/2048.0);\n#endif');};this.material.customProgramCacheKey=()=> 'city-sign-atlas-v1';}
 batch(entries:{matrix:T.Matrix4;tile:number}[]){if(!entries.length)return null;const geometry=new T.PlaneGeometry(1,1);const offsets=new Float32Array(entries.length*2);entries.forEach(({tile},i)=>{offsets[i*2]=((tile%8)*256+8)/2048;offsets[i*2+1]=1-(Math.floor(tile/8)*224+216)/2048;});geometry.setAttribute('signTile',new T.InstancedBufferAttribute(offsets,2));const mesh=new T.InstancedMesh(geometry,this.material,entries.length);entries.forEach(({matrix},i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.userData.citySignBatch=true;return mesh;}
}
