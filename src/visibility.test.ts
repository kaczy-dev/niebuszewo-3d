import {expect,it} from 'vitest'
import {Matrix4} from 'three'
import {spatialBatches} from './visibility'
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
