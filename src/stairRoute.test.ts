import {expect,it} from 'vitest'
import {stairRoute} from './stairRoute'
it('changes sides on the landing in both directions across all floors',()=>{
 for(let i=0;i<11;i++){
  const a={x:-.92,y:i*2.88+.72,z:-4.84},b={x:.92,y:i*2.88+2.16,z:-4.84}
  const turn=[{x:-.92,z:-7.02},{x:.92,z:-7.02}]
  expect(stairRoute(a,b)?.slice(0,2)).toEqual(turn)
  expect(stairRoute(b,a)?.slice(0,2)).toEqual(turn.reverse())
 }
})
it('excludes walls, unrelated rooms and impossible elevations',()=>{
 const a={x:0,y:0,z:-2}
 for(const x of [0,2,4])expect(stairRoute(a,{x,y:.72,z:-4.84})).toBeUndefined()
 expect(stairRoute(a,{x:-.92,y:1.9,z:-4.84})).toBeUndefined()
})
