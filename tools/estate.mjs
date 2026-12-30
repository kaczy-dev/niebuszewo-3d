import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4190,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [true,false]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:660},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(13000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}

 const shot=async n=>p.screenshot({path:'../../work/'+n+(mobile?'m':'d')+'.png'})
 try{
 p.setDefaultNavigationTimeout(60000)
 await p.goto((process.argv[2]||'http://127.0.0.1:4190')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const press=id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click()
 const shaderErrors=[]
 p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))shaderErrors.push(m.text())})

 await press('go')

 await p.evaluate(()=>document.querySelector('#hud').hidden=true)
 for(const [name,x,z,yaw,pitch] of [
  ['facade',2,9,.7,.36],['trees',-21,32,1.63,.32],['streetview',-18,14,-.47,.37],
  ['front43',0,29,0,.47],['rear43',0,-43,Math.PI,.47],
  ['north43',-49,-6.5,-Math.PI/2,.61],['south43',49,-6.5,Math.PI/2,.61],
  ['portrait43',6,4.59,0,.01],
  ['notices',-4.9,3.8,0,-.08],['garden',4.6,4.97,2.54,-.48],
  ['pavement',4.1,3,-1.57,-.41],['rug',23.5,35,-1.31,-.1],
  ['estate',-8,6,-.74,.06],['courts',-17,7,-2.62,-.06],['hill',40,20,-1.13,-.02],['panorama',-15,11,-2.02,.08]
 ]){
  await warp(x,z,yaw)
  await p.evaluate(a=>qa.look(a),pitch)
  await p.waitForTimeout(540)
  console.log(name,await p.evaluate(()=>qa.metrics()))
  await shot(name)
 }
 await p.keyboard.press('Escape')
 await press('quality')
 await press('go')
 await p.waitForTimeout(600)
 await shot('qualitySwap')
 assert.deepEqual(shaderErrors,[])
 assert.deepEqual(errors,[]);console.log(mobile?'estate touch OK':'estate desktop OK')
 }catch(e){await shot('estateIssue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
