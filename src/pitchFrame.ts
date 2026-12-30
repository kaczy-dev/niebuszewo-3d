import {Vector3} from 'three'

// OSM way 298629935. Use the long sideline to orient the smaller 3v3 pitch.
export const rotation=Math.atan2(60.8,15.5)
const cos=Math.cos(rotation),sin=Math.sin(rotation)
type Point={x:number,y:number,z:number}
export function localDir({x,y,z}:Point){
 return new Vector3(x*cos-z*sin,y,x*sin+z*cos)
}
export function worldDir({x,y,z}:Point){
 return new Vector3(x*cos+z*sin,y,-x*sin+z*cos)
}
export function toWorld({x,y,z}:Point){
 const p=worldDir({x,y,z:z-30})
 p.x+=319.6;p.z+=419.65
 return p
}
export function toLocal({x,y,z}:Point){
 const p=localDir({x:x-319.6,y,z:z-419.65})
 p.z+=30
 return p
}
export const field=toWorld({x:0,y:0,z:16})
export const sylwek=toWorld({x:15.8,y:0,z:22})
