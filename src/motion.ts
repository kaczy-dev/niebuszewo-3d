import {MathUtils,Vector3} from 'three'

const {damp,clamp}=MathUtils
// Full left-right cycle, calibrated to the walk, jog and sprint poses.
export function gaitAdvance(distance:number,speed:number,crouched:boolean,rise=0){
 const stride=crouched?1.18:1.43+1.12*MathUtils.smoothstep(speed,1.35,4.2)+1.08*MathUtils.smoothstep(speed,4.2,7.2)
 if(rise&&distance>0){
  // One footfall per tread while walking, two treads per running step.
  const stairStride=.72*(1+MathUtils.smoothstep(speed,1.12,2.22))
  const grade=MathUtils.smoothstep(Math.abs(rise)/distance,.12,.48)
  return distance/MathUtils.lerp(stride,stairStride,grade)
 }
 return distance/stride
}
// Project the resolved displacement into the character's local frame.
// A dead band near a sideways step keeps slight thumb drift from reversing it.
export function stepDirection(dx:number,dz:number,facing:number){
 const forward=-Math.sin(facing)*dx-Math.cos(facing)*dz
 const side=-Math.cos(facing)*dx+Math.sin(facing)*dz
 const sign=forward< -Math.abs(side)*.22?-1:1
 return {sign,twist:clamp(Math.atan2(side*sign,Math.abs(forward)), -1.05,1.05)}
}
export function motion(){
 const velocity=new Vector3(),change=new Vector3()
 let skid=0,lockout=0,lastCrouch=false,previousFacing=0,landing=0
 let facing=0,grace=0,queued=0,air=0,compression=0,lean=0,brake=0,squat=0,slide=0
 let impactAge=0,impactStrength=0
 function reset(yaw:number){
  skid=lockout=0;lastCrouch=false
  previousFacing=facing=yaw;landing=0;velocity.setScalar(0)
  grace=queued=air=compression=lean=brake=squat=slide=0
  impactAge=impactStrength=0
 }
 function jump(){queued=.15}
 function update(delta:number,wish:Vector3,yaw:number,ground:boolean,free:boolean,grip:number,crouch:boolean,bike:boolean){
  previousFacing=facing
  landing=Math.max(0,landing-delta)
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
  const projection=velocity.dot(wish)
  const reversing=projection<0
  const decel=speed>goal||reversing
  // Ease the last footfall on release while keeping a firm planted turn
  // when the stick crosses the centre. Both are limited by ground grip.
  const running=MathUtils.smoothstep(speed,1.5,7)
  // Distinguish a deliberate stop or about-face from easing the thumb
  // back to walking speed. Keep the existing analogue response in between.
  const release=1-MathUtils.smoothstep(goal,0,.8)
  const opposition=reversing?-projection/(speed*goal):0
  const plant=MathUtils.smoothstep(opposition,.35,.95)
  const stopping=(reversing?30:24+6*MathUtils.smoothstep(speed,0,3))
    +Math.max(8*release,10*plant)
  const rate=skid>0?10*grip:ground?(bike?(decel?12:7):(decel?stopping:21))*grip:goal?6:1
  // Recover balance after a drop, without delaying braking or a buffered jump.
  const balance=ground&&!bike&&!decel&&!launch?1-.44*landing/.22:1
  change.copy(wish).sub(velocity).clampLength(0,rate*balance*delta)
  velocity.add(change)
  let intended=skid>0?facing:free?(goal>.01?Math.atan2(-wish.x,-wish.z):facing):yaw
  // On a bend the torso leads the path slightly, with less sideways
  // sliding at sprint speed. A reversal still pivots into the new stride.
  if(free&&ground&&!bike&&!skid&&running>0&&goal>.01&&!reversing){
   const path=Math.atan2(-velocity.x,-velocity.z)
   const offset=path-intended
   intended+=Math.atan2(Math.sin(offset),Math.cos(offset))*.58*running
  }
  const difference=Math.atan2(Math.sin(intended-facing),Math.cos(intended-facing))
  const limit=delta*(bike?5:!ground?7:free?12-3.5*running+plant*5:12)
  const turn=clamp(difference*(1-Math.exp(-delta*19)),-limit,limit)
  facing+=turn
  // Plant the outside foot on a reversal. Bank into running curves only
  // once the new heading and actual momentum begin to agree.
  const alignment=goal>.01&&speed>.01?clamp(velocity.dot(wish)/(Math.max(.01,velocity.length())*goal),0,1):0
  const turnLoad=turn/Math.max(delta,.0001)*Math.min(speed,7)*(free&&!bike?alignment:1)
  lean=damp(lean,clamp(turnLoad*.005,-.32,.32),10,delta)
  // Derive posture from actual speeding up or slowing down. Equal-speed
  // direction changes also shed momentum before the next push-off.
  const acceleration=(velocity.length()-speed)/Math.max(delta,.0001)
  const effort=ground&&!bike?clamp(acceleration*.005,-.15,.12):0
  brake=damp(brake,effort,11,delta)
  squat=damp(squat,crouch?1:0,16,delta)
  air=damp(air,!ground||launch?1:0,17,delta)
  // Knees flex over several simulation ticks before the slower recovery.
  // Keep the buffered jump responsive even during the compression phase.
  if(launch||bike)impactStrength=compression=0
  if(impactStrength){
   impactAge+=delta
   const peak=.055+.035*impactStrength
   compression=impactStrength*(impactAge<peak?MathUtils.smoothstep(impactAge,0,peak):
    1-MathUtils.smoothstep(impactAge,peak,peak+.16+.12*impactStrength))
   if(!compression)impactStrength=0
  }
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
  if(impact>6.5)landing=.22
  if(impact>2.6){
   impactStrength=Math.min(1,impact/6)
   impactAge=0
   air=0
  }
  slide=Math.hypot(actual.x,actual.z)/dt
 }
 function animate(data:Record<string,number>,onFoot:boolean){
  data.skid=onFoot?Math.min(1,skid*9):0
  data.speed=onFoot?slide:0
  data.air=onFoot?air:0;data.land=onFoot?compression:0
  data.squat=onFoot?squat:0;data.lean=onFoot?lean:0;data.brake=onFoot?brake:0
 }
 return {reset,jump,update,resolve,animate,interpolate:(alpha:number)=>MathUtils.lerp(previousFacing,facing,alpha),get sliding(){return skid>0},get facing(){return facing},get speed(){return slide}}
}

// Follow shallow downhill steps without pulling jumps or solid contacts down.
export function followsSlope(y:number,base:number,vy:number,supported:boolean,solid:boolean){
 return base>0&&vy<=0&&!solid&&y<=base+.012+(supported ? .10 : 0)
}
