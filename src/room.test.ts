import {expect,it} from 'vitest'
import {signalGate,signals} from './room'

it('accepts known signals only from room slots, without consuming valid cooldowns',()=>{
 const gate=signalGate()
 for(const id of [-1,.5,5,NaN])expect(gate.accept(id,0,50)).toBe(false)
 for(const index of [-1,.5,signals.length,NaN])expect(gate.accept(0,index,50)).toBe(false)
 expect(gate.accept(0,0,50)).toBe(true)
})
it('rate limits by sender across signals and resets when the room closes',()=>{
 const gate=signalGate()
 expect(gate.accept(4,1,100)).toBe(true)
 expect(gate.accept(4,2,3099)).toBe(false)
 expect(gate.accept(0,2,3099)).toBe(true)
 expect(gate.accept(4,0,3100)).toBe(true)
 gate.clear()
 expect(gate.accept(4,1,3101)).toBe(true)
})
