import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4198,strictPort:true,host:'127.0.0.1'}})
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
 await p.goto((process.argv[2]||'http://127.0.0.1:4198')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 if(mobile)await p.locator('#go').tap();else await p.locator('#go').click()
 await p.waitForTimeout(450);await shot('start')
 if(mobile){
 const c=await p.context().newCDPSession(p)
 const send=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
 await send('touchStart',[{x:80,y:305,id:1},{x:510,y:205,id:2}]);await send('touchMove',[{x:80,y:265,id:1},{x:530,y:205,id:2}])
 await p.waitForTimeout(460);await send('touchEnd',[])
 assert.ok(await p.evaluate(()=>window.qa.state().z<5.8))
 }
 await hit('KeyQ');await p.locator('#quest nav button').first().click()
 await warp(2.4,1.8);await hit('KeyE');assert.ok(await p.evaluate(()=>window.qa.state().riding));await hit('KeyE')
 await warp(-27,8.7,Math.PI);await shot('pub')
 await warp(-28.5,16.5,Math.PI);await shot('inside')
 await warp(-30,17.4,Math.PI);await hit('KeyE');await p.locator('#quest nav button').first().click()
 await p.locator('.meter').waitFor();await shot('minigame');await p.locator('#quest .close').click()
 await warp(-6,3);await hit('KeyE');await p.locator('#quest nav button').first().click()
 const i=await p.evaluate(()=>window.qa.state().hidden);assert.ok(i>=0)
 await warp(...[[-17,46],[20,35],[27,31],[-30,24],[13,53],[28,15]][i]);await hit('KeyE')
 await p.locator('#quest').getByText('Brawo!').waitFor()
 await p.locator('#quest .close').click()
 await warp(6,3);await hit('KeyE');await p.locator('#quest nav button').first().click()
 await p.locator('#quest').getByText('Trzepak',{exact:true}).click()
 await p.locator('#quest').getByText('Brawo!').waitFor()
 await p.locator('#quest .close').click()
 await warp(18,12);await hit('KeyE');await p.locator('#quest nav button').first().click()
 for(let n=1;n<=8;n++)await p.locator('#grid').getByText(String(n),{exact:true}).click()
 await p.locator('#quest').getByText('Brawo!').waitFor()
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('osiedle96')).xp),[2,0,1])
 await p.locator('#quest .close').click()
 await warp(-18.9,14);await hit('KeyE');assert.ok(await p.evaluate(()=>window.qa.state().sitting));await hit('KeyE')
 await warp(0,29);await hit('KeyE');await p.locator('#radar').waitFor();await shot('game')
 await warp(16,30);await p.locator('#go').waitFor();await p.locator('#go').click();assert.ok(await p.evaluate(()=>window.qa.state().playing))
 if(mobile){await p.setViewportSize({width:390,height:844});await shot('portrait')}
 assert.deepEqual(errors,[]);console.log(mobile?'touch OK':'desktop OK')
 }catch(e){await shot('issue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
