import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4209,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 for(const mobile of [true,false]){
  const width=mobile?390:1100,height=mobile?844:660
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(12000)
  const state=()=>p.evaluate(()=>{const {x,z,walkTarget,speed,yaw}=qa.state();return {x,z,walkTarget,speed,yaw}})
  const tap=(x,y)=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  const shot=name=>p.screenshot({path:'../../work/'+name+(mobile?'m':'d')+'.png'})
  try{
   await p.goto('http://127.0.0.1:4209/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
   await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
   if(mobile)await p.locator('#go').tap()
   else await p.locator('#go').click()
   await p.waitForFunction(()=>qa.state().ground)
   await p.keyboard.press("1")
   if(mobile){
    for(const [x,y,z,angle,targetY,targetZ] of [[-.92,0,-2.16,0,1.44,-7.4],[.92,1.44,-7.45,Math.PI,2.88,-2.3],[.92,2.88,-2.15,0,1.44,-7.42],[-.92,1.44,-7.46,Math.PI,0,-2.21]]){
     await p.evaluate(args=>qa.warp(...args),[x,y,z,angle])
     await p.waitForFunction(()=>qa.state().ground)
     if(targetY<y)await p.evaluate(()=>qa.look(-.55))
     await p.waitForTimeout(500)
     const [u,v]=await p.evaluate(args=>qa.project(...args),[x,targetY,targetZ])
     console.log('stair tap',u,v)
     await tap(width*(1+u)/2,height*(1-v)/2)
     console.log('destination',await state())
     await p.waitForFunction(()=>!qa.state().walkTarget&&qa.state().speed<.1)
     const end=await p.evaluate(()=>{const {y,z}=qa.state();return {y,z}})
     console.log('landing',end)
     assert.ok(Math.abs(end.y-targetY)<.12&&Math.abs(end.z-targetZ)<.32)
    }
    await p.evaluate(()=>qa.warp(0,0,6))
    await p.waitForTimeout(500)
   }
   await tap(width*.5,height*.68)
   const {walkTarget:target}=await state()
   console.log('selected',mobile,target)
   assert.ok(target&&target[2]<5)
   await shot('walkTarget')
   await p.waitForFunction(()=>!qa.state().walkTarget&&qa.state().speed<.1)
   const arrived=await state()
   console.log('arrived',arrived)
   assert.ok(Math.hypot(arrived.x-target[0],arrived.z-target[2])<.28)
   await p.evaluate(()=>qa.warp(0,0,9))
   await p.waitForFunction(()=>qa.state().ground)
   await tap(width*.42,height*.61)
   await p.waitForFunction(()=>qa.state().walkTarget&&qa.state().speed>1)
   if(mobile){
    const c=await p.context().newCDPSession(p)
    const b=await p.locator('#stick').boundingBox()
    const finger={x:b.x+b.width*.5,y:b.y+b.height*.5}
    const send=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[finger])
    assert.equal((await state()).walkTarget,null,'Centre press should take over before any movement')
    await send('touchMove',[{...finger,x:finger.x+36}])
    await p.waitForFunction(()=>!qa.state().walkTarget)
    await send('touchEnd',[])
    await p.waitForFunction(()=>qa.state().speed<.1)
    const startYaw=(await state()).yaw
    await send('touchStart',[{x:160,y:420,id:1}])
    await send('touchMove',[{x:165,y:420,id:1}])
    assert.equal((await state()).yaw,startYaw,'Small tap wobble rotated the camera')
    await send('touchMove',[{x:192,y:420,id:1}])
    await send('touchEnd',[])
    assert.notEqual((await state()).yaw,startYaw)
    assert.equal((await state()).walkTarget,null,'Camera swipe started a walk')
    await send('touchStart',[{x:160,y:420,id:1},{x:240,y:420,id:2}])
    await send('touchMove',[{x:130,y:420,id:1},{x:270,y:420,id:2}])
    await send('touchEnd',[])
   }else{
    await p.keyboard.down('d')
    await p.waitForFunction(()=>!qa.state().walkTarget)
    await p.keyboard.up('d')
    await p.mouse.move(400,400);await p.mouse.down();await p.mouse.move(500,400);await p.mouse.up()
   }
   assert.equal((await state()).walkTarget,null)
   await p.evaluate(()=>qa.warp(-20,0,17.1))
   await p.keyboard.press('Digit0')
   await p.keyboard.press('KeyG')
   await p.waitForTimeout(900)
   await tap(width*.5,height*.18)
   const end=(await state()).walkTarget
   console.log('bench target',end)
   assert.ok(end&&end[2]<12.65)
   await shot('benchTarget')
   await p.waitForFunction(()=>!qa.state().walkTarget&&qa.state().speed<.1)
   const detour=await state()
   console.log('after bench',detour)
   assert.ok(Math.hypot(detour.x-end[0],detour.z-end[2])<.3)
   if(!mobile){
    await p.evaluate(()=>qa.warp(0,0,6))
    await p.waitForTimeout(600)
    await p.mouse.dblclick(width*.5,height*.64)
    await p.waitForFunction(()=>qa.state().walkTarget&&qa.state().speed>4)
    await p.mouse.click(width*.5,height*.64,{button:'right'})
    assert.equal((await state()).walkTarget,null)
   }
   assert.deepEqual(errors,[])
   console.log('point and click OK',mobile)
  }catch(e){if(await p.evaluate(()=>!!window.qa))console.log(await state());await shot('walkIssue');throw e}
  finally{await p.close()}
 }
}finally{await browser.close();await server.close()}
