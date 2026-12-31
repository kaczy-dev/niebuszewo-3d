import {expect,it} from 'vitest'
import {signalGate,signals,signalTarget,rendezvous,type Pose} from './room'

it('restores a running meeting on a different clock without restarting its timer',()=>{
 const host=rendezvous(),guest=rendezvous()
 host.mark(2,signalTarget(4)!,300,4)
 guest.restore(host.invitation(60300),40)
 expect(guest.timeLeft(40)).toBe(30)
 expect(guest.missing(new Map([[0,signalTarget(4)!]]),41)).toEqual([])
 expect(guest.at(0,30040)).toBeUndefined()
 expect(host.invitation(90300)).toBeUndefined()
})

it('lists missing players by visible slot number across floors and halls',()=>{
 const pin=rendezvous(),place=signalTarget(5)!
 pin.mark(0,place,0)
 const upstairs:Pose=[...place],other:Pose=[...place]
 upstairs[1]+=2.88;other[9]=43
 const group=new Map([[4,other],[1,upstairs],[0,place]])
 expect(pin.missing(group,50)).toEqual([2,5])
 group.delete(4)
 expect(pin.missing(group,100)).toEqual([2])
 expect(pin.missing(group,30000)).toEqual([])
})

it('allows only the host to cancel a live gathering, including another player’s landmark',()=>{
 const pin=rendezvous()
 expect(pin.cancel(0,1)).toBe(false)
 pin.mark(3,signalTarget(5)!,100,5)
 expect(pin.timeLeft(101)).toBe(90)
 expect(pin.cancel(3,102)).toBe(false)
 expect(pin.at(0,102)?.id).toBe(3)
 expect(pin.cancel(0,103)).toBe(true)
 expect(pin.at(0,104)).toBeUndefined()
 expect(pin.timeLeft(104)).toBe(0)
 pin.mark(2,signalTarget(4)!,200)
 expect(pin.timeLeft(30199)).toBe(1)
 expect(pin.cancel(0,30200)).toBe(false)
})

it('keeps wire IDs and navigates to landmarks independently of sender location',()=>{
 const remote:Pose=[215,6,-75,0,0,0,0,0,0,41*32,-1]
 expect(signals.slice(0,3)).toEqual(['Chodź tu','Pomocy','Podaj'])
 expect(signalTarget(0,remote)).toBe(remote)
 for(const index of [1,2,signals.length,-1])expect(signalTarget(index,remote)).toBeUndefined()
 expect(signalTarget(6)!.slice(0,3)).toEqual([0,20.16,-1.7])
 expect(signalTarget(7)!.slice(0,3)).toEqual([22,0,15.5])
 expect(signalTarget(8)!.slice(0,3)).toEqual([-27,0,14])
 const pin=rendezvous()
 for(const index of [3,4,5,6,7,8]){
  const target=signalTarget(index,remote)!
  expect(target).toEqual(signalTarget(index))
  pin.mark(2,target,100,index)
  expect(pin.at(0,90099)).toMatchObject({x:target[0],z:target[2]})
  expect(pin.at(0,90100)).toBeUndefined()
 }
 expect(signalTarget(4)![1]).toBeGreaterThan(34)
 expect(signalTarget(3)![1]).toBe(0)
 expect(signalTarget(5)![2]).toBe(16)
})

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

it('confirms a gathering once after the whole active team stays together',()=>{
 const pin=rendezvous()
 const host:Pose=[0,6,0,0,0,0,0,0,0,43*32,-1]
 const guest:Pose=[3,6,0,0,0,0,0,0,0,43*32,-1]
 const players=new Map<number,Pose>([[0,host]])
 const ready=new Set<number>()
 const done=(now:number)=>pin.gathered(players,ready,true,now)
 pin.mark(0,host,0)
 expect(done(0)).toBe(false)
 expect(done(1000)).toBe(false)
 players.set(1,guest)
 expect(done(2000)).toBe(false)
 ready.add(1)
 expect(done(3000)).toBe(false)
 guest[1]=9
 expect(done(3700)).toBe(false)
 guest[1]=6
 expect(done(4000)).toBe(false)
 expect(done(4599)).toBe(false)
 expect(done(4600)).toBe(true)
 expect(done(5600)).toBe(false)
 pin.mark(1,guest,6000)
 expect(done(6000)).toBe(false)
 expect(done(6600)).toBe(true)
 pin.mark(1,guest,7000)
 expect(done(7000)).toBe(false)
 pin.cancel(0,7100)
 expect(done(8000)).toBe(false)
})

it('lets a replacement use signals immediately without resetting other cooldowns',()=>{
 const gate=signalGate()
 expect(gate.accept(1,1,100)).toBe(true)
 expect(gate.accept(2,1,100)).toBe(true)
 gate.clear(1)
 expect(gate.accept(1,2,200)).toBe(true)
 expect(gate.accept(2,2,200)).toBe(false)
})

it('requires a full stop after a late arrival or a same-slot replacement',()=>{
 const pin=rendezvous(),point=signalTarget(5)!
 const party=new Map<number,Pose>([[0,point],[1,point]])
 const ready=new Set([1,2])
 const done=(now:number)=>pin.gathered(party,ready,true,now)
 pin.mark(0,point,0,5)
 expect(done(0)).toBe(false)
 party.set(2,point)
 expect(done(600)).toBe(false)
 pin.clear(1)
 expect(done(1200)).toBe(false)
 expect(done(1799)).toBe(false)
 expect(done(1800)).toBe(true)
 expect(pin.timeLeft(1800)).toBe(89)
})
