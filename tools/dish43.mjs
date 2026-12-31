import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4235,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.goto((process.argv[2]||'http://127.0.0.1:4235')+'/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})

 const tap=id=>page.locator('#'+id).tap({timeout:5000})

 page.setDefaultTimeout(18000)
 async function reload(){
  await page.waitForTimeout(600)
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 }

 const action=page.locator('#keyKeyE')
 const stand=async(x,title)=>{
  await page.evaluate(x=>qa.warp(x,28.8,-1,0),x)
  await page.waitForFunction(title=>qa.state().ground&&document.querySelector('#keyKeyE').innerText===title,title)
 }
 const cash=()=>page.evaluate(()=>JSON.parse(localStorage.osiedle96||'{"cash":20}').cash??20)
 await tap('go')
 await stand(1.31,'Ula')
 const before=await cash()
 await action.tap()
 await stand(-1.43,'Pomachaj')
 await action.tap()
 await page.waitForFunction(()=>document.querySelector('#keyKeyE').innerText==='Wróć do Uli')
 await tap('keyEscape')
 await reload()
 await tap('go')
 await stand(1.31,'Zdaj relację')
 await action.tap()
 await page.waitForTimeout(500)
 assert.equal(await cash(),before+5)
 await action.tap()
 assert.equal(await cash(),before+5)
 assert.deepEqual(errors,[])
 console.log('Ula / Władek · gesture, reload and single reward OK')
}finally{await browser.close();await server.close()}
