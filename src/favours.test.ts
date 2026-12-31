import {it,expect} from 'vitest'
import {encounters} from './encounters'
import {favours} from './favours'

it('gives each resident one outgoing parcel and one incoming parcel from someone else',()=>{
 const ids=encounters.map(e=>e.npc).sort()
 expect(Object.keys(favours).map(Number).sort()).toEqual(ids)
 expect(Object.values(favours).map(f=>f.to).sort()).toEqual(ids)
 for(const id of ids)expect(favours[id]!.to).not.toBe(id)
})

it('offers a different invitation after making amends and keeps labels short',()=>{
 for(const {help,repair,delivery,thanks,title} of Object.values(favours)){
  expect(help).not.toBe(repair)
  for(const s of [help,repair,delivery,thanks,title])expect(s.trim()).toMatch(/^[^<>]+$/)
  expect(delivery.length).toBeLessThan(30)
  expect(title.length).toBeLessThan(30)
 }
})
