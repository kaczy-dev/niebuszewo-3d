import * as T from 'three'
import {person} from './people'

export function pierzyna(scene:T.Scene){
  const neighbour=person(0x39827e,0)
  neighbour.name='Sąsiad przy radiu · VII piętro'
  neighbour.position.set(7.61,20.16,.235)
  neighbour.userData.window=true
  neighbour.visible=false
  scene.add(neighbour)

  return (time:number,eye:T.Vector3)=>{
    neighbour.visible=eye.z>0&&eye.distanceToSquared(neighbour.position)<68*68
    if(!neighbour.visible)return
    // At 120 BPM the head nods twice during each side-to-side swing.
    // Drive the existing window pose directly from the shared clock.
    const beat=time*2
    const sway=Math.sin(beat*Math.PI)
    const nod=Math.cos(beat*2*Math.PI)
    const pose=neighbour.userData
    neighbour.position.y=20.16-.018*nod
    pose.lean=.112*sway
    pose.lookPitch=-.08+.14*nod
    pose.lookYaw=.12*sway+.21*Math.sin(beat*Math.PI/8)
    pose.wave=beat%16>=13&&beat%16<15
  }
}
