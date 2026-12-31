import {expect,it} from 'vitest'
import {guardPatrol} from './guardPatrol'
import {Routes} from './routes'

it('waits, then patrols without a debt',()=>{
 const guard=guardPatrol(),map=new Routes()
 for(let i=0;i<190;i++)guard.update(map,.1,0,0,false,true)
 expect(guard.state.speed).toBe(0)
 for(let i=0;i<25;i++)guard.update(map,.1,0,0,false,true)
 expect(guard.state.z).toBeLessThan(12)
 expect(guard.state.chasing).toBe(false)
})
it('detours around a wall, follows a changed destination and breaks off on payment',()=>{
 const guard=guardPatrol(),map=new Routes()
 map.obstacle(-21,1,13,.4,2,6)
 const original=map.path(0,0,8,2)
 let passed=false
 for(let i=0;i<150;i++){
  guard.update(map,.1,-12,13,true,true)
  const {x,z}=guard.state
  if(Math.abs(x+21)<.5){passed=true;expect(Math.abs(z-13)).toBeGreaterThan(3)}
 }
 expect(passed).toBe(true)
 expect(guard.state.near).toBe(true)
 for(let i=0;i<60;i++)guard.update(map,.1,-12,5,true,true)
 expect(guard.state.z).toBeLessThan(7)
 guard.update(map,.1,-12,5,false,true)
 expect(guard.state.chasing).toBe(false)
 expect(guard.state.near).toBe(false)
 expect(map.path(0,0,8,2)).toEqual(original)
 guard.update(map,.1,-12,5,true,false)
 expect(guard.state.chasing).toBe(false)
})
