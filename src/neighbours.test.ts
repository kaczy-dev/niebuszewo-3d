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
