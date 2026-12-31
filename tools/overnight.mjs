import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4232,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.goto('http://127.0.0.1:4232/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})

 if(process.argv[2]){
  const old=JSON.parse((await import('node:fs')).readFileSync(process.argv[2],'utf8'))
  await page.evaluate(data=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('niebuszewo96')
   open.onsuccess=()=>{
    const tx=open.result.transaction('snapshots','readwrite')
    tx.objectStore('snapshots').put(data,'current')
    tx.oncomplete=()=>resolve(true)
    tx.onerror=()=>reject(tx.error)
   }
  }),old)
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
  const restored=await page.evaluate(()=>new Promise(resolve=>{
   const open=indexedDB.open('niebuszewo96')
   open.onsuccess=()=>{const q=open.result.transaction('snapshots').objectStore('snapshots').get('current');q.onsuccess=()=>resolve(q.result.active)}
  }))
  assert.equal(restored,old.active)
  console.log('Prior character OK')
 }
 await page.locator('#go').tap()

 await page.evaluate(()=>qa.warp(0,0,5,0))
 await page.waitForFunction(()=>qa.state().yard.locals.eventGoal[0],null,{timeout:60000})
 await page.locator('#keyKeyQ').tap()
 await page.getByText(/★ .*Prowadź/).first().tap({timeout:5000})
 for(let i=0;i<2;i++){
  console.log(await page.evaluate(()=>{
   const [label,x,z]=qa.state().yard.locals.eventGoal
   qa.warp(x,0,z+.55,0)
   return label
  }))
  await page.waitForTimeout(500)
  await page.locator('#keyKeyE').tap({timeout:4000})
  await page.waitForTimeout(450)
  if(i===0){
   await page.locator('#keyEscape').tap()
   const label=await page.evaluate(()=>qa.state().yard.locals.eventGoal[0])
   assert.match(label,/Dostarcz/)
   await page.waitForTimeout(450)
   await page.addInitScript(()=>{const now=Date.now.bind(Date);Date.now=()=>now()+12*3600000})
   await page.reload({waitUntil:'domcontentloaded'})
   await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
   assert.equal(await page.evaluate(()=>qa.state().period),2)
   assert.equal(await page.evaluate(()=>qa.state().yard.locals.eventGoal[0]),label)
   await page.locator('#go').tap()
   console.log('Overnight OK',label)
  }
 }
 assert.equal(await page.evaluate(()=>qa.state().yard.locals.eventGoal[0]),'')
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.osiedle96).cash),25)
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
