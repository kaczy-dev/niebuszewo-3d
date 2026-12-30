import {it,expect} from 'vitest'
import {Scene,Vector3} from 'three'
import {vehicles,validFleet} from './vehicles'

it('host grants the first nearby request only, blocking a second vehicle for that driver',()=>{
 const f=vehicles(new Scene())
 f.remote(1,2,-51,0,11.4,0)
 expect(f.claim(0,0,-51,0,11.4)).toBe(false)
 f.remote(3,2,-51,0,11.4,0)
 f.remote(1,3,4,0,2,0)
 f.remote(3,0,-99,0,12,0)
 expect(f.states[0]).toEqual([1,-51,.035,11.4,0])
 expect(f.states[1][0]).toBe(-1)
 f.remote(2,3,4,0,2,0)
 expect(f.states[1][0]).toBe(2)
 expect(validFleet(f.states)).toBe(true)
})
it('parks at the last accepted pose and ignores stale packets after a disconnect',()=>{
 const f=vehicles(new Scene())
 f.remote(1,2,-51,0,11.4,0)
 f.remote(1,0,-55,.05,12,1)
 f.release(1)
 f.remote(1,0,-56,.05,12,2)
 expect(f.states[0]).toEqual([-1,-55,.05,12,1])
 expect(f.goals[0].slice(1)).toEqual([-55,12])
 expect(f.claim(0,0,-51,0,11.4)).toBe(false)
 expect(f.claim(0,0,-55,0,12)).toBe(true)
})
it('mirrors parked positions, keeping local steering independent of echoes',()=>{
 const host=vehicles(new Scene()),guest=vehicles(new Scene())
 host.remote(2,3,4,0,2,0)
 host.remote(2,1,6,0,4,.34)
 guest.mirror(host.states,2)
 guest.mount(1)
 expect(guest.drive(0,0,0,new Vector3())).toBe(.34)
 guest.sync(new Vector3(7,0,4),.37)
 guest.mirror(host.states,2)
 expect(guest.states[1]).toEqual([2,7,0,4,.37])
 host.remote(2,-1,6,0,5,.34)
 guest.mirror(host.states,2)
 expect(guest.states[1]).toEqual([-1,6,0,4,.34])
})
it('rejects duplicate owners, invalid slots and malformed or non-finite states',()=>{
 const parked=[-1,4,0,2,0]
 for(const row of [null,[5,1,1,1,1],[1,1,1,NaN,1],[2,1,1],[-1,1,400,1,1]]){
  expect(validFleet([parked,row])).toBe(false)
 }
 expect(validFleet([[2,1,1,1,1],[2,1,1,1,1]])).toBe(false)
 expect(validFleet([parked,parked])).toBe(true)
})
