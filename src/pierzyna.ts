import * as T from 'three'
import {person} from './people'

export function pierzyna(scene:T.Scene){
  const neighbour=person(0x39827e,0)
  neighbour.name='Sąsiad przy radiu · VII piętro'
  neighbour.position.set(7.61,20.16,.235)
  neighbour.userData.window=true
  neighbour.visible=false
  scene.add(neighbour)

  const worker=person(0x99512f,39),spy=person(0x545e80,40)
  worker.position.set(4.72,3.085,.84)
  worker.rotation.y=.62
  spy.userData.window=true
  spy.position.set(7.6,8.64,.24)
  const cube=new T.BoxGeometry()
  function part(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,color:number){
    const block=new T.Mesh(cube,new T.MeshLambertMaterial({color}))
    block.position.set(x,y,z);block.scale.set(w,h,d);parent.add(block)
    return block
  }
  const hammer=new T.Group()
  worker.getObjectByName('hand')!.add(hammer)
  hammer.position.set(0,-.34,.04)
  part(hammer,0,-.12,.02,.046,.42,.045,0x8c542d)
  part(hammer,0,-.32,.02,.095,.102,.24,0x414347)
  const rubble=new T.Group()
  for(let i=0;i<9;i++){
    const tile=part(rubble,5.6,3.1+i*.047,.85,.39,.044,.39,i%2?0xa88865:0xc9bb9a)
    tile.rotation.y=i*.16
  }
  const chips=Array.from({length:10},(_,i)=>part(rubble,0,0,0,.065,.044,.088,i%2?0xb05a3b:0xddd0ac))
  scene.add(worker,spy,rubble)
  let nextCall=0
  return (time:number,eye:T.Vector3,clock:number,call:()=>void)=>{
    const close=eye.z>0&&eye.distanceToSquared(worker.position)<42**2
    worker.visible=rubble.visible=close
    if(close){
      const swing=clock%.94/.94
      worker.userData.hammer=Math.sin(Math.PI*swing)**2
      worker.userData.squat=.34+.18*(1-worker.userData.hammer)
      worker.userData.lookPitch=.45
      chips.forEach((chip,i)=>{
        const t=Math.min(1,swing*1.65)
        chip.position.set(5+.63*Math.sin(i*7)*t,3.13+(3+i*.19)*t*(1-t),1.22+.2*Math.cos(i))
        chip.rotation.x=i+6*t
      })
      if(clock>nextCall&&eye.distanceToSquared(worker.position)<13**2){call();nextCall=clock+36}
    }
    const peek=T.MathUtils.smoothstep(Math.sin(clock*1.15),-.55,.55)
    spy.position.z=-.49+.76*peek
    spy.position.x=7.6+.34*peek
    spy.userData.lookYaw=.63*Math.sin(clock*3)
    spy.visible=close&&peek>.42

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
