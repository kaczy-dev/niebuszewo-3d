import {it,expect} from 'vitest'
import {Routes} from './routes'
it('navigates through a door instead of crossing the walls',()=>{
 const r=new Routes()
 r.obstacle(-3,1,1,4,2,.1);r.obstacle(3,1,1,4,2,.1)
 const path=r.path(-2,0,-2,4)
 expect(path.at(-1)).toEqual([-2,4])
 expect(path).toContainEqual([0,1])
 expect(r.path(-2,4,0,0).at(-1)).toEqual([0,0])
})
