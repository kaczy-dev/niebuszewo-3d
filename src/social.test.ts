import {it,expect} from 'vitest'
import {resolveDeed} from './social'

const wallet=()=>({cash:2,rep:0,relations:{}})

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
