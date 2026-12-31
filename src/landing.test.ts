import {expect,it,vi} from 'vitest'
import {Group,Scene,Vector3} from 'three'
import {landing} from './landing'

vi.mock('./people',()=>({person:()=>new Group()}))

it('joins a dance on the seventh landing and stops on departure',()=>{
 const scene=new Scene(),feet=new Vector3(0,20.16,-1.7),say=vi.fn()
 const hall=landing(scene,feet,say)
 for(let i=0;i<24;i++)hall.update(.1,true,false,false,false,0,true)
 expect(scene.getObjectByName('Witek')!.userData.dance).toBe(true)
 expect(say).not.toHaveBeenCalled()
 hall.update(.1,true,true,false,false,0,true)
 hall.update(.1,true,true,false,false,0,true)
 expect(say).toHaveBeenCalledTimes(1)
 expect(say).toHaveBeenCalledWith('Pani Halina',expect.stringContaining('kawałek'))
 hall.update(.1,true,true)
 expect(scene.getObjectByName('Witek')!.userData.dance).toBe(false)
})

it('reacts once per loud landing and remembers the second jump',()=>{
 const say=vi.fn()
 const hall=landing(new Scene(),new Vector3(0,7*2.88,-1),say)
 const land=(weight:number,dt=.1)=>hall.update(dt,true,true,false,false,weight)
 land(.7);land(.8)
 expect(say).toHaveBeenCalledTimes(1)
 expect(say.mock.calls[0][1]).toContain('Pierzyna')
 land(0,5);land(.7)
 expect(say.mock.calls.at(-1)![1]).toContain('notę')
})

it('retries the VHS rhythm after a rushed knock and awards the prize once',()=>{
 const say=vi.fn(),reward=vi.fn()
 const hall=landing(new Scene(),new Vector3(-2.82,3*2.88,-1.85),say,reward)
 function knock(dt:number){
  hall.update(dt,true,true)
  expect(hall.action).toBe('Zapukaj · 13')
  hall.talk()
 }
 for(const dt of [.1,.45,.45,.45])knock(dt)
 expect(reward).not.toHaveBeenCalled()
 for(const dt of [.5,.4,1.3,1])knock(dt)
 expect(reward).toHaveBeenCalledTimes(1)
})

it('answers one wave in a group, remembers the player and respects occupied subtitles',()=>{
 const scene=new Scene(),feet=new Vector3(0,7*2.88,-1),say=vi.fn()
 const halls=landing(scene,feet,say)
 for(let i=0;i<8;i++)halls.update(.05,true,false)
 halls.update(.05,true,true,true)
 expect(say).toHaveBeenLastCalledWith('Witek',expect.stringContaining('ciszą'))
 halls.update(.2,true,true,true)
 expect(scene.getObjectByName('Witek')!.userData.wave).toBe(true)
 expect(scene.getObjectByName('Darek')!.userData.wave).toBe(false)
 halls.update(.6,true,true,true)
 expect(scene.getObjectByName('Darek')!.userData.wave).toBe(true)
 expect(scene.getObjectByName('Zbyszek')!.userData.wave).toBe(false)
 halls.update(5,true,true,true)
 expect(say).toHaveBeenCalledTimes(1)
 halls.update(.1,false,true)
 halls.update(.1,true,true,true)
 expect(say).toHaveBeenLastCalledWith('Witek',expect.stringContaining('Znowu'))
 halls.update(5,true,false)
 halls.update(.1,true,false,true)
 halls.update(.2,true,false,true)
 expect(scene.getObjectByName('Witek')!.userData.wave).toBe(true)
 expect(say).toHaveBeenCalledTimes(2)
})

it('looks down at a crouching player without replacing the normal conversation',()=>{
 const scene=new Scene(),feet=new Vector3(-1.43,2.88,-1),say=vi.fn()
 const halls=landing(scene,feet,say)
 halls.update(.1,true,true,false,true)
 expect(say).toHaveBeenLastCalledWith('Pan Heniek',expect.stringContaining('Fiszu'))
 expect(scene.getObjectByName('Pan Heniek')!.userData.lookPitch).toBe(.4)
 halls.talk()
 expect(say).toHaveBeenLastCalledWith('Pan Heniek',expect.stringContaining('domofon'))
})

