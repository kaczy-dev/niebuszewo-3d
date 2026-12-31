import {expect,it} from 'vitest'
import {away,HOUR,inCellar} from './continuity'
import {readValue,validArchive,writeValue,migrateLegacy} from './saveModel'
it('protects the active scene but advances the neighbourhood after a night away',()=>{
 expect(away(0,12*HOUR,0,false,false)).toMatchObject({seconds:43200,period:2})
 expect(away(0,12*HOUR,0,false,true)).toMatchObject({period:0,rain:false})
 expect(away(1000,0,1,true,false)).toEqual({seconds:0,period:1,rain:true})
 expect(away(NaN,1000,0,false,false).seconds).toBe(0)
})
it('includes the stairs without treating falls through the pavement as cellar visits',()=>{
 expect(inCellar(0,-6.2,-16.55)).toBe(true)
 expect(inCellar(0,-8,3)).toBe(false)
})
it('supports old local characters with no activity and preserves their purchases and skills',()=>{
 const old=migrateLegacy({getItem:k=>k==='osiedle96'?JSON.stringify({cash:16,goods43:1,xp:[1,0,0]}):null})
 const world=old.characters[0].homeId
 expect(readValue(old,world,'resume96')).toBeNull()
 writeValue(old,world,'resume96','{"v":2}')
 expect(validArchive(old)).toBe(true)
 expect(JSON.parse(readValue(old,world,'osiedle96')!)).toMatchObject({cash:16,goods43:1,xp:[1,0,0]})
})
