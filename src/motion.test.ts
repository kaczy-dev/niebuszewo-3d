import {it,expect} from 'vitest'
import {Vector3} from 'three'
import {readStick,stickOrigin} from './stick'
import {motion,followsSlope,gaitAdvance,stepDirection} from './motion'

const dt=1/60
function drive(m:ReturnType<typeof motion>,x:number,ground=true,grip=1){
 const v=new Vector3(x,0,0)
 const jump=m.update(dt,v,0,ground,true,grip,false,false)
 m.resolve(v,dt,0)
 return jump
}
it('flexes gradually after contact and releases the pose on a new jump',()=>{
 const m=motion(),pose:Record<string,number>={}
 const sample=()=>{m.animate(pose,true);return pose.land}
 m.resolve({x:0,z:0},dt,4.8)
 expect(sample()).toBe(0)
 drive(m,0)
 const first=sample()
 expect(first).toBeGreaterThan(0)
 expect(first).toBeLessThan(.2)
 for(let i=0;i<4;i++)drive(m,0)
 expect(sample()).toBeCloseTo(.8,2)
 for(let i=0;i<20;i++)drive(m,0)
 expect(sample()).toBe(0)
 m.resolve({x:0,z:0},dt,9)
 drive(m,0)
 m.jump()
 expect(drive(m,0)).toBe(true)
 expect(sample()).toBe(0)
})
it('brakes without banking sideways during an immediate reversal',()=>{
 const m=motion(),pose:Record<string,number>={}
 m.reset(-Math.PI/2)
 for(let i=0;i<30;i++)drive(m,6)
 for(let i=0;i<5;i++)drive(m,-6)
 m.animate(pose,true)
 expect(Math.abs(pose.lean)).toBeLessThan(.001)
 expect(pose.brake).toBeLessThan(0)
})
it('accelerates, turns and brakes without crossing zero',()=>{
 const m=motion()
 drive(m,7)
 expect(m.speed).toBeGreaterThan(0)
 expect(m.speed).toBeLessThan(1)
 for(let i=0;i<30;i++)drive(m,7)
 expect(m.speed).toBeCloseTo(7)
 expect(m.facing).toBeCloseTo(-Math.PI/2)
 for(let i=0;i<16;i++)drive(m,0)
 expect(m.speed).toBeCloseTo(0)
})
it('limits midair steering and preserves momentum on snow',()=>{
 const m=motion()
 for(let i=0;i<30;i++)drive(m,7)
 drive(m,-7,false)
 expect(m.speed).toBeGreaterThan(6.8)
 drive(m,0,true,.62)
 expect(m.speed).toBeGreaterThan(6.5)
 m.reset(1)
 expect(m.speed).toBe(0)
})
it('buffers one jump on landing and allows a short late jump',()=>{
 const m=motion()
 m.jump()
 expect(drive(m,0,false)).toBe(false)
 expect(drive(m,0)).toBe(true)
 expect(drive(m,0,false)).toBe(false)
 drive(m,0)
 m.jump()
 expect(drive(m,0,false)).toBe(true)
 m.jump()
 for(let i=0;i<15;i++)expect(drive(m,0,false)).toBe(false)
 expect(drive(m,0)).toBe(false)
})

it('slides from sprint with existing momentum until released',()=>{
 const m=motion(),pose:Record<string,number>={}
 for(let i=0;i<32;i++)drive(m,7)
 const v=new Vector3(-1.8,0,0)
 m.update(dt,v,0,true,true,1,true,false)
 m.animate(pose,true)
 expect(pose.skid).toBe(1)
 expect(v.x).toBeGreaterThan(6*dt)
 drive(m,0);m.animate(pose,true)
 expect(pose.skid).toBe(0)
})

it('slides along diagonal walls without rebuilding blocked momentum',()=>{
 const m=motion(),v=new Vector3()
 for(let i=0;i<30;i++)drive(m,6)
 m.resolve({x:3*dt,z:3*dt},dt,0)
 m.update(dt,v.set(3,0,3),0,true,true,1,false,false)
 expect(v.x/dt).toBeCloseTo(3)
 expect(v.z/dt).toBeCloseTo(3)
 m.reset(0)
 m.resolve({x:1,z:0},dt,0)
 m.update(dt,v.setScalar(0),0,true,true,1,false,false)
 expect(v.length()).toBe(0)
})

it('anchors off-centre thumb landings and preserves immediate edge presses',()=>{
 const origin={x:0,z:0},input={x:0,z:0}
 for(const r of [34,42,49]){
  stickOrigin(origin,6,-5,r)
  readStick(input,6-origin.x,-5-origin.z,r)
  expect(input).toEqual({x:0,z:0})
  readStick(input,6-origin.x,-5-r-origin.z,r)
  expect(input.x).toBe(0)
  expect(input.z).toBeCloseTo(-1)
  stickOrigin(origin,r,0,r)
  readStick(input,r-origin.x,0-origin.z,r)
  expect(input.x).toBeCloseTo(1)
 }
})