it('requires a knock at 9, a conversation with Tomek and a second knock to finish the call',()=>{
 const feet=new Vector3(),say=vi.fn(),reward=vi.fn()
 const halls=landing(new Scene(),feet,say,reward)
 const visit=(floor:number,x:number,z=-1)=>{
  feet.set(x,floor*2.88,z)
  halls.update(.5,true,true)
 }
 const knock=()=>{
  visit(2,-2.82,-1.85)
  expect(halls.action).toBe('Zapukaj · 9')
  halls.talk()
 }
 visit(8,1.31);halls.talk()
 knock()
 expect(say).toHaveBeenLastCalledWith('Mieszkanie 9',expect.stringContaining('Tomka'))
 visit(8,1.31)
 knock()
 expect(reward).not.toHaveBeenCalled()
 visit(8,1.31);halls.talk()
 expect(say).toHaveBeenLastCalledWith('Tomek',expect.stringContaining('na drugim'))
 knock()
 expect(say).toHaveBeenLastCalledWith('Mieszkanie 9',expect.stringContaining('piątaka'))
 halls.update(9,true,false);halls.talk()
 expect(reward).toHaveBeenCalledTimes(1)
})

it('spreads new rigs across frames and reuses them when changing floors',()=>{
 const scene=new Scene(),feet=new Vector3(0,7*2.88,-1)
 const halls=landing(scene,feet,vi.fn())
 halls.update(.016,true,false)
 expect(scene.children).toHaveLength(1)
 expect(halls.action).toBe('Witek')
 for(let n=0;n<10;n++)halls.update(.016,true,false)
 expect(scene.children).toHaveLength(7)
 feet.set(-1.43,9*2.88,-.86)
 halls.update(.016,true,false)
 expect(halls.action).toBe('Pan Janek')
 expect(scene.children.filter(o=>o.visible)).toHaveLength(4)
 halls.update(.016,false,true)
 expect(halls.action).toBe('')
 expect(scene.children.some(o=>o.visible)).toBe(false)
})

it('only pays for an explicit round trip between Irena and Roman',()=>{
 const feet=new Vector3(),say=vi.fn(),reward=vi.fn()
 const halls=landing(new Scene(),feet,say,reward)
 const visit=(floor:number,x:number)=>{
  feet.set(x,floor*2.88,-1)
  halls.update(.016,true,true)
 }
 visit(1,2.53);visit(6,-1.43);halls.talk()
 expect(say).not.toHaveBeenCalledWith('Pan Roman',expect.stringContaining('Zanieś'))
 visit(1,2.53);halls.talk();halls.talk()
 expect(reward).not.toHaveBeenCalled()
 visit(6,-1.43);halls.talk()
 expect(say).toHaveBeenLastCalledWith('Pan Roman',expect.stringContaining('Zanieś'))
 visit(1,2.53)
 expect(reward).not.toHaveBeenCalled()
 halls.talk();halls.talk()
 expect(reward).toHaveBeenCalledTimes(1)
})

it('lets neighbours talk to each other, give way and stop when the player leaves',()=>{
 const scene=new Scene(),feet=new Vector3(0,2*2.88,-3.3),say=vi.fn()
 const halls=landing(scene,feet,say)
 for(let n=0;n<110;n++)halls.update(.1,true,true)
 expect(say.mock.calls.map(args=>args[0])).toEqual(['Pan Marian','Ewa'])
 const marian=scene.getObjectByName('Pan Marian')!
 feet.copy(marian.position)
 feet.x+=.1
 const x=marian.position.x
 halls.update(.1,true,true)
 expect(marian.position.x).toBeLessThan(x)
 expect(halls.action).toBe('Pan Marian')
 feet.z=6
 halls.update(.1,true,true)
 expect(halls.talk()).toBe(false)
 expect(marian.visible).toBe(false)
})

