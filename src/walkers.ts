import {MathUtils, type Object3D, type Scene, type Vector3} from 'three'
import {approachSpeed} from './locomotion'
import {person} from './people'

// Coordinates on the paved paths. A stop has a duration and a direction
// of interest (the pitch, an entrance or a shop window).
type Stop=[x:number,z:number,seconds?:number,heading?:number]
const half=Math.PI/2
const promenade:Stop[]=[
 [9,3.04],[-9,2.96,2.4,Math.PI],[-17.92,3.08],[-17.92,16],
 [-17.79,31,3,half],[-18,55.94],[-3,56.15,3.8,Math.PI],
 [18.06,56],[17.95,39],[17.78,19,1.8,-half],[18,3.03]
]
const inner:Stop[]=[
 [17.12,26],[17.12,54.95],[-17.07,54.99],[-17.1,38,2.9,half],
 [-17.12,4.7],[-12.6,4.65],[1,4.65,2.2,Math.PI],[17.12,4.7]
]
const pubWalk:Stop[]=[
 [-27,8],[-27,10.65,2.6,0],[-27,3.2],[-13,3.12,2.8,Math.PI],
 [-26.9,3.22],[-27.1,5]
]
const shopping:Stop[]=[
 [-105,52.4],[-101.2,52.2,3,Math.PI],[-96,52.2,2.2,Math.PI],
 [-96,56.2],[-108,56.2],[-108,52.5]
]
const routes:[color:number,stops:Stop[],start:number,pace:number][]=[
 [0x9a4933,promenade,0,1.19],[0xb72d4b,promenade,6,1.28],
 [0x797c83,inner,3,.99],[0x45875a,inner,0,1.48],
 [0x857842,pubWalk,0,1.11],[0x794ab2,shopping,0,1.24]
]

function turn(from:number,to:number){
 return Math.atan2(Math.sin(to-from),Math.cos(to-from))
}

