import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4192,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [true,false]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:660},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(60000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}
 const hit=async key=>mobile?p.locator('#key'+key).tap():p.keyboard.press(key)
 const shot=async n=>p.screenshot({path:'../../work/'+n+(mobile?'m':'d')+'.png'})
 try{
 p.setDefaultNavigationTimeout(60000)
 await p.goto((process.argv[2]||'http://127.0.0.1:4192')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const press=id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click()
 const shaderErrors=[]
 p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))shaderErrors.push(m.text())})
 const click=locator=>mobile?locator.tap():locator.click()
 await press('go')

 await warp(17.65,22,Math.PI/2)
 await hit('KeyE')
 await shot('invitation')
 await click(p.getByText('Może później',{exact:true}))
 assert.equal(await p.evaluate(()=>qa.state().party.elapsed),-1)
 await hit('KeyE')
 await click(p.getByText('NOWY ROK',{exact:true}))
 await p.waitForFunction(()=>qa.state().period===2)
 await hit('KeyX')
 await p.waitForFunction(()=>qa.state().party.elapsed===-1&&qa.state().period===0)
 if(mobile)assert.ok(await p.locator('#keyKeyX').isHidden())
 await warp(17.65,22,Math.PI/2)
 await hit('KeyE')
 await click(p.getByText('NOWY ROK',{exact:true}))
 await p.waitForFunction(()=>qa.state().party.elapsed>6)
 await hit('KeyE')
 await p.waitForFunction(()=>qa.state().party.elapsed>8)
 await shot('fireworks')
 const state=await p.evaluate(()=>qa.state().party)
 console.log(state)
 assert.ok(state.shots===1&&state.sparks>80)
 await p.evaluate(()=>document.querySelector('#hud').hidden=true)
 await p.waitForFunction(()=>qa.state().party.elapsed>11)
 await shot('midnight')
 await p.evaluate(()=>document.querySelector('#hud').hidden=false)
 await hit('KeyX')
 await p.waitForFunction(()=>qa.state().party.elapsed===-1&&!qa.state().party.sparks&&qa.state().gesture===0)
 if(mobile)assert.ok(await p.locator('#keyKeyX').isHidden())
 await warp(17.65,22,Math.PI/2)
 await hit('KeyE')
 await click(p.getByText('NOWY ROK',{exact:true}))
 await hit('Escape')
 await press('event')
 await p.waitForFunction(()=>qa.state().party.elapsed===-1&&qa.state().period===0)
 assert.deepEqual(shaderErrors,[])
 assert.deepEqual(errors,[]);console.log(mobile?'newYear touch OK':'newYear desktop OK')
 }catch(e){await shot('newYearIssue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
