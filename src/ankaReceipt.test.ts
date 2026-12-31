import {it,expect} from 'vitest'
import {receiptMystery} from './ankaReceipt'
function counter(receiptClues=0){
 const wallet={receiptClues,cash:10,rep:1}
 let choices:[string,()=>void][]=[]
 let saves=0
 receiptMystery(wallet,(_title,_text,options)=>{choices=options},()=>saves++,()=>{})
 const action=(label:string)=>choices.find(([name])=>name===label)?.[1]
 return {wallet,action,saves:()=>saves}
}
it('restores testimony in any order and delays settlement until all three witnesses have spoken',()=>{
 const a=counter()
 a.action('Zapytaj · Zenek')!()
 expect(a.saves()).toBe(1)
 const b=counter(a.wallet.receiptClues)
 expect(b.action('Zapytaj · Zenek')).toBeUndefined()
 b.action('Zapytaj · Halina')!()
 expect(b.action('5 zł')).toBeUndefined()
 b.action('Zapytaj · Mietek')!()
 expect(b.action('5 zł')).toBeDefined()
})
it('allows corrections, prevents stale double payouts and preserves resolution',()=>{
 const a=counter(7)
 a.action('9 zł')!()
 expect(a.saves()).toBe(0)
 const solve=a.action('5 zł')!
 solve();solve()
 expect(a.wallet).toEqual({cash:12,rep:2,receiptClues:8})
 expect(a.saves()).toBe(1)
 expect(counter(a.wallet.receiptClues).action('5 zł')).toBeUndefined()
})
