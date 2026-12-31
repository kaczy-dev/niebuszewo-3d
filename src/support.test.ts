import {it,expect} from 'vitest'
import {gaitAdvance} from './motion'
import {stairContact} from './support'
it('measures all tread centres and both landings independently of ramp height',()=>{
 for(let floor=0;floor<11;floor++){
  const y=floor*2.88
  for(const a of [-1,1])for(let i=0;i<8;i++){
   const top=y+(a>0?1.44:0)+(i+1)*.18
   expect(stairContact(a*.92,top-.12,-4.84+a*(i-3.5)*.36)).toBeCloseTo(top)
  }
  expect(stairContact(0,y+.04,-2)).toBeCloseTo(y)
  expect(stairContact(0,y+1.48,-7)).toBeCloseTo(y+1.44)
 }
})
import {stairSpeed,streetSurface,hillSurface,treadSurface} from './support'

it('matches strip corners, end overlap and the highest street layer',()=>{
 const s=streetSurface()
 s.add(-32,0,-8,0,4,.049)
 s.add(-24,-12,-24,8,2,.026)
 expect(s.at(-24,0)).toBe(.049)
 expect(s.at(-24,-9)).toBe(.026)
 expect(s.at(-7.66,1.99)).toBe(.049)
 expect(s.at(-7.6,0)).toBe(0)
 expect(s.at(-20,-2.1)).toBe(0)
})
it('uses the rendered hill height also for off-centre spawns',()=>{
 expect(hillSurface(56,-10)).toBeCloseTo(4.625)
 expect(hillSurface(48.5,6)).toBeCloseTo(1.525)
 expect(hillSurface(56,37)).toBe(0)
 expect(hillSurface(0,0)).toBe(0)
})
it('supports both flights without pushing airborne or outside players up',()=>{
 for(let floor=0;floor<11;floor++)for(const side of [-1,1])for(let i=0;i<8;i++){
  const y=floor*2.88+(side>0?1.44:0)+i*.18
  const z=-4.84+side*(i-3.5)*.36
  expect(treadSurface(side,y+.11,z)).toBeCloseTo(y+.18)
  expect(treadSurface(side,y+.48,z)).toBe(y+.48)
  expect(treadSurface(side*3,y+.11,z)).toBe(y+.11)
 }
})
it('brakes before either flight and releases on the landing',()=>{
 for(const side of [-1,1])for(const direction of [-1,1]){
  const y=(side>0?1.44:0)+(direction>0?1.44:0)
  const edge=-4.84+side*direction*1.44
  expect(stairSpeed(side,y,edge,7.2)).toBeCloseTo(2.448)
  expect(stairSpeed(side,y,edge+side*direction*.5,4)).toBeCloseTo(2.84)
  expect(stairSpeed(side,y,edge+side*direction,4)).toBeCloseTo(4)
  expect(stairSpeed(side,y,edge,1.8)).toBeCloseTo(1.05)
  expect(stairSpeed(side,33,edge,7)).toBe(7)
 }
})
it('crosses all risers without snapping or dropping beneath the tread',()=>{
 let maxDelta=0,minClearance=1
 for(const x of [-1,1])for(let f=0;f<11;f++){
  const base=f*2.88+(x>0?1.44:0)
  let previous=base+.012
  for(let cm=-16;cm<=288;cm++){
   const run=cm/100
   const y=base+.012+Math.max(0,run)*.5
   const top=treadSurface(x,y,-4.84+x*(run-1.44))
   maxDelta=Math.max(maxDelta,Math.abs(top-previous))
   minClearance=Math.min(minClearance,top-base-Math.min(8,Math.floor(cm/36)+1)*.18)
   previous=top
  }
 }
 expect(maxDelta).toBeLessThan(.018)
 expect(minClearance).toBeGreaterThan(-1e-8)
})
it('keeps support at a riser when the interpolated landing trails the ramp by 3 cm',()=>{
 for(const side of [-1,1])for(let floor=0;floor<11;floor++)for(let i=1;i<8;i++){
  const y=floor*2.88+(side>0?1.44:0)+i*.18
  const edge=-4.84+side*(i*.36-1.44)
  const before=treadSurface(side,y-.035,edge-side*.01)
  const after=treadSurface(side,y-.025,edge+side*.01)
  expect(after).toBeCloseTo(y+.18)
  expect(Math.abs(after-before)).toBeLessThan(.003)
  expect(treadSurface(side,y-.1,edge)).toBe(y-.1)
 }
})
it('syncs walking and running cycles to the physical rise in either direction',()=>{
 for(const rise of [-.18,.18]){
  expect(gaitAdvance(.36,1,false,rise)).toBeCloseTo(.5)
  expect(gaitAdvance(.36,2.4,false,rise)).toBeCloseTo(.25)
  expect(gaitAdvance(.36,1,false,rise*.05)).toEqual(gaitAdvance(.36,1,false))
 }
})
