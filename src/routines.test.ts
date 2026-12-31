import {expect,it} from 'vitest'
import {localWalk,routine} from './routines'

it('stops at a work site, pauses for the player and resumes from a save',()=>{
 const points=[[0,0],[1,0],[2,0]]
 const walk=localWalk(points,1),p={x:0,z:0}
 walk.step(p,1,0,0,false)
 walk.step(p,1,0,0,false)
 expect(walk.busy).toBe(true)
 expect(p.x).toBe(2)
 const saved=walk.capture()
 walk.step(p,1,0,0,true)
 expect(walk.capture()).toEqual(saved)
 const restored=localWalk(points,1)
 restored.restore(saved)
 for(let i=0;i<10;i++)restored.step(p,1,0,0,false)
 expect(restored.busy).toBe(false)
 restored.step(p,.5,0,0,false)
 expect(p.x).toBeCloseTo(1.5)
})
it('uses distinct errands in daylight, at sunset and at night',()=>{
 for(let i=0;i<4;i++){
  expect(new Set([0,1,2].map(phase=>routine(i,phase)[3])).size).toBe(3)
 }
 const walk=localWalk([[0,0],[1,0]],1)
 walk.restore({next:300,rest:5})
 const pos={x:0,z:0}
 expect(walk.step(pos,.5,2,0,false)).toBeLessThan(1)
 expect(pos.x).toBeGreaterThan(0)
})
