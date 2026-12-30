import {it,expect} from 'vitest'
import {streetSurface,hillSurface,treadSurface} from './support'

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
