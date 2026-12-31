import {it,expect} from 'vitest'
import type {Pose} from './room'
import {socialFeed,socialLedger,type SocialEvent} from './syncSocial'

function storage(){
 const data=new Map<string,string>()
 return {
  getItem:(key:string)=>data.get(key)??null,
  setItem:(key:string,value:string)=>data.set(key,value)
 }
}
const janek:Pose=[-1.42,25.92,-.88,0,0,0,0,0,0,0,-1]
const shop:Pose=[22,0,2.4,0,0,0,0,0,0,0,-1]
it('checks location, shared interior, vehicle status and kind before accepting',()=>{
 const l=socialLedger(storage())
 const wrongFloor:Pose=[...janek],otherHall:Pose=[...janek],inCar:Pose=[...janek]
 wrongFloor[1]=23.04;otherHall[9]=42*32;inCar[10]=1
 for(const p of [shop,wrongFloor,otherHall,inCar]){
  expect(l.accept('alice',1,p,'antenna','e1')).toBeUndefined()
 }
 expect(l.accept('alice',1,shop,'constructor','e1')).toBeUndefined()
 expect(l.sequence).toBe(0)
 expect(l.accept('alice',1,janek,'antenna','e1')).toBeDefined()
 expect(l.accept('alice',1,janek,'antenna','e1')).toBeUndefined()
 expect(l.sequence).toBe(1)
})
it('restores personal attribution across slot changes without broadcasting actor IDs',()=>{
 const db=storage(),ledger=socialLedger(db)
 const notice=ledger.accept('alice',1,shop,'shop-theft','e1')!
 expect(notice('alice').local).toBe(true)
 expect(notice('bob').local).toBe(false)
 expect(notice('bob')).not.toHaveProperty('actor')
 const rejoined=socialLedger(db)
 expect(rejoined.accept('alice',4,shop,'shop-theft','e1')).toBeUndefined()
 rejoined.accept('bob',1,shop,'shop-theft','e2')
 rejoined.accept('alice',4,shop,'shop-repaid','e3')
 expect(rejoined.snapshot('alice').map(e=>e.local)).toEqual([true,false,true])
})
it('reconciles an ordered snapshot after a missing event and ignores duplicates',()=>{
 const ledger=socialLedger(storage()),events:SocialEvent[]=[]
 const feed=socialFeed(e=>events.push(e))
 for(let i=1;i<=3;i++)ledger.accept('alice',1,shop,i===2?'shop-repaid':'shop-theft','e'+i)
 const rows=ledger.snapshot('bob')
 expect(feed.receive(rows[0])).toBe(true)
 expect(feed.receive(rows[2])).toBe(false)
 expect(feed.restore([rows[0],rows[2]])).toBe(false)
 expect(feed.restore(rows)).toBe(true)
 expect(feed.receive(rows[2])).toBe(true)
 expect(feed.restore(rows)).toBe(true)
 expect(events.map(e=>[e.seq,e.replay])).toEqual([[1,false],[2,true],[3,true]])
 expect(feed.sequence).toBe(3)
})
it('keeps bounded notice snapshots without resetting sequence numbers',()=>{
 const db=storage(),l=socialLedger(db)
 for(let i=0;i<70;i++)l.accept('alice',1,shop,i%2?'shop-repaid':'shop-theft','e'+i)
 const rows=socialLedger(db).snapshot('bob')
 expect(rows.length).toBe(64)
 const feed=socialFeed(()=>{})
 expect(feed.restore(rows)).toBe(true)
 expect(feed.sequence).toBe(70)
 feed.reset()
 expect(feed.sequence).toBe(0)
})
