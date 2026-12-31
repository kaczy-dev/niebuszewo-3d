import {it,expect} from 'vitest'
import {recall,resolveDeed} from './social'

const wallet=()=>({cash:2,rep:0,relations:{}})

it('prioritises personal memory over gossip after reload, without rewarding repeated help',()=>{
 const player=wallet()
 resolveDeed(player,'Leon','help')
 const saved=JSON.parse(JSON.stringify(player))
 expect(recall(saved.relations,'Leon',-4)).toContain('siatki')
 expect(recall(saved.relations,'Matan',-4)).toContain('kieszeni')
 expect(recall(saved.relations,'Matan',4)).toContain('liczyć')
 expect(recall(saved.relations,'Matan',0)).toBe('')
 resolveDeed(saved,'Leon','hit')
 resolveDeed(saved,'Leon','help')
 expect(recall(saved.relations,'Leon',4)).toContain('cios')
})

it('remembers the cause of an outstanding debt, even after a refused payment',()=>{
 const player=wallet()
 resolveDeed(player,'Leon','lie')
 player.cash=0
 resolveDeed(player,'Leon','help')
 resolveDeed(player,'Leon','steal')
 expect(recall(player.relations,'Leon',0)).toContain('parking')
 resolveDeed(player,'Leon','hit')
 expect(recall(player.relations,'Leon',0)).toContain('2 zł')
 player.cash=2
 resolveDeed(player,'Leon','help')
 expect(recall(player.relations,'Leon',player.rep)).toContain('spłacony')
})

it('understands legacy memories without last actions',()=>{
 expect(recall({A:{helped:true}},'A',0)).toContain('siatki')
 expect(recall({A:{cheated:true,owed:4}},'A',0)).toContain('4 zł')
 expect(recall({A:{cheated:true,owed:0}},'A',0)).toContain('wróciły')
})

it('limits help to one payment per neighbour, including after reload',()=>{
 const player=wallet()
 resolveDeed(player,'Matan','help')
 const saved=JSON.parse(JSON.stringify(player))
 resolveDeed(saved,'Matan','help')
 expect(saved).toMatchObject({cash:3,rep:2})
 resolveDeed(saved,'Leon','help')
 expect(saved).toMatchObject({cash:4,rep:4})
})

it('remembers theft, blocks repeat profits and lets players return the money',()=>{
 const player=wallet()
 resolveDeed(player,'Bruno','steal')
 expect(player).toMatchObject({cash:6,rep:-3})
 resolveDeed(player,'Bruno','lie')
 expect(player).toMatchObject({cash:6,rep:-4})
 resolveDeed(player,'Bruno','help')
 expect(player).toMatchObject({cash:2,rep:-3,relations:{Bruno:{owed:0}}})
})

it('caps penalties at available cash and spreads distrust',()=>{
 const player=wallet()
 resolveDeed(player,'Leon','lie')
 expect(player).toMatchObject({cash:4,rep:-2})
 resolveDeed(player,'Matan','hit')
 expect(player).toMatchObject({cash:0,rep:-6})
 resolveDeed(player,'Leon','help')
 expect(player.relations).toMatchObject({Leon:{owed:2}})
 resolveDeed(player,'Mazanowa','steal')
 expect(player).toMatchObject({cash:0,rep:-7})
})
