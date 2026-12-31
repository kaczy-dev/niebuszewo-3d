import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4229,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.goto('http://127.0.0.1:4229/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})

 await page.locator('#go').tap()

 page.setDefaultTimeout(13000)
 for(const x of [0,4.6,-4.6]){
  await page.evaluate(x=>qa.warp(x,-8,x?-18.55:-20.1,0),x)
  await page.waitForTimeout(800)
  await page.locator('#keyKeyE').tap()
  await page.getByText(/Graj z NPC/).tap()
  const d=page.locator('.table43')
  await page.screenshot({path:'../../work/game'+x+'.png'})
  if(!x){
   await d.locator('canvas').tap()
   await d.getByText('Uderz',{exact:true}).tap()
  }else if(x>0){
   for(const sq of ['e2','e4'])await d.locator('[data-square='+sq+']').tap()
  }else{
   const b=d.locator('.hand43 button:enabled')
   if(await b.count())await b.first().tap()
   else await d.getByText('Dobierz',{exact:true}).tap()
  }
  await d.locator('.turn43').filter({hasText:'Twój ruch'}).waitFor()
  await d.locator('.fold43').tap()
  await d.getByText('Potwierdź poddanie').tap()
  await d.getByText(/Rewanż/).tap()
  await d.locator('.turn43').filter({hasText:'Ty · 2'}).waitFor()
  await d.locator('.turn43').filter({hasText:'Twój ruch'}).waitFor()
  await d.getByText('Wstań').tap()
  console.log('NPC OK',x)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
