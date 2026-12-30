import {it,expect} from 'vitest'
import {elevation} from './panels'

it('varies the windows without moving joints or changing the wall footprint',()=>{
 const wall=elevation(80,21,-1,12)
 wall.computeBoundingBox()
 expect(wall.boundingBox!.max.x).toBe(32)
 expect(wall.boundingBox!.max.y).toBeCloseTo(17.1)
 const uv=wall.attributes.uv.array
 expect(uv).toEqual(elevation(80,21,-1,12).attributes.uv.array)
 expect(uv).not.toEqual(elevation(80,21,1,12).attributes.uv.array)
 expect(uv.slice(0,160)).not.toEqual(uv.slice(640,800))
 expect(wall.index!.count).toBe(12*20*6)
})
