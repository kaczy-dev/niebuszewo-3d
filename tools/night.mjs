import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4224,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.goto('http://127.0.0.1:4224/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const state=()=>page.evaluate(()=>qa.state().night)
 const tap=id=>page.locator('#'+id).tap({timeout:5000})
 await tap('night')
 await page.waitForFunction(()=>qa.state().night?.wave===1)
 await page.waitForTimeout(3000)
 await page.screenshot({path:'../../work/night.png'})
 await tap('keyKeyX')
 assert.equal(await state(),null)
 await tap('keyEscape')
 await tap('night')
 await page.waitForFunction(()=>qa.state().night?.hp<100,null,{timeout:18000})
 await tap('keyKeyE')
 assert.ok((await state()).cooldown>0)
 for(let i=0;i<135&&await state();i++){
  await tap('keyKeyE')
  await page.waitForTimeout(270)
 }
 assert.equal(await state(),null)
 const cash=await page.evaluate(()=>JSON.parse(localStorage.osiedle96).cash)
 assert.equal(cash,25)
 assert.deepEqual(errors,[])
 console.log('Night defense: exit, restart, damage, crowbar and 3 waves OK')
}finally{await browser.close();await server.close()}
