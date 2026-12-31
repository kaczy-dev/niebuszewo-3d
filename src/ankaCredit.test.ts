import {it,expect} from 'vitest'
import {readAnka,purchase,payTab} from './ankaCredit'

it('separates tab and cash purchases and preserves inventory on reload',()=>{
 const p={anka:readAnka(),cash:3,debt:false}
 expect(purchase(p,'beer',false)).toBe(true)
 expect(purchase(p,'packs',false)).toBe(false)
 expect(purchase(p,'packs',true)).toBe(true)
 expect(p.cash).toBe(0)
 expect(readAnka(JSON.parse(JSON.stringify(p)).anka)).toEqual({beer:1,packs:1,balance:5})
})
it('enforces the limit and restores credit on partial and full payments',()=>{
 const p={anka:readAnka(),cash:20,debt:false}
 for(let i=0;i<3;i++)expect(purchase(p,'packs',true)).toBe(true)
 expect(purchase(p,'beer',true)).toBe(false)
 expect(payTab(p,3)).toBe(true)
 expect(purchase(p,'beer',true)).toBe(true)
 expect(payTab(p,15)).toBe(true)
 expect(p).toEqual({cash:2,debt:false,anka:{balance:0,beer:1,packs:3}})
})
it('prevents overpayment and keeps the stolen bar separate',()=>{
 const p={anka:readAnka({balance:5}),cash:10,debt:true}
 expect(purchase(p,'beer',true)).toBe(false)
 for(const n of [0,-1,.3,NaN,6])expect(payTab(p,n)).toBe(false)
 expect(p.cash).toBe(10)
 expect(payTab(p,5)).toBe(true)
 expect(p.debt).toBe(true)
 expect(payTab({...p,cash:0,anka:readAnka({balance:2})},1)).toBe(false)
})
