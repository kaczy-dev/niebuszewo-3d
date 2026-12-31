import {it,expect} from 'vitest'
import {restartSpot,shotHeading,shotBuffer} from './ballControl'
it('assigns corners and goal kicks at both ends',()=>{
 for(const end of [-1,1]){
  const corner=restartSpot(-5,30+end*18,-end,.135)
  expect(corner.side).toBe(end)
  expect(corner.x).toBeLessThan(-10)
  expect(corner.label).toBe('Rzut rożny')
  expect(restartSpot(5,30+end*18,end,.135).label).toBe('Od bramki')
 }
})
it('only corrects marginal misses toward the attacking goal',()=>{
 for(const side of [1,-1]){
  const yaw=Math.atan2(-2.5,-side*10)
  const corrected=shotHeading(0,30+side*7,yaw,side,.5)
  expect(Math.abs(Math.tan(corrected)*10)).toBeLessThan(2.36)
  expect(shotHeading(0,30+side*7,yaw,-side,.5)).toBe(yaw)
  expect(shotHeading(0,30+side*7,1.52,side,.5)).toBe(1.52)
 }
})
it('plays an early touch once, cancels and expires after twelve ticks',()=>{
 const b=shotBuffer()
 b.arm(.6,false,2)
 for(let n=0;n<11;n++)expect(b.take(false)).toBeUndefined()
 expect(b.take(true)).toEqual({power:.6,pass:false,yaw:2})
 expect(b.take(true)).toBeUndefined()
 b.arm(.5,true,1)
 for(let n=0;n<12;n++)b.take(false)
 expect(b.take(true)).toBeUndefined()
 b.arm(.7,false,1)
 b.clear()
 expect(b.take(true)).toBeUndefined()
})
