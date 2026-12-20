import * as T from 'three';
import {sampleTrack,TRACK_WIDTH,TRACK_LENGTH} from './TrackSurface';
export function asphaltMaterial(){
 const size=512,colors=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
 let seed=123456;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const s=sampleTrack((i+.5)/size*TRACK_WIDTH-TRACK_WIDTH/2,TRACK_LENGTH/2-(j+.5)/size*TRACK_LENGTH);
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=(seed/4294967296-.5)*12;
  const v=Math.round(68-25*s.wetness-(s.waterDepth>0?7:0)+noise),k=(j*size+i)*4;
  colors.set([v,v+2,v+4,255],k);rough.set([255,Math.round(s.roughness*255),255,255],k);
 }
 const map=new T.DataTexture(colors,size,size),roughnessMap=new T.DataTexture(rough,size,size);
 map.colorSpace=T.SRGBColorSpace;
 for(const t of [map,roughnessMap]){t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;}
 return new T.MeshPhysicalMaterial({map,roughnessMap,roughness:1,metalness:0,clearcoat:.35,clearcoatRoughness:.22,envMapIntensity:.7});
}
