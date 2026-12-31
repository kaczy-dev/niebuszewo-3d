import {it,expect} from 'vitest'
import {encounters} from './encounters'

it('assigns one distinct local story to each neighbour from Darek to Romek',()=>{
 expect(encounters.map(event=>event.npc)).toEqual([2,3,4,5,6])
 expect(new Set(encounters.map(event=>event.title)).size).toBe(5)
})
it('keeps choices and reputation-specific lines distinct and suitable for mobile',()=>{
 for(const event of encounters){
  const copy=[event.story,event.trusted,event.wary,event.help,event.exploit,event.thanks,event.regret]
  expect(new Set(copy).size).toBe(copy.length)
  expect(copy.every(line=>line.trim()&&!/[<>]/.test(line))).toBe(true)
  expect(Math.max(event.help.length,event.exploit.length)).toBeLessThanOrEqual(28)
 }
})
