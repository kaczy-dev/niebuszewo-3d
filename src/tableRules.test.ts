import {it,expect} from 'vitest'
import {Match,shoot} from './tableRules'
import {TableHost,type Reply} from './tableHost'

it('rejects illegal moves, preserves turns and ends on mate',()=>{
 const g=new Match('Szachy')
 expect(g.play(0,{uci:'e2e5'})).toBe(false)
 for(const [i,uci] of ['f2f3','e7e5','g2g4','d8h4'].entries())expect(g.play(i%2,{uci})).toBe(true)
 expect(g.result).toContain('Mat')
 expect(g.play(0,{uci:'e2e4'})).toBe(false)
})
it('sends only private hands, rejects stale moves and frees a dropped seat',()=>{
 const messages=new Map<number,Reply>()
 const h=new TableHost((id,r)=>messages.set(id,r))
 for(const id of [3,0,4])h.receive(id,{join:'Karty'})
 const game=h.tables.get('Karty')!.game
 expect(messages.get(4)).toMatch(/zajęty/)
 expect(messages.get(3)).toMatchObject({hand:game.hands[0],other:5})
 expect(messages.get(0)).not.toHaveProperty('hands')
 h.receive(0,{version:0,move:game.bot()})
 expect(game.version).toBe(0)
 h.receive(3,{version:0,move:game.bot()})
 h.receive(0,{version:0,move:game.bot()})
 expect(game.version).toBe(1)
 h.leave(3)
 expect(h.tables.size).toBe(0)
})
it('pockets the object ball and gives the cue ball back on scratches',()=>{
 const r=shoot([{x:200,y:90,n:0},{x:200,y:40,n:1}],-Math.PI/2,.6)
 expect(r.count).toBe(1)
 const scratch=shoot([{x:200,y:90,n:0}],-Math.PI/2,.6)
 expect(scratch.scratch).toBe(true)
 expect(scratch.end[0].x).toBe(90)
})
it('lets a wild eight finish the round',()=>{
 const g=new Match('Karty')
 g.hands[0]=[6];g.pile=[32]
 expect(g.play(0,{card:6})).toBe(true)
 expect(g.result).toContain('1')
})
it('requires two votes, swaps seats and rejects delayed moves after a rematch',()=>{
 const h=new TableHost(()=>{})
 for(const id of [0,2])h.receive(id,{join:'Szachy'})
 const t=h.tables.get('Szachy')!
 h.receive(2,{rematch:true,version:0})
 expect(t.game.rematch).toEqual([])
 h.receive(0,{resign:true,version:0})
 for(const id of [2,2,4])h.receive(id,{rematch:true,version:1})
 expect(t.game.rematch).toEqual([1])
 h.receive(0,{rematch:true,version:1})
 expect(t.seats).toEqual([2,0])
 expect(t.game.result).toBe('')
 expect(t.game.rematch).toEqual([])
 h.receive(2,{move:{uci:'e2e4'},version:0})
 expect(t.game.turn).toBe(0)
 h.receive(2,{move:{uci:'e2e4'},version:2})
 expect(t.game.turn).toBe(1)
})
