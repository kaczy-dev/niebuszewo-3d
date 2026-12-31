import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4225,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.goto('http://127.0.0.1:4225/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})

 await page.locator('#go').tap()
 for(const [x,z,price] of [[-4.9,3,4],[-6.25,2,6],[-7.55,3,8]]){
  await page.evaluate(([x,z])=>qa.warp(x,0,z,0),[x,z])
  await page.waitForTimeout(600)
  await page.locator('#keyKeyE').tap({timeout:4000})
  console.log((await page.locator('body').innerText()).slice(-350))
  await page.getByText('Kup za '+price+' zł',{exact:true}).tap({timeout:4000})
  await page.getByText('Już kupione',{exact:false}).first().waitFor({timeout:4000})
  await page.getByText('Odejdź',{exact:true}).tap()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
