import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4196,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [true,false]){
 const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1100,height:660},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(13000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}
 const hit=async key=>mobile?p.locator('#key'+key).tap():p.keyboard.press(key)
 const shot=async n=>p.screenshot({path:'../../work/'+n+(mobile?'m':'d')+'.png'})
 try{
 await p.goto((process.argv[2]||'http://127.0.0.1:4196')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 if(mobile)await p.locator('#go').tap();else await p.locator('#go').click()
 const state=()=>p.evaluate(()=>window.qa.state())
 assert.equal((await state()).mode,1,'Third-person view must be the default')
 await p.waitForFunction(()=>qa.state().arm>3.7)
 const normalArm=(await state()).arm
 if(mobile){
  const c=await p.context().newCDPSession(p)
  const before=await state()
  const send=(type,dx)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:dx?[{x:400-dx,y:200,id:1},{x:400+dx,y:200,id:2}]:[]})
  await send('touchStart',40)
  await send('touchMove',5)
  await p.waitForTimeout(100)
  await send('touchMove',24)
  await send('touchEnd',0)
  const after=await state()
  assert.equal(after.zoom,before.zoom,'Crossing fingers must re-anchor the pinch')
  assert.equal(after.yaw,before.yaw,'Pinching must leave the view heading unchanged')
  for(const [type,dx] of [['touchStart',40],['touchMove',95],['touchEnd',0]])await c.send('Input.dispatchTouchEvent',{type,touchPoints:dx?[{x:400-dx,y:200,id:1},{x:400+dx,y:200,id:2}]:[]})
 }else await p.mouse.wheel(0,-150)
 await p.waitForTimeout(550)
 assert.ok((await state()).zoom>1)
 assert.ok((await state()).arm<normalArm,'Third-person zoom moves the camera closer')
 await hit('Digit0')
 await p.keyboard.press('1')
 assert.equal((await state()).mode,0)
 await hit('Equal')
 await p.waitForFunction(()=>qa.state().fov<70)
 await hit('Digit0')
 for(let n=1;n<=5;n++){
  await hit('KeyV');await p.waitForTimeout(300)
  assert.equal((await state()).mode,n%5)
  if(n===2||n===4)await shot('view'+n)
 }
 await hit('KeyG');assert.equal((await state()).mode,4)
 await hit('Equal');assert.ok((await state()).zoom>1)
 await hit('KeyG');assert.equal((await state()).mode,0)
 await hit('KeyV');await warp(0,-1.7)
 assert.ok((await state()).arm<1.8)
 await warp(0,8)
 await p.waitForFunction(()=>qa.state().arm>3.7)
 assert.equal((await state()).zoom,1)
 await warp(-51,11.4);await hit('KeyE');await hit('KeyV');assert.equal((await state()).mode,2)
 await p.keyboard.down('ArrowLeft')
 try{await p.waitForFunction(()=>Math.abs(qa.state().orbit)>.05)}
 finally{await p.keyboard.up('ArrowLeft')}
 assert.ok(Math.abs((await state()).orbit)>.05)
 await hit('Digit0');await hit('KeyE');await p.waitForTimeout(240)
 assert.equal((await state()).mode,1)
 await hit('KeyV');assert.equal((await state()).mode,2)
 await warp(0,8)
 await p.keyboard.down('s')
 try{
  await p.waitForFunction(()=>qa.state().z>9)
  await shot('backstep')
 }finally{await p.keyboard.up('s')}
 await p.keyboard.down('d')
 try{
  await p.waitForFunction(()=>qa.state().x>1.5)
  await shot('sidestep')
 }finally{await p.keyboard.up('d')}
 await p.evaluate(()=>document.querySelector('#hud').hidden=true)
 await warp(3,10,.64)
 await p.evaluate(()=>qa.look(.42))
 await p.waitForTimeout(500)
 await shot('courtyardView')
 assert.deepEqual(errors,[]);console.log(mobile?'touch OK':'desktop OK')
 }catch(e){await shot('issue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
