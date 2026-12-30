import {roofHeight,deckHeight} from './roofSpace'
import * as T from 'three'
import {person} from './people'

export function roofParty(scene:T.Scene){
  const floor=roofHeight
  const centre=new T.Vector3(8.5,floor,-3.8)
  // Two staggered rows leave the route from the stairwell and the central aisle free.
  const dancers=[
    [6.1,-5.15,0x45875a],[8.35,-4.95,0xa34b89],[10.9,-5.2,0x346080],
    [6.55,-2.62,0x863353],[8.78,-2.48,0x916944],[11.22,-2.82,0x794ab2],[13.7,-3.8,0x343448]
  ].map(([x,z,shirt],i)=>{
    const model=person(shirt)
    model.name='Dach 43 · tancerz '+(i+1)
    model.position.set(x,deckHeight(x,z),z)
    model.userData.dance=true
    model.userData.warmup=true
    model.visible=false
    scene.add(model)
    const yaw=Math.atan2((centre.x-x)*.47,centre.z-z)
    model.rotation.y=yaw
    return {model,yaw}
  })

  return (time:number,eye:T.Vector3)=>{
    const visible=eye.y>=floor&&eye.distanceToSquared(centre)<50**2
    if(!visible&&!dancers[0].model.visible)return
    const beat=time*2
    for(let i=0;i<dancers.length;i++){
      const {model,yaw}=dancers[i]
      model.visible=visible
      if(!visible)continue
      // The shared dance clip handles the limbs. Accent the music with
      // alternating turns, nods on the beat and staggered raised hands.
      const turn=Math.sin(beat*Math.PI*.25+i*1.35)
      model.rotation.y=yaw+.25*turn
      model.userData.lookYaw=-.16*turn
      model.userData.lookPitch=.105*Math.cos(beat*Math.PI*2+i*.19)
      model.userData.lean=.078*Math.sin(beat*Math.PI+i*2.7)
      model.userData.wave=(beat+i*5)%16<2
    }
  }
}
