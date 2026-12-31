import {it,expect} from 'vitest'
import {readStories,offer,decide,memory} from './stories'
import {encounters} from './encounters'

it('keeps pending stories on reload, pays once and never repeats',()=>{
 const p={cash:0,rep:0,stories:readStories()}
 const seen=new Set()
 for(const _ of encounters){
  expect(offer(p.stories)).toBe(true)
  const id=p.stories.active
  seen.add(id)
  p.stories=readStories(JSON.parse(JSON.stringify(p.stories)))
  expect(offer(p.stories)).toBe(false)
  expect(decide(p,id,'help')).toBe(true)
  expect(decide(p,id,'help')).toBe(false)
  expect(memory(p,id)).toEqual(encounters.find(e=>e.npc===id)!.thanks)
 }
 expect(seen.size).toBe(8)
 expect(p.cash).toBe(22)
 expect(offer(p.stories)).toBe(false)
})
it('protects wary residents and lets the player make amends once',()=>{
 const p={cash:0,rep:0,stories:readStories()}
 offer(p.stories,()=>0)
 expect(decide(p,2,'exploit')).toBe(true)
 expect(memory(p,3)).toContain('portfela')
 offer(p.stories,()=>0)
 expect(decide(p,3,'exploit')).toBe(false)
 expect(decide(p,2,'repair')).toBe(true)
 expect(decide(p,2,'repair')).toBe(false)
 expect(p.stories.active).toBe(3)
 expect(p.cash).toBe(0)
 expect(p.rep).toBe(-1)
 expect(memory(p,2)).toContain('wróciły')
})
