import {expect,it} from 'vitest'
import {approachSpeed,chaseVelocity} from './locomotion'

it('brakes through a reversal and reaches the target speed without overshoot',()=>{
 const v={x:4,z:0}
 chaseVelocity(v,-12,0,4,1/60)
 expect(v.x).toBeCloseTo(3.75)
 for(let i=0;i<60;i++)expect(chaseVelocity(v,-12,0,4,1/60)).toBeLessThanOrEqual(4)
 expect(v.x).toBeCloseTo(-4)
})
it('bounds diagonal acceleration and stops without jitter',()=>{
 const v={x:0,z:0}
 expect(chaseVelocity(v,5,5,4.25,1/60)).toBeCloseTo(10/60)
 for(let i=0;i<60;i++)chaseVelocity(v,0,0,4.25,1/60)
 expect(v).toEqual({x:0,z:0})
})
it('slows a pedestrian before a stop without slowing at every waypoint',()=>{
 expect(approachSpeed(.2,1.5,true)).toBeLessThan(1)
 expect(approachSpeed(.2,1.5,false)).toBe(1.5)
 expect(approachSpeed(.08,1.5,true)).toBe(0)
})
