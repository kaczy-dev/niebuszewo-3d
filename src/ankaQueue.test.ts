import {it,expect} from 'vitest'
import {pass,borrow,repay,collect} from './ankaQueue'
const wallet=()=>({cash:0,rep:0,queue:0,loan:0,due:0,collection:0})
it('progresses around baskets and cannot retreat past the queue',()=>{
 expect(pass(0,false)).toBe(0)
 expect(pass(2,false)).toBe(1)
 expect(pass(2,true)).toBe(3)
})
it('allows just one loan and partial repayment without losing the deadline',()=>{
 const w=wallet()
 expect(borrow(w,10)).toBe(true)
 expect(borrow(w,100)).toBe(false)
 expect(repay(w)).toBe(10)
 expect(w.loan).toBe(2)
 expect(w.due).toBe(900010)
 w.cash=4
 expect(repay(w)).toBe(2)
 expect(w.due).toBe(0)
 expect(w.cash).toBe(2)
})
it('requires the envelope and pays once',()=>{
 const w=wallet()
 expect(collect(w)).toBe(false)
 w.collection=2
 expect(collect(w)).toBe(true)
 expect(collect(w)).toBe(false)
 expect(w.cash).toBe(4)
})
