import {MathUtils,Vector3} from 'three'

const {damp,clamp}=MathUtils
export function motion(){
 const velocity=new Vector3(),change=new Vector3()
 let skid=0,lockout=0,lastCrouch=false
 let facing=0,grace=0,queued=0,air=0,compression=0,lean=0,brake=0,squat=0,slide=0
 function reset(yaw:number){
  skid=lockout=0;lastCrouch=false
  facing=yaw;velocity.setScalar(0)
  grace=queued=air=compression=lean=brake=squat=slide=0
 }
 function jump(){queued=.15}
 function update(delta:number,wish:Vector3,yaw:number,ground:boolean,free:boolean,grip:number,crouch:boolean,bike:boolean){
  grace=ground?.095:Math.max(0,grace-delta)
  const launch=queued>0&&grace>0&&!crouch&&!bike
  queued=launch?0:Math.max(0,queued-delta)
  if(launch)grace=0
  const speed=velocity.length(),goal=wish.length()
  lockout=Math.max(0,lockout-delta)
  if(ground&&crouch&&!lastCrouch&&!bike&&!lockout&&speed>5.3){
   skid=.43;lockout=1.15
  }
  lastCrouch=crouch
  if(!ground||bike||!crouch||speed<1.6)skid=0
  skid=Math.max(0,skid-delta)
  if(skid>0)wish.setScalar(0)
  const decel=speed>goal||velocity.dot(wish)<0
  const rate=skid>0?10*grip:ground?(bike?(decel?12:7):(decel?30:21))*grip:goal?6:1
  change.copy(wish).sub(velocity).clampLength(0,rate*delta)
  velocity.add(change)
  const intended=skid>0?facing:free?(goal>.01?Math.atan2(-wish.x,-wish.z):facing):yaw
  const difference=Math.atan2(Math.sin(intended-facing),Math.cos(intended-facing))
  const limit=delta*(bike?5:ground?12:7)
  facing+=clamp(difference*(1-Math.exp(-delta*19)),-limit,limit)
  lean=damp(lean,clamp(difference,-1,1)*Math.min(speed/7,1)*.32,10,delta)
  brake=damp(brake,clamp((goal-speed)*.03,-.15,.12),11,delta)
  squat=damp(squat,crouch?1:0,16,delta)
  air=damp(air,!ground||launch?1:0,17,delta)
  compression=damp(compression,0,10,delta)
  wish.copy(velocity).multiplyScalar(delta)
  return launch
 }
 function resolve(actual:{x:number,z:number},dt:number,impact:number){
  // Drop blocked momentum while preserving motion parallel to a wall.
  const dx=actual.x/dt-velocity.x,dz=actual.z/dt-velocity.z
  const correction=dx*dx+dz*dz
  if(correction>.0025){
   // Project along the collision correction instead of clipping world axes.
   // Cap the impulse so depenetration cannot launch a stationary character.
   const fraction=clamp(-(velocity.x*dx+velocity.z*dz)/correction,0,1)
   velocity.x+=dx*fraction;velocity.z+=dz*fraction
  }
  if(impact>2.6){compression=Math.min(1,impact/6);air=0}
  slide=Math.hypot(actual.x,actual.z)/dt
 }
 function animate(data:Record<string,number>,onFoot:boolean){
  data.skid=onFoot?Math.min(1,skid*9):0
  data.speed=onFoot?slide:0
  data.air=onFoot?air:0;data.land=onFoot?compression:0
  data.squat=onFoot?squat:0;data.lean=onFoot?lean:0;data.brake=onFoot?brake:0
 }
 return {reset,jump,update,resolve,animate,get facing(){return facing},get speed(){return slide}}
}
