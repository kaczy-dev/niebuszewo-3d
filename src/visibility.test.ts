import {expect,it} from 'vitest'
import {Box3,Matrix4,Sphere,Vector3} from 'three'
import {spatialBatches,withinDetail} from './visibility'
it('drops distant rows inside an oversized sphere but keeps the tips when zoomed',()=>{
 const box=new Box3(new Vector3(-42,0,-1),new Vector3(42,8,1))
 const sphere=box.getBoundingSphere(new Sphere())
 const eye=new Vector3(0,4,50)
 expect(sphere.distanceToPoint(eye)).toBeLessThan(46)
 expect(withinDetail(eye,sphere,box,46)).toBe(false)
 expect(withinDetail(eye,sphere,box,52)).toBe(true)
 expect(withinDetail(eye.set(42,8,47),sphere,box,46)).toBe(true)
})
it('preserves every instance and separates distant groups for independent culling',()=>{
 const transforms=Array.from({length:64},(_,i)=>new Matrix4().makeTranslation(i%2?-72:72,0,i%5))
 const batches=spatialBatches(transforms,600)
 expect(batches).toHaveLength(2)
 expect(batches.flat().sort((a,b)=>a-b)).toEqual(transforms.map((_,i)=>i))
 for(const batch of batches)expect(new Set(batch.map(i=>i%2)).size).toBe(1)
})
it('avoids extra draw calls for simple, empty or tightly clustered batches',()=>{
 expect(spatialBatches([],800)).toEqual([])
 expect(spatialBatches([new Matrix4(),new Matrix4().makeTranslation(100,0,0)],12)).toEqual([[0,1]])
 expect(spatialBatches(Array.from({length:101},()=>new Matrix4()),700)).toHaveLength(1)
})

it('keeps a smaller block together when a street lies off the median',()=>{
 const transforms=Array.from({length:10},(_,i)=>new Matrix4().makeTranslation(i<3?-29+i:i,0,0))
 expect(spatialBatches(transforms,400).map(ids=>ids.length)).toEqual([3,7])
})
