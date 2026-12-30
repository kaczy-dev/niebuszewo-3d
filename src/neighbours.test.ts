import {expect,it,vi} from 'vitest'
import {Group,Scene,Vector3} from 'three'
import {neighbours} from './neighbours'

vi.mock('./people',()=>({person(){
 const actor=new Group()
 actor.userData.speed=0
 for(const name of ['hand','leftHand','chest']){
  const joint=new Group();joint.name=name;actor.add(joint)
 }
 return actor
}}))

it('allows a school errand at the rack, without adult interaction options',()=>{
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})})
 try{
  const scene=new Scene(),feet=new Vector3(26,0,34),reward=vi.fn()
  const yard=neighbours(scene,feet,vi.fn(),reward)
  yard.update(.016,true,false)
  expect(yard.action).toBe('Szatan')
  expect(yard.socialName).toBe('')
  expect(yard.encounter()).toBeUndefined()
  yard.talk();yard.talk()
  expect(reward).not.toHaveBeenCalled()
  yard.update(.016,true,false)
  const chalk=scene.getObjectByName('Kreda szkolna')!
  expect(chalk.visible).toBe(true)
  const [,x,z]=yard.goals.find(([name])=>name.startsWith('Szatan'))!
  feet.set(x,0,z)
  expect(yard.action).toBe('Podnieś kredę')
  expect(yard.encounter()).toBeUndefined()
  yard.talk();yard.talk()
  expect(chalk.visible).toBe(false)
  expect(reward).toHaveBeenCalledTimes(1)
 }finally{vi.unstubAllGlobals()}
})

it('Gigi carries a phone, patrols, shouts once nearby and accepts interactions',()=>{
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})})
 try{
  const scene=new Scene(),feet=new Vector3(),say=vi.fn()
  const yard=neighbours(scene,feet,say,vi.fn())
  yard.update(.016,true,true)
  const phone=scene.getObjectByName('Telefon Gigi')!
  expect(phone.parent?.name).toBe('hand')
  expect(phone.visible).toBe(false)
  const goal=yard.goals.find(([label])=>label==='Gigi')!
  const start=goal[2]
  for(let i=0;i<60;i++)yard.update(1/60,true,true)
  expect(goal[2]).toBeGreaterThan(start)
  feet.set(goal[1],0,goal[2])
  for(let i=0;i<60;i++)yard.update(1/60,true,true)
  expect(phone.visible).toBe(true)
  expect(say).toHaveBeenCalledTimes(1)
  expect(say).toHaveBeenCalledWith('Gigi',expect.stringContaining('HALO'))
  expect(yard.encounter()?.name).toBe('Gigi')
  expect(yard.talk()).toBe(true)
  expect(say).toHaveBeenLastCalledWith('Gigi',expect.stringContaining('KRZYCZĘ'))
 }finally{vi.unstubAllGlobals()}
})

it('Kaczak rewards a single round trip to Mazanowa',()=>{
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})})
 try{
  const feet=new Vector3(),say=vi.fn(),reward=vi.fn()
  const yard=neighbours(new Scene(),feet,say,reward)
  yard.update(.016,true,false)
  function visit(name:string){
   const [,x,z]=yard.goals.find(([label])=>label.startsWith(name))!
   feet.set(x,0,z)
   expect(yard.action).toBe(name)
   expect(yard.talk()).toBe(true)
  }
  visit('Mazanowa');visit('Kaczak');visit('Kaczak')
  expect(reward).not.toHaveBeenCalled()
  visit('Mazanowa')
  expect(say).toHaveBeenLastCalledWith('Mazanowa',expect.stringContaining('Kaczakowi'))
  visit('Kaczak');visit('Kaczak')
  expect(reward).toHaveBeenCalledTimes(1)
 }finally{vi.unstubAllGlobals()}
})

it('Rudzik cancels on departure and pays once after a five second count',()=>{
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})})
 try{
  const feet=new Vector3(-23,0,34),reward=vi.fn()
  const yard=neighbours(new Scene(),feet,vi.fn(),reward)
  expect(yard.action).toBe('Rudzik')
  yard.talk()
  expect(yard.action).toBe('Stop')
  feet.x=-20;yard.update(.1,true,true);feet.x=-23
  expect(yard.action).toBe('Rudzik')
  yard.talk();yard.update(1,true,true);yard.talk()
  expect(reward).not.toHaveBeenCalled()
  for(let i=0;i<2;i++){
   yard.talk()
   for(let j=0;j<300;j++)yard.update(1/60,true,true)
   yard.talk()
  }
  expect(reward).toHaveBeenCalledTimes(1)
 }finally{vi.unstubAllGlobals()}
})

it('Łysy waits for the visitor, teaches the sequence and pays only once',()=>{
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})})
 try{
  const scene=new Scene(),feet=new Vector3(17.54,0,9),reward=vi.fn()
  const yard=neighbours(scene,feet,vi.fn(),reward)
  const coach=yard.approach.find(a=>a.name==='Łysy')!
  yard.waitFor(coach);yard.update(.1,true,false)
  expect(coach.position.z).toBe(16)
  feet.z=15
  yard.waitFor();yard.talk()
  expect(yard.action).toBe('Gesty')
  yard.update(.1,true,false,false,true)
  expect(yard.state.lesson).toBe(1)
  yard.update(.1,true,false,true)
  expect(coach.userData.teach).toBe(true)
  yard.update(.1,true,false,false,true)
  expect(yard.state.lesson).toBe(3)
  yard.talk();yard.talk()
  expect(reward).toHaveBeenCalledTimes(1)
  feet.z=8;yard.update(.2,true,false)
  expect(coach.position.z).toBeGreaterThan(16)
 }finally{vi.unstubAllGlobals()}
})

it('Łysy stops to coach Bruno, then yields to the player',()=>{
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})})
 try{
  const scene=new Scene(),feet=new Vector3(12,0,16),say=vi.fn()
  const yard=neighbours(scene,feet,say,vi.fn())
  const coach=scene.getObjectByName('Łysy')!
  const bruno=yard.approach[2]
  bruno.position.set(18.35,.023,17)
  yard.update(.016,true,true)
  expect(coach.userData.teach).toBe(true)
  expect(say).toHaveBeenCalledWith('Łysy · Szef Niebuszewa',expect.stringContaining('Bruno'))
  feet.x=16.5
  yard.update(.016,true,true)
  expect(coach.userData.teach).toBe(false)
  expect(yard.action).toBe('Łysy')
 }finally{vi.unstubAllGlobals()}
})