it('requires a borrowed pencil, time to rewind and a manual return before paying once',()=>{
 const feet=new Vector3(),say=vi.fn(),reward=vi.fn()
 const halls=landing(new Scene(),feet,say,reward)
 const visit=(floor:number,x:number)=>{
   feet.set(x,floor*2.88,-1)
   halls.update(.016,true,true)
 }
 visit(7,1.31);visit(5,2.53);halls.talk()
 expect(say).not.toHaveBeenCalledWith('Ola',expect.stringContaining('HB'))
 visit(7,1.31);halls.talk()
 visit(5,1.31);halls.talk()
 expect(say).toHaveBeenLastCalledWith('Marek',expect.stringContaining('Ola'))
 visit(5,2.53);halls.talk()
 expect(say).toHaveBeenLastCalledWith('Ola',expect.stringContaining('HB'))
 visit(7,1.31);halls.talk()
 visit(5,2.53);halls.talk()
 expect(say).toHaveBeenLastCalledWith('Ola',expect.stringContaining('Poczekaj'))
 halls.update(3.1,false,false)
 visit(5,2.53)
 expect(reward).not.toHaveBeenCalled()
 halls.talk();halls.talk()
 expect(reward).toHaveBeenCalledTimes(1)
 visit(7,-2.58);halls.talk()
 expect(say).toHaveBeenLastCalledWith('Pani Halina',expect.stringContaining('magnetofon'))
})

it('matches apartment plates and keeps the lift, flat 37 and inactive hall free',()=>{
 const feet=new Vector3(),say=vi.fn()
 const halls=landing(new Scene(),feet,say)
 const visit=(x:number,level:number,z:number,active=true)=>{
  feet.set(x,level*2.88,z)
  halls.update(.016,active,true)
  return halls.action
 }
 expect(visit(-2.82,7,-1.85)).toBe('Zapukaj · 29')
 expect(say).not.toHaveBeenCalled()
 expect(halls.talk()).toBe(true)
 expect(say).toHaveBeenLastCalledWith('Mieszkanie 29',expect.stringContaining('Darka'))
 halls.talk()
 expect(say).toHaveBeenCalledTimes(1)
 halls.update(1.2,true,true);halls.talk()
 expect(say).toHaveBeenLastCalledWith('Mieszkanie 29',expect.stringContaining('klamka'))
 expect(visit(-2.82,7.5,-7.52)).toBe('Zapukaj · 31')
 expect(visit(2.82,7.5,-7.52)).toBe('Zapukaj · 32')
 expect(visit(2.82,7.5,-7.52,false)).toBe('')
 expect(halls.talk()).toBe(false)
 expect(visit(-2.82,9,-1.85)).not.toContain('Zapukaj')
 expect(visit(2.82,7,-1.85)).not.toContain('Zapukaj')
})

it('collects dropped pegs only on the correct landing and pays once on handover',()=>{
 const scene=new Scene(),feet=new Vector3(0,8.64,-1.79),say=vi.fn(),reward=vi.fn()
 const halls=landing(scene,feet,say,reward)
 halls.update(.1,true,true)
 halls.talk()
 const pegs=scene.children.find(o=>o.type==='Mesh'||o.type==='InstancedMesh')!
 halls.update(.1,true,false)
 expect(scene.getObjectByName('Paweł')!.userData.squat).toBeGreaterThan(0)
 halls.update(.1,false,true,false,true)
 expect(pegs.visible).toBe(false)
 halls.update(.1,true,false)
 expect(pegs.visible).toBe(true)
 halls.update(.1,true,true,false,true)
 expect(pegs.visible).toBe(false)
 feet.x=-2.4;feet.z=-1
 halls.update(.1,true,true)
 expect(reward).not.toHaveBeenCalled()
 halls.talk();halls.talk()
 expect(reward).toHaveBeenCalledTimes(1)
})

it('tunes Janek’s TV only after a continuous crouch and waits for a free dialogue slot',()=>{
 const scene=new Scene(),feet=new Vector3(-1.43,9*2.88,-.86),say=vi.fn(),reward=vi.fn()
 const halls=landing(scene,feet,say,reward)
 const duck=(seconds:number,canSpeak=true)=>halls.update(seconds,true,canSpeak,false,true)
 duck(3)
 expect(reward).not.toHaveBeenCalled()
 halls.talk()
 expect(say).toHaveBeenLastCalledWith('Pan Janek',expect.stringContaining('Kucnij'))
 expect(halls.action).toBe('Kucnij · 2 s')
 const lines=say.mock.calls.length
 duck(1.3)
 expect(halls.action).toBe('Sygnał 65%')
 halls.talk()
 expect(say).toHaveBeenCalledTimes(lines)
 expect(scene.getObjectByName('Pan Janek')!.userData.teach).toBe(true)
 halls.update(.1,false,false)
 expect(halls.action).toBe('')
 duck(1)
 expect(halls.action).toBe('Sygnał 50%')
 expect(reward).not.toHaveBeenCalled()
 duck(1.1,false)
 expect(halls.action).toBe('Obraz 100%')
 halls.talk()
 expect(say).toHaveBeenCalledTimes(lines)
 expect(reward).not.toHaveBeenCalled()
 halls.update(.1,true,true)
 expect(halls.action).toBe('Pan Janek')
 expect(say).toHaveBeenLastCalledWith('Pan Janek',expect.stringContaining('Jest obraz'))
 halls.talk()
 duck(3)
 expect(reward).toHaveBeenCalledTimes(1)
})

