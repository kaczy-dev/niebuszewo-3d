import {expect,it} from 'vitest'
import {signalGate,signals,rendezvous,type Pose} from './room'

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

it('freezes the rendezvous for 30 seconds in the same hall',()=>{
 const pin=rendezvous()
 const position:Pose=[3,.02,6,0,0,0,0,0,0,39*32,-1]
 pin.mark(2,position,100)
 position[0]=18;position[2]=30
 expect(pin.at(0,200)).toBeUndefined()
 expect(pin.at(39*32,30099)).toEqual({id:2,x:3,z:6,hall:39*32,until:30100})
 expect(pin.at(39*32,30100)).toBeUndefined()
})

it('only replaces a rendezvous with a valid signal and clears it on departure',()=>{
 const pin=rendezvous()
 const position:Pose=[9,.02,7,0,0,0,0,0,0,0,-1]
 pin.mark(0,position,0)
 pin.mark(3,[NaN,.02,8,0,0,0,0,0,0,0,-1],10)
 pin.clear(2)
 expect(pin.at(0,100)?.id).toBe(0)
 pin.mark(1,position,200)
 expect(pin.at(0,300)?.id).toBe(1)
 pin.clear(1)
 expect(pin.at(0,301)).toBeUndefined()
 pin.mark(3,position,400)
 pin.clear()
 expect(pin.at(0,405)).toBeUndefined()
})

it('guides teammates vertically and counts only nearby players on the same floor',()=>{
 const pin=rendezvous()
 const caller:Pose=[0,6,0,0,0,0,0,0,0,43*32,-1]
 const local:Pose=[3,3,0,0,0,0,0,0,0,43*32,-1]
 const other:Pose=[0,6,0,0,0,0,0,0,0,41*32,-1]
 const team=new Map<number,Pose>([[0,caller],[1,local],[2,other]])
 pin.mark(0,caller,100)
 expect(pin.progress(other,team,101)).toBe('')
 expect(pin.progress(local,team,101)).toBe(' · ⚑ ↑3 m · 1/3')
 local[1]=9
 expect(pin.progress(local,team,102)).toContain('↓3 m')
 local[1]=6
 expect(pin.progress(local,team,103)).toBe(' · ⚑ ✓ · 2/3')
 caller[0]=10
 expect(pin.progress(caller,team,104)).toBe(' · ⚑ 10 m · 1/3')
 expect(pin.progress(local,team,30100)).toBe('')
 pin.mark(1,local,30200)
 pin.clear(1)
 expect(pin.progress(local,team,30201)).toBe('')
})
