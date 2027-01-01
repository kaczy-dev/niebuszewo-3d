import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4193,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [true]){
 const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1100,height:660},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(13000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}
 const hit=async key=>mobile?p.locator('#key'+key).tap():p.keyboard.press(key)
 const shot=async n=>p.screenshot({path:'../../work/'+n+(mobile?'m':'d')+'.png'})
 try{
 await p.goto((process.argv[2]||'http://127.0.0.1:4193')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const state=()=>p.evaluate(()=>window.qa.state())
 const screen=async (width,height)=>{
  await p.setViewportSize({width,height})
  await p.waitForFunction(()=>{const canvas=document.querySelector('body > canvas')
   return canvas.clientWidth===innerWidth&&canvas.clientHeight===innerHeight
  })
  const writes=await p.evaluate(async()=>{
   const canvas=document.querySelector('body > canvas')
   const observer=new MutationObserver(()=>{})
   observer.observe(canvas,{attributes:true,attributeFilter:['width','height']})
   window.dispatchEvent(new Event('resize'))
   const count=observer.takeRecords().length
   observer.disconnect()
   return count
  })
  assert.equal(writes,0,'A repeated resize must preserve the drawing buffer')
  await p.waitForTimeout(420)
 }
 await screen(390,844);await shot('phoneMenu')
 await p.locator('#go').tap();await hit('KeyG')
 await p.waitForTimeout(480);await shot('phoneTop')
 await hit('KeyG');assert.equal((await state()).mode,1)
 const c=await p.context().newCDPSession(p)
 const send=(type,touchPoints=[])=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
 const point=async(id,n=1)=>{const a=await p.locator(id).boundingBox();return {x:a.x+a.width/2,y:a.y+a.height/2,id:n}}
 const center=await point('#stick')
 await send('touchStart',[center]);await send('touchMove',[{...center,x:center.x+16}])
 await p.waitForTimeout(410)
 const walk=await state()
 await send('touchMove',[{...center,x:center.x+48}]);await p.waitForTimeout(550)
 await p.waitForFunction(()=>qa.state().speed>5,null,{timeout:2000})
 if(process.env.MOTION_ONLY)await shot('runStride')
 const run=await state()
 assert.ok(walk.speed>0&&walk.speed<3&&run.speed>5&&run.facing<-1,JSON.stringify([walk.speed,run.speed,run.facing]))
 await send('touchEnd');await p.waitForTimeout(500)
 assert.ok((await state()).speed<.1)
 // Landing slightly off centre should not move the player. A screen
 // rotation must release the stick even before the finger lifts.
 await send('touchStart',[{...center,x:center.x+7}])
 await p.waitForTimeout(200)
 assert.ok((await state()).speed<.1)
 await send('touchMove',[{...center,x:center.x+45}])
 await p.waitForFunction(()=>qa.state().speed>2)
 await screen(844,390)
 await p.waitForFunction(()=>qa.state().speed<.1)
 await send('touchEnd')
 await screen(390,844)
 const checkSoles=async label=>{
  const lowest=await p.evaluate(()=>Math.min(...qa.soles().flatMap(s=>[s.heel,s.toe])))
  console.log(label,lowest)
  assert.ok(lowest>=-.01,label+' sole below surface')
 }
 await hit('Space')
 await p.waitForFunction(()=>qa.state().y>.28,null,{timeout:3500})
 await p.waitForFunction(()=>qa.state().ground)
 await checkSoles('landing')
 await send('touchStart',[await point('#keyControlLeft')]);await p.waitForTimeout(330);assert.ok((await state()).crouch)
 await checkSoles('crouch')
 await send('touchEnd');await p.waitForTimeout(380);assert.ok(!(await state()).crouch)
 if(process.env.MOTION_ONLY){
  assert.deepEqual(errors,[])
  console.log('Touch walk, run, stop, rotation, jump and crouch OK',walk.speed,run.speed)
  await p.close()
  continue
 }
 const cash=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('osiedle96')||'{}').cash??20)
 const initial=await cash()
 await warp(0,1.48);await hit('KeyE')
 assert.equal(await cash(),initial)
 await p.waitForTimeout(600)
 const climb=async (y,z)=>{
  const left=await point('#stick')
  await send('touchStart',[left]);await send('touchMove',[{...left,y:left.y-38}])
  try{await p.waitForFunction(([h,end])=>qa.state().y>=h&&qa.state().z<end,[y,z],{timeout:5500})}
  catch(error){const {x,y,z,ground,speed,frames}=await state();console.log({x,y,z,ground,speed,last:frames.slice(-6)});throw error}
  finally{await send('touchEnd')}
 }
 await climb(0,-1.55)
 await p.waitForTimeout(140)
 assert.equal(await cash(),initial-2)
 await shot('fiszu')
 await warp(-.94,-1.54,Math.PI/2)
 await p.waitForFunction(()=>document.querySelector('#keyKeyE').textContent==='Fiszu')
 await hit('KeyE')
 await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Winda w cenie'))
 assert.equal(await cash(),initial-2)
 console.log('Fiszu entrance fee and conversation OK')
 await warp(-.9,-2.52)
 await p.evaluate(()=>{
  window.steps=[]
  function collect(){
   steps.push(stepSample())
   if(steps.length<1800)window.stepFrame=requestAnimationFrame(collect)
  }
  collect()
 })
 // Keep the camera fixed and steer across both landings without repositioning.
 async function steer(dx,dz,arrived){
  const stick=await point('#stick')
  await send('touchStart',[stick]);await send('touchMove',[{...stick,x:stick.x+dx,y:stick.y+dz}])
  try{await p.waitForFunction(arrived,null,{timeout:9500})}
  catch(error){const {x,y,z,yaw}=await state();console.log({x,y,z,yaw});throw error}
  finally{await send('touchEnd')}
  await p.waitForTimeout(260)
 }
 await steer(0,-38,()=>qa.state().y>1.33&&qa.state().z< -7)
 await hit('Space')
 await p.waitForFunction(()=>qa.state().y>1.72,null,{timeout:3500})
 await p.waitForFunction(()=>qa.state().ground)
 await p.waitForTimeout(380)
 assert.ok(Math.abs((await state()).y-1.44)<.06)
 console.log('Half landing jump OK')
 await steer(31,0,()=>qa.state().x>.73)
 await steer(0,38,()=>qa.state().y>2.78&&qa.state().z> -2.95)
 const split=await p.evaluate(()=>steps.length)
 await steer(0,-38,()=>qa.state().y<1.53&&qa.state().z< -7)
 await steer(-31,0,()=>qa.state().x< -.73)
 await steer(0,38,()=>qa.state().y<.1&&qa.state().z> -2.95)
 const trace=await p.evaluate(()=>{cancelAnimationFrame(stepFrame);return steps})
 await writeFile('../../work/stair-contacts.json',JSON.stringify(trace))
 for(const run of [trace.slice(0,split),trace.slice(split)])for(const side of [-1,1]){
  const flight=run.filter(s=>side*s.feet[0]>.3&&s.feet[2]<-3.4&&s.feet[2]>-6.28&&s.ground)
  assert.ok(flight.length>2)
  const gaps=flight.map(s=>Math.min(...s.shoes.flatMap(k=>[k.heel,k.toe])))
  assert.ok(gaps.every(Number.isFinite))
  console.log('stair contacts',side,flight.length,Math.min(...gaps),Math.max(...gaps))
  assert.ok(Math.min(...gaps)>-.025,'Shoe passed through a stair tread')
 }
 // Keep the stick held while the other thumb jumps on the first flight.
 const stick=await point('#stick')
 const uphill={...stick,y:stick.y-32}
 const jump=await point('#keySpace',2)
 await send('touchStart',[stick])
 try{
  await send('touchMove',[uphill])
  await p.waitForFunction(()=>qa.state().ground&&qa.state().z< -3.58)
  const start=await state()
  await send('touchStart',[uphill,jump])
  await p.waitForFunction(()=>!qa.state().ground&&qa.state().vy>0)
  await p.waitForFunction(()=>qa.state().ground)
  const landed=await state()
  assert.ok(landed.z<start.z-.2&&landed.y>start.y+.1,'Jump must land uphill')
  assert.ok(landed.z> -6.28&&landed.x<-.14,'Must land on the first flight')
  await p.waitForFunction(()=>qa.state().ground&&qa.state().y>1.33&&qa.state().z< -7)
  console.log('Moving jump on stairs OK',start.z,landed.z,landed.y)
 }finally{await send('touchEnd')}
 const beforePegs=await cash()
 await p.evaluate(()=>qa.warp(0,8.64,-1.79))
 await p.waitForFunction(()=>document.querySelector('#keyKeyE').textContent==='Paweł')
 await hit('KeyE')
 await p.waitForFunction(()=>document.querySelector('#voices').textContent.includes('Rozsypałem'))
 await send('touchStart',[await point('#keyControlLeft')])
 try{await p.waitForFunction(()=>document.querySelector('#voices').textContent.includes('Wszystkie trzy'))}
 finally{await send('touchEnd')}
 await p.evaluate(()=>qa.warp(-2.4,8.64,-1))
 await p.waitForFunction(()=>document.querySelector('#keyKeyE').textContent==='Pani Zofia')
 await hit('KeyE')
 await p.waitForTimeout(380)
 assert.equal(await cash(),beforePegs+5)
 console.log('Laundry quest touch OK')
 await p.evaluate(()=>qa.warp(-2.82,8.64,-1.85))
 await p.waitForFunction(()=>document.querySelector('#keyKeyE').textContent.includes('Zapukaj · 13'))
 for(const delay of [250,550,360,1350]){
  await p.waitForTimeout(delay)
  await hit('KeyE')
 }
 await p.waitForFunction(()=>document.querySelector('#voices').textContent.includes('Hasło przyjęte'),null,{timeout:3000})
 assert.equal(await cash(),beforePegs+10)
 console.log('VHS rhythm touch OK')
 await p.evaluate(()=>qa.warp(0,20.16,-1.7,Math.PI))
 await p.waitForFunction(()=>qa.state().ground&&Math.abs(qa.state().y-20.16)<.1)
 await p.keyboard.press('KeyZ')
 await p.getByRole('button',{name:'Tańcz',exact:true}).tap()
 await p.waitForFunction(()=>document.querySelector('#voices').textContent.includes('jeszcze jeden kawałek'),null,{timeout:8500})
 await shot('dance7')
 console.log('Seventh-floor dance OK')
 await warp(0,17.2)
 await p.locator('#keyL').waitFor()
 const shooter=await point('#keyL',3)
 await send('touchStart',[shooter])
 await send('touchCancel')
 await p.waitForTimeout(200)
 assert.ok(Math.abs((await state()).ball.z-16)<.1)
 await send('touchStart',[shooter])
 await send('touchMove',[{...shooter,x:shooter.x-42}])
 await p.waitForFunction(()=>qa.state().yaw>.1&&parseFloat(document.querySelector('#charge i').style.width)>25)
 assert.ok(await p.locator('#charge.loading').isVisible())
 assert.ok(await p.locator('#shotLine').isVisible())
 await shot('windup')
 await send('touchEnd')
 await p.waitForFunction(()=>qa.state().ball.x<-.09&&qa.state().ball.z<15.5)
 assert.ok(await p.locator('#shotLine').isHidden())
 console.log('cancel, aim and shoot OK')
 await warp(0,29);await hit('KeyE')
 for(const [w,h] of [[320,660],[390,844],[568,320],[844,390]]){
  await screen(w,h);await shot('pitch'+w)
  const blocked=await p.evaluate(()=>Array.from(document.querySelectorAll('#touch button,#stick')).filter(el=>{
   const r=el.getBoundingClientRect()
   return r.width>0&&(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||r.x<0||r.right>innerWidth||r.bottom>innerHeight)
  }).map(el=>el.id))
  assert.deepEqual(blocked,[])
 }
 await hit('Escape')
 await p.locator('#help').tap()
 await p.locator('#leftHand').check()
 await p.locator('#autoSprint').uncheck()
 await p.locator('#back').tap()
 await p.locator('#go').tap()
 assert.ok((await point('#stick')).x>422)
 await p.locator('#keyShiftLeft').waitFor()
 const right=await point('#stick')
 await send('touchStart',[right])
 await send('touchMove',[{...right,x:right.x-46}])
 await p.waitForFunction(()=>qa.state().speed>3.7)
 assert.ok((await state()).speed<4.2)
 const sprintButton=await point('#keyShiftLeft',2)
 await send('touchStart',[{...right,x:right.x-46},sprintButton])
 await p.waitForFunction(()=>qa.state().speed>5)
 await send('touchEnd')
 // A solo match now survives reloads. Leave it before testing the car.
 if((await state()).playing){
  if(!(await p.locator('#quit').isVisible()))await hit('Escape')
  await p.locator('#quit').tap()
  await p.waitForFunction(()=>!qa.state().playing)
  assert.ok(await p.evaluate(()=>qa.flushSave()))
 }
 await p.reload({waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined)
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.controls96)),{leftHand:true,autoSprint:false})
 await p.locator('#go').tap()
 assert.equal((await state()).playing,false,'Quit match restored after reload')
 await warp(-51,11.4)
 await hit('KeyE')
 await p.waitForFunction(()=>qa.state().vehicle===0&&document.querySelector('#keySpace').textContent==='Hamuj')
 const startCar=await state()
 const gas={...right,x:right.x+12,y:right.y-45}
 await send('touchStart',[right])
 await send('touchMove',[gas])
 await p.waitForFunction(({x,z,yaw})=>{const car=qa.state();return Math.hypot(car.x-x,car.z-z)>2&&car.yaw<yaw-.01},startCar)
 await send('touchStart',[gas,await point('#keySpace',2)])
 await p.waitForFunction(()=>document.querySelector('#place').textContent.endsWith('· 0 km/h'))
 await send('touchEnd')
 await hit('KeyE')
 await p.waitForFunction(()=>qa.state().vehicle===-1)
 console.log('two-finger steering and braking OK')
 console.log('analog movement, mirrored controls, manual sprint and saved settings OK')
 assert.deepEqual(errors,[]);console.log(mobile?'touch OK':'desktop OK')
 }catch(e){await shot('issue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
