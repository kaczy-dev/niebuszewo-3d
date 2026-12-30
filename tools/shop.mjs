import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4195,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [true,false]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:660},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(13000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}
 const hit=async key=>mobile?p.locator('#key'+key).tap():p.keyboard.press(key)
 const shot=async n=>p.screenshot({path:'../../work/'+n+(mobile?'m':'d')+'.png'})
 try{
 p.setDefaultNavigationTimeout(60000)
 await p.goto((process.argv[2]||'http://127.0.0.1:4195')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const press=id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click()
 const shaderErrors=[]
 p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))shaderErrors.push(m.text())})
 const click=locator=>mobile?locator.tap():locator.click()
 await press('go')
 await warp(-100,51.9)
 await p.keyboard.down('KeyW')
 try{await p.waitForFunction(()=>qa.state().z<49)}finally{await p.keyboard.up('KeyW')}
 const frame=async (name,x,z,pitch)=>{
  await warp(x,z)
  await p.evaluate(angle=>{qa.look(angle);document.querySelector('#hud').hidden=true},pitch)
  await p.waitForTimeout(500)
  await shot(name)
  await p.evaluate(()=>document.querySelector('#hud').hidden=false)
 }
 await frame('shop',-100,49.5,.015)
 for(const [name,x,z,title,room] of [
  ['irena',-100,45.68,'Irena · U Fisza','U FISZA'],
  ['neon',-104,45.05,'Neon 96','SALA GIER'],
  ['slots',-96,45.05,'Siódemki','AUTOMATY']
 ]){
  await frame(name,x,z,name==='irena'?-.12:-.24)
  assert.equal(await p.locator('#place').textContent(),room)
  await hit('KeyE')
  await p.locator('#quest[open]').waitFor()
  assert.equal(await p.locator('#quest h2').textContent(),title)
  await shot(name+'Dialog')
  await click(p.locator('#quest .close'))
 }
 assert.deepEqual(shaderErrors,[])
 assert.deepEqual(errors,[]);console.log(mobile?'shop touch OK':'shop desktop OK')
 }catch(e){await shot('shopIssue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
