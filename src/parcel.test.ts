import {it,expect} from 'vitest'
import {favours} from './favours'
import {readStories} from './stories'
import {accept,available,deliver,readParcel} from './parcel'

it('requires reconciliation and pays only the correct recipient once',()=>{
 const stories=readStories({results:{1:'exploit',2:'help'}})
 const p={cash:0,rep:0,stories,parcel:readParcel(stories)}
 expect(accept(p,1)).toBe(false)
 stories.results[1]='repair'
 expect(accept(p,1)).toBe(true)
 expect(accept(p,2)).toBe(false)
 p.parcel=readParcel(stories,JSON.parse(JSON.stringify(p.parcel)))
 expect(deliver(p,1)).toBe(false)
 expect(deliver(p,favours[1]!.to)).toBe(true)
 expect(deliver(p,favours[1]!.to)).toBe(false)
 expect(available(p,1)).toBe(false)
 expect(available(p,2)).toBe(true)
 expect([p.cash,p.rep]).toEqual([4,1])
})
it('recovers old saves and rejects duplicate or untrusted deliveries',()=>{
 const stories=readStories({results:{3:'help'}})
 expect(readParcel(stories)).toEqual({from:0,done:[]})
 expect(readParcel(stories,{from:3,done:[3,3,200]})).toEqual({from:0,done:[3]})
 expect(readParcel(stories,{from:1,done:[]}).from).toBe(0)
})