it('keeps straight sprints steady but allows diagonal runs and small adjustments',()=>{
 const input={x:0,z:0}
 readStick(input,2,-44,40)
 expect(input.x).toBe(0)
 expect(input.z).toBeCloseTo(-1)
 readStick(input,30,-30,40)
 expect(input.x).toBeCloseTo(Math.SQRT1_2)
 expect(input.z).toBeCloseTo(-Math.SQRT1_2)
 readStick(input,1,-14,40)
 expect(input.x).toBeGreaterThan(0)
 readStick(input,1,-2,40)
 expect(input).toEqual({x:0,z:0})
})
it('ties the gait cycle to distance, including short crouched steps',()=>{
 expect(gaitAdvance(0,4,false)).toBe(0)
 expect(gaitAdvance(.1,4,false)*40).toBeCloseTo(gaitAdvance(4,4,false))
 expect(gaitAdvance(1,1,true)).toBeGreaterThan(gaitAdvance(1,1,false))
 expect(gaitAdvance(1,4,false)).toBeGreaterThan(gaitAdvance(1,7,false))
})
it('interpolates facing across the angle seam and resets after a warp',()=>{
 const m=motion()
 m.reset(Math.PI-.01)
 m.update(dt,new Vector3(),-Math.PI+.01,true,false,1,false,false)
 expect(m.interpolate(.5)).toBeGreaterThan(Math.PI-.01)
 expect(m.interpolate(.5)).toBeLessThan(Math.PI+.01)
 m.reset(1)
 expect(m.interpolate(.25)).toBe(1)
})
it('slows acceleration briefly after a heavy landing',()=>{
 const m=motion()
 m.resolve({x:0,z:0},dt,9)
 drive(m,7)
 const first=m.speed
 m.reset(0);drive(m,7)
 expect(first).toBeLessThan(m.speed)
})

it('reverses the step cycle only for deliberate backward motion',()=>{
 expect(stepDirection(0,-1,0).sign).toBe(1)
 expect(stepDirection(0,-1,0).twist).toBeCloseTo(0)
 expect(stepDirection(0,1,0).sign).toBe(-1)
 expect(stepDirection(1,.05,0).sign).toBe(1)
 expect(stepDirection(1,0,0).twist).toBeLessThan(0)
 expect(stepDirection(1,0,Math.PI/2).sign).toBe(-1)
})

it('leans and plants a foot when changing direction at constant target speed',()=>{
 const m=motion(),pose:Record<string,number>={}
 for(let i=0;i<60;i++)drive(m,7)
 const prior=m.facing
 for(let i=0;i<5;i++){
  const wish=new Vector3(0,0,-7)
  m.update(dt,wish,0,true,true,1,false,false)
  m.resolve(wish,dt,0)
 }
 m.animate(pose,true)
 expect(m.facing).toBeGreaterThan(prior)
 expect(m.facing-prior).toBeLessThan(12*dt*5)
 expect(pose.lean).toBeGreaterThan(0)
 expect(pose.brake).toBeLessThan(0)
 expect(m.speed).toBeLessThan(7)
})

it('brakes through a reversal before pushing off and recovers at cruising speed',()=>{
 const m=motion(),pose:Record<string,number>={}
 for(let i=0;i<60;i++)drive(m,7)
 for(let i=0;i<10;i++)drive(m,-7)
 m.animate(pose,true)
 expect(pose.brake).toBeLessThan(-.05)
 expect(m.speed).toBeLessThan(3)
 for(let i=0;i<20;i++)drive(m,-7)
 m.animate(pose,true)
 expect(pose.brake).toBeGreaterThan(.03)
 for(let i=0;i<60;i++)drive(m,-7)
 m.animate(pose,true)
 expect(pose.lean).toBeCloseTo(0)
 expect(pose.brake).toBeCloseTo(0)
 expect(Math.sin(m.facing)).toBeCloseTo(1)
})

it('eases the last planted step and does not drift after letting go',()=>{
 const m=motion()
 for(let i=0;i<30;i++)drive(m,7)
 drive(m,0)
 const fastDrop=7-m.speed
 for(let i=0;i<11;i++)drive(m,0)
 const previous=m.speed
 drive(m,0)
 expect(previous-m.speed).toBeLessThan(fastDrop)
 for(let i=0;i<5;i++)drive(m,0)
 expect(m.speed).toBe(0)
})

it('stops within a doorway approach while preserving longer stops on snow',()=>{
 function stopDistance(speed:number,grip:number){
  const m=motion()
  for(let i=0;i<60;i++)drive(m,speed,true,grip)
  let distance=0
  for(let i=0;i<40;i++){drive(m,0,true,grip);distance+=m.speed*dt}
  expect(m.speed).toBe(0)
  return distance
 }
 expect(stopDistance(3,1)).toBeLessThan(.11)
 const sprint=stopDistance(7,1)
 expect(sprint).toBeGreaterThan(.45)
 expect(sprint).toBeLessThan(.62)
 expect(stopDistance(7,.62)).toBeGreaterThan(sprint*1.5)
})

it('plants and turns before the first opposite sprint stride',()=>{
 const m=motion(),v=new Vector3()
 m.reset(-Math.PI/2)
 for(let i=0;i<30;i++)drive(m,7)
 for(let i=0;i<11;i++){
  m.update(dt,v.set(-7,0,0),0,true,true,1,false,false)
  m.resolve(v,dt,0)
 }
 expect(v.x).toBeLessThan(0)
 expect(m.speed).toBeLessThan(1)
 expect(Math.sin(m.facing)).toBeGreaterThan(0)
})

it('keeps downhill contact without snapping jumps, drops or solid surfaces',()=>{
 expect(followsSlope(2.011,2,-.23,true,false)).toBe(true)
 expect(followsSlope(2.08,2,-.23,true,false)).toBe(true)
 expect(followsSlope(2.08,2,-3,false,false)).toBe(false)
 expect(followsSlope(2.01,2,4,false,false)).toBe(false)
 expect(followsSlope(2.06,2,-.23,true,true)).toBe(false)
 expect(followsSlope(2.2,2,-.23,true,false)).toBe(false)
 expect(followsSlope(.01,0,-.23,true,false)).toBe(false)
})
