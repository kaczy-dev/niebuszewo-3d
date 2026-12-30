import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4227,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
const action=p.locator('#keyKeyE')
try{
 await p.addInitScript(()=>{
  localStorage.setItem('osiedle96',JSON.stringify({cash:3}))
  Object.defineProperty(window,'OffscreenCanvas',{value:undefined})
 })
 await p.goto('http://127.0.0.1:4227/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 assert.ok(await p.evaluate(()=>['pitch-fallback','sector-fallback'].every(id=>performance.getEntriesByName(id).length===1)))
 await p.locator('#go').tap()
 const cash=()=>p.evaluate(()=>JSON.parse(localStorage.osiedle96).cash)
 await p.evaluate(()=>qa.warp(0,0,1.58))
 await p.waitForFunction(()=>qa.state().ground)
 await action.tap()
 await p.waitForTimeout(500)
 assert.equal(await cash(),3)
 async function cross(key,inside){
  await p.keyboard.down(key)
  try{await p.waitForFunction(inside=>inside?qa.state().z<-.5:qa.state().z>1.3,inside,{timeout:6000})}
  finally{await p.keyboard.up(key)}
  await p.waitForTimeout(220)
 }
 await cross('w',true)
 assert.equal(await cash(),1)
 await cross('s',false)
 assert.equal(await cash(),1)
 await cross('w',true)
 assert.equal(await cash(),1)
 assert.match(await p.locator('#notice').innerText(),/na mój koszt/)
 await p.evaluate(()=>qa.warp(.12,0,-1.25,Math.PI/2))
 await p.waitForTimeout(700)
 await p.screenshot({path:'../../work/fiszu43.png'})
 console.log('Threshold, exit, short funds, fallback OK')
}finally{await browser.close();await server.close()}
