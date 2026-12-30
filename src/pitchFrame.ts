import {Vector3} from 'three'

// Original courtyard layout. Football simulation and world axes coincide.
export const rotation=0
type Point={x:number,y:number,z:number}
export function toWorld({x,y,z}:Point){return new Vector3(x,y,z)}
export const toLocal=toWorld,localDir=toWorld,worldDir=toWorld
export const center=toWorld({x:0,y:0,z:30})
export function pitchArrival(x:number,z:number){
 return (Math.abs(x-center.x)<11&&Math.abs(z-center.z)<16)||Math.hypot(sylwek.x-x,sylwek.z-z)<.15
}
export const field=toWorld({x:0,y:0,z:16})
export const sylwek=toWorld({x:15.8,y:0,z:22})
