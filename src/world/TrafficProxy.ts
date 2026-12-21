import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export function trafficProxy(id:string,length:number,width:number,paintName:string){
 const root=new T.Group(),truck=id==='elf',van=id==='alphard',height=truck?2.5:van?1.85:1.45;
 const body=new T.MeshStandardMaterial({color:0xffffff,roughness:.65});body.name=paintName;
 const dark=new T.MeshBasicMaterial({color:0x202830}),front=new T.MeshBasicMaterial({color:0xffe8bf}),rear=new T.MeshBasicMaterial({color:0xe52419});
 const groups=new Map<T.Material,T.BufferGeometry[]>();
 const box=(m:T.Material,x:number,y:number,z:number,w:number,h:number,l:number)=>{const g=new T.BoxGeometry(w,h,l);g.translate(x,y,z);const list=groups.get(m)??[];list.push(g);groups.set(m,list);};
 box(body,0,.62,0,width,.75,length);
 box(body,0,(height+1)/2,truck?length*.29:0,width*.88,height-1,length*(truck?.38:van?.78:.52));
 if(truck)box(body,0,1.48,-length*.19,width*.94,1.25,length*.55);
 box(dark,0,height-.32,truck?length*.49:van?length*.39:length*.26,width*.78,.32,.035);
 if(!truck)box(dark,0,height-.32,van?-length*.39:-length*.26,width*.78,.32,.035);
 for(const side of [-1,1]){for(const z of [-length*.31,length*.31])box(dark,side*width*.43,.28,z,.22,.52,.52);box(front,side*width*.34,.68,length*.501,.28,.13,.025);box(rear,side*width*.34,.68,-length*.501,.28,.13,.025);}
 for(const [material,list] of groups){const geometry=mergeGeometries(list);for(const g of list)g.dispose();if(geometry)root.add(new T.Mesh(geometry,material));}
 return root;
}
