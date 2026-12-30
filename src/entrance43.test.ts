import {it,expect,vi} from 'vitest'
import {entrance43,collectFee} from './entrance43'
const p=(z:number,x=0,y=0)=>({x,y,z})
it('charges on entry only and rearms after a proper exit',()=>{
 const gate=entrance43()
 let from=p(1),charges=0
 for(const z of [.3,.1,-.01,-.19,-.25,-.1,-.21,.1,.4,.06,-.2]){
  if(gate.enter(from,p(z),false))charges++
  from=p(z)
 }
 expect(charges).toBe(2)
})
it('ignores a shared hall, an upper floor, a position reset and a path past the wall',()=>{
 const gate=entrance43()
 expect(gate.enter(p(.3),p(-.2),true)).toBe(false)
 expect(gate.enter(p(.3),p(-.2,0,2.88),false)).toBe(false)
 expect(gate.enter(p(.3),p(-.2,2),false)).toBe(false)
 gate.enter(p(.3),p(.1),false)
 gate.reset()
 expect(gate.enter(p(-.1),p(-.22),false)).toBe(false)
})
it('deducts exactly two złoty or waives the fee without debt',()=>{
 const save=vi.fn(),wallet={cash:3}
 collectFee(wallet,save);collectFee(wallet,save)
 expect(wallet.cash).toBe(1)
 expect(save).toHaveBeenCalledTimes(1)
})
