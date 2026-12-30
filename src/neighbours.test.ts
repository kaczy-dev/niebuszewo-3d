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
