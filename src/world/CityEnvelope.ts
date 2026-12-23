export type CityBox={x:number;y:number;z:number;width:number;height:number;depth:number};
export type CityShape={width:number;depth:number;height:number;boxes:CityBox[]};
export function validCityShapes(value:unknown):value is CityShape[]{
 if(!Array.isArray(value)||value.length!==8)return false;
 return value.every(s=>s&&[s.width,s.depth,s.height].every(n=>Number.isFinite(n)&&n>0)&&Array.isArray(s.boxes)&&s.boxes.length>=1&&s.boxes.length<=3&&s.boxes.every((b:CityBox)=>b&&[b.x,b.y,b.z,b.width,b.height,b.depth].every(Number.isFinite)&&b.width>0&&b.height>0&&b.depth>0));
}
