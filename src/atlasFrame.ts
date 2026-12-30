import {Vector3} from 'three'
import type {PeerDot} from './peerMarkers'
import type {Meeting} from './room'
import type {Goal} from './street'

// Each reused hall faces local +Z. Its street target is 1.5 m outside the
// threshold and the exit camera points along local -Z at yaw zero.
export class AtlasFrame {
 readonly position=new Vector3()
 private originX=0
 private originZ=0
 private c=1
 private s=0
 angle=0
 private dots:PeerDot[]=[]
 private source?:Meeting
 private projected?:Meeting

 locate(entry:Goal|undefined,exitYaw:number|undefined,p:Vector3){
  const angle=entry?(exitYaw??Math.PI)-Math.PI:0
  const c=Math.cos(angle),s=Math.sin(angle)
  const x=entry?entry[1]-1.5*s:0,z=entry?entry[2]-1.5*c:0
  if(x!==this.originX||z!==this.originZ||angle!==this.angle)this.source=undefined
  this.angle=angle;this.c=c;this.s=s;this.originX=x;this.originZ=z
  return this.position.set(x+c*p.x+s*p.z,p.y,z-s*p.x+c*p.z)
 }
 meeting(point?:Meeting){
  if(!point?.hall)return point
  // Keep the object stable between frames for the map's expiry timer.
  if(point!==this.source){
   this.source=point
   this.projected={...point,x:this.originX+this.c*point.x+this.s*point.z,z:this.originZ-this.s*point.x+this.c*point.z}
  }
  return this.projected
 }
 peers(input:PeerDot[]){
  if(!this.angle)return input
  for(const p of input){
   const dot=this.dots[p.id]??={...p,dirty:true}
   const dx=this.c*p.dx+this.s*p.dz,dz=this.c*p.dz-this.s*p.dx
   if(dot.visible!==p.visible||dx!==dot.dx||dz!==dot.dz)dot.dirty=true
   dot.visible=p.visible;dot.dx=dx;dot.dz=dz
   p.dirty=false
  }
  return this.dots
 }
}
