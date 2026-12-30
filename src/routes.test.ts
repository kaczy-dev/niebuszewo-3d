import {it,expect} from 'vitest'
import {Routes} from './routes'
import {field} from './pitchFrame'
it('navigates through a door instead of crossing the walls',()=>{
 const r=new Routes()
 r.obstacle(-3,1,1,4,2,.1);r.obstacle(3,1,1,4,2,.1)
 const path=r.path(-2,0,-2,4)
 expect(path.at(-1)).toEqual([-2,4])
 expect(path).toContainEqual([0,1])
 expect(r.path(-2,4,0,0).at(-1)).toEqual([0,0])
})

it('rejects wrapped starts and destinations without corrupting cached paths',()=>{
 const r=new Routes()
 const local=r.path(0,0,0,4)
 for(const [x,z] of [[303,0],[-303,0],[151,0],[0,-151],[152,0],[NaN,0],[0,Infinity]]){
  expect(r.path(x,z,0,4)).toEqual([])
  expect(r.path(0,0,x,z)).toEqual([])
 }
 expect(r.path(0,0,0,4)).toEqual(local)
 expect(r.path(-150,150,-149,150)).toEqual([[-149,150]])
})

it('walks around the courtyard net from entrance 43 to the pitch',()=>{
 const r=new Routes()
 r.pitch()
 const path=r.path(0,2,field.x,field.z)
 expect(path.at(-1)).toEqual([0,16])
 expect(path.some(([x,z])=>z===12&&Math.abs(x)>=4)).toBe(true)
 expect(path.some(([x,z])=>z===12&&Math.abs(x)<4)).toBe(false)
})