export function pedestrians(scene:Scene){
 const walkers=routes.map(([color,route,start,pace])=>{
  const model=person(color),[x,z]=route[start]
  model.position.set(x,.021,z)
  const goal=(start+1)%route.length
  model.rotation.y=Math.atan2(route[goal][0]-x,route[goal][1]-z)
  scene.add(model)
  const outside=(v:Vector3)=>v.y<2&&v.z>0&&!(route===shopping&&v.z<50)&&!(route===pubWalk&&v.z>12)
  const facing=(v:Vector3)=>Math.abs(turn(model.rotation.y,Math.atan2(v.x-model.position.x,v.z-model.position.z)))<1.38
  return {outside,facing,model,route,goal,pace,speed:pace,pause:0,greeting:0,cooldown:0,met:false,waitYaw:0,watch:0,partner:null as Vector3|null,replyDelay:0}
 })
 return (dt:number,feet:Vector3,rain:boolean,gesture=0,peers?:readonly Object3D[])=>{
  if(dt<=0)return
  for(const w of walkers){
   const {model,route}=w
   const pos=model.position
   const distance=feet.distanceToSquared(pos)
   model.visible=distance<74*74
   const [x,z,wait,look]=route[w.goal]
   const dx=x-pos.x,dz=z-pos.z,length=Math.hypot(dx,dz)
   const forwardX=dx/(length||1),forwardZ=dz/(length||1)
   const px=feet.x-pos.x,pz=feet.z-pos.z
   // Pick one nearby performer. Only visible peers from this room are eligible.
   const {outside,facing}=w
   let focus=feet,signal=gesture,best=gesture&&distance<16&&outside(feet)&&facing(feet)?distance:16
   if(peers&&model.visible)for(const peer of peers){
    if(!peer.visible||(!peer.userData.wave&&!peer.userData.dance))continue
    const d=pos.distanceToSquared(peer.position)
    if(d>=best||!outside(peer.position)||!facing(peer.position))continue
    focus=peer.position;signal=peer.userData.dance?2:1;best=d
   }
   const playerYaw=Math.atan2(focus.x-pos.x,focus.z-pos.z)
   const inSight=outside(focus)&&pos.distanceToSquared(focus)<16
   const canSee=inSight&&Math.abs(turn(model.rotation.y,playerYaw))<1.38
   w.pause=Math.max(0,w.pause-dt)
   w.greeting=Math.max(0,w.greeting-dt)
   w.cooldown=Math.max(0,w.cooldown-dt)
   if(distance>36)w.met=false
   w.replyDelay=Math.max(0,w.replyDelay-dt)
   if(w.partner!==focus){w.partner=focus;w.watch=0;w.greeting=0}
   const watching=canSee&&signal===2&&!rain&&best>1.2&&best<12
   w.watch=watching?w.watch+dt:0
   const dancing=w.watch>.7+(w.pace-1)*.8&&w.watch<5.5
   model.userData.dance=dancing
   if(dancing)w.greeting=0
   else if(canSee&&signal===1&&!w.replyDelay&&!w.greeting){
    w.greeting=1.48;w.replyDelay=4;w.met=true;w.cooldown=13
   }else if(canSee&&focus===feet&&distance<7&&!w.met&&!w.cooldown){
    w.met=true;w.greeting=1.38;w.cooldown=13
   }
   if(!inSight)w.greeting=0
   model.userData.wave=w.greeting>.16&&w.greeting<1.21
   if(length<.16||length<1.15&&Math.hypot(feet.x-x,feet.z-z)<.85&&feet.y<2){
    w.goal=(w.goal+1)%route.length
    w.waitYaw=look??model.rotation.y
    w.pause=(wait??0)*(rain?.33:1)
   }
   // Steer on the pavement, never accumulating a permanent route offset.
   let avoid=0,brake=1
   const passing=(ox:number,oz:number,clearance:number)=>{
    const ahead=ox*forwardX+oz*forwardZ,side=ox*forwardZ-oz*forwardX
    if(ahead<-.24||ahead>1.8||Math.abs(side)>clearance)return
    const urgency=(1-MathUtils.smoothstep(ahead,.3,1.8))*(1-Math.abs(side)/clearance)
    avoid+=(side<0?1:-1)*urgency
    brake=Math.min(brake,1-.75*urgency)
   }
   if(distance<5&&outside(feet))passing(px,pz,.97)
   for(const other of walkers){
    if(w===other)continue
    const p=other.model.position
    if(pos.distanceToSquared(p)<4)passing(p.x-pos.x,p.z-pos.z,.78)
   }
   const halted=w.pause>0||w.greeting>0||dancing
   const pace=w.pace*(rain?1.19:1)
   const target=approachSpeed(length,pace*brake,!!wait)
   w.speed=MathUtils.damp(w.speed,halted?0:target,halted?10:5,dt)
   const sidestep=MathUtils.clamp(avoid,-1,1)*w.speed
   const moveX=w.speed*forwardX+sidestep*forwardZ
   const moveZ=w.speed*forwardZ-sidestep*forwardX
   const speed=Math.hypot(moveX,moveZ)
   const yaw=w.greeting||dancing?playerYaw:w.pause?w.waitYaw:Math.atan2(moveX,moveZ)
   model.rotation.y+=MathUtils.clamp(turn(model.rotation.y,yaw),-4.3*dt,4.3*dt)
   const stride=halted?1:MathUtils.clamp(Math.cos(turn(model.rotation.y,yaw)),0,1)
   pos.x+=moveX*dt*stride;pos.z+=moveZ*dt*stride
   model.userData.speed=speed*stride
   const banking=MathUtils.clamp(turn(model.rotation.y,yaw),-.65,.65)
   model.userData.lean=MathUtils.damp(model.userData.lean??0,-banking*speed*.16,8,dt)
   const glance=canSee?MathUtils.clamp(turn(model.rotation.y,playerYaw),-.65,.65):0
   model.userData.lookYaw=MathUtils.damp(model.userData.lookYaw||0,glance,7,dt)
   const tilt=canSee?MathUtils.clamp((1.63*(model.scale.y-1)-focus.y)/Math.max(1,pos.distanceTo(focus)),-.24,.24):0
   model.userData.lookPitch=MathUtils.damp(model.userData.lookPitch||0,tilt,7,dt)
  }
 }
}
