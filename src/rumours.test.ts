import {it,expect} from 'vitest'
import type {Stories} from './stories'
import {rumour} from './rumours'

it('uses the latest resolved encounter, not the pending one, even after a reload',()=>{
 const state:Stories={last:4,active:3,results:{2:'help',4:'exploit'}}
 const saved=JSON.stringify(state)
 const exchange=rumour(JSON.parse(saved),-3)
 expect(exchange[0]).toContain('ziemniaki')
 expect(exchange.join(' ')).not.toContain('kredę')
 expect(rumour(state,-3)).toEqual(exchange)
 expect(JSON.stringify(state)).toBe(saved)
 state.results[4]='repair'
 expect(rumour(state,-1)[0]).toContain('Mirkowi')
})

it('distinguishes all eight stories, each choice and each reputation band',()=>{
 const headlines=new Set<string>()
 for(let id=1;id<=8;id++){
  for(const choice of ['help','exploit','repair'] as const){
   const state:Stories={active:-1,last:id,results:{[id]:choice}}
   const replies=[-3,0,3].map(rep=>rumour(state,rep)[1])
   expect(new Set(replies).size).toBe(3)
   headlines.add(rumour(state,0)[0])
  }
 }
 expect(headlines.size).toBe(24)
})

it('does not make up a deed for newcomers or stale story IDs',()=>{
 const fresh=rumour({last:-1,active:5,results:{}},0)
 expect(rumour({last:92,active:-1,results:{92:'exploit'}},0)).toEqual(fresh)
 expect(rumour({last:1,active:-1,results:{}},0)).toEqual(fresh)
})