it('reserves the selected resident in a crowd without an automatic conversation',()=>{
 const scene=new Scene(),feet=new Vector3(0,7*2.88,-1.27),say=vi.fn()
 const halls=landing(scene,feet,say)
 for(let i=0;i<8;i++)halls.update(.05,true,false)
 expect(halls.approach).toHaveLength(7)
 const target=halls.approach.find(a=>a.name==='Darek')!
 halls.waitFor(target)
 halls.update(.05,true,true)
 expect(halls.action).toBe('Darek')
 expect(say).not.toHaveBeenCalled()
 expect(halls.talk()).toBe(true)
 expect(say).toHaveBeenLastCalledWith('Darek',expect.any(String))
 feet.y=9*2.88
 halls.update(.05,true,false)
 expect(halls.approach).toHaveLength(4)
 expect(halls.approach.find(a=>a.name==='Darek')).toBeUndefined()
 halls.update(.05,false,false)
 expect(halls.approach).toHaveLength(0)
})

import {createSociety,society} from './society'
it('remembers Janek after reopening the stairwell without a second payout',()=>{
 const feet=new Vector3(-1.43,9*2.88,-.86),reward=vi.fn(),say=vi.fn()
 const state=createSociety()
 for(let n=0;n<2;n++){
  const h=landing(new Scene(),feet,say,reward)
  h.bindSociety(society(n?structuredClone(state):state,()=>{}))
  h.update(.1,true,false)
  h.talk()
  h.update(2.2,true,true,false,true)
 }
 expect(reward).toHaveBeenCalledTimes(1)
 expect(state.antenna).toBe('done')
})

it('keeps hallway errands and the remaining rewind time through a reload',()=>{
 const make=()=>landing(new Scene(),new Vector3(0,8.64,-1.7),vi.fn())
 const hall=make()
 const state={...hall.capture(),delivery:2,laundry:'dropped',tape:'return',delay:2.5,call:'report',secretKnown:true} as const
 hall.restore(state)
 const copy=make()
 copy.restore(hall.capture())
 expect(copy.capture()).toMatchObject({delivery:2,laundry:'dropped',tape:'return',delay:2.5,call:'report',secretKnown:true})
})

it('accepts a fresh wave for Ula’s satellite test on floor ten and pays once across reloads',()=>{
 const feet=new Vector3(1.31,28.8,-1),reward=vi.fn(),say=vi.fn()
 const make=()=>landing(new Scene(),feet,say,reward)
 let hall=make()
 const reload=()=>{
  const saved=JSON.parse(JSON.stringify(hall.capture()))
  hall=make()
  hall.restore(saved)
 }
 const stand=(x:number,wave=false,canSpeak=false)=>{
  feet.x=x
  hall.update(.1,true,canSpeak,wave)
 }
 stand(1.31,false,true)
 expect(hall.capture().dish).toBe('idle')
 hall.talk()
 expect(hall.capture().dish).toBe('signal')
 reload()
 stand(1.31,true)
 stand(-1.43,true)
 expect(hall.capture().dish).toBe('signal')
 stand(-1.43)
 say.mockClear()
 stand(-1.43,true)
 expect(say).not.toHaveBeenCalled()
 expect(hall.capture().dish).toBe('report')
 reload()
 stand(1.31,false,true)
 expect(reward).not.toHaveBeenCalled()
 expect(hall.action).toBe('Zdaj relację')
 hall.talk()
 expect(say).toHaveBeenLastCalledWith('Ula',expect.stringContaining('piątaka'))
 reload()
 stand(1.31)
 hall.talk()
 expect(hall.capture().dish).toBe('done')
 expect(reward).toHaveBeenCalledTimes(1)
})
