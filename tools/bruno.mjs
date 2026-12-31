import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4228,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.goto('http://127.0.0.1:4228/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})

 await page.locator('#go').tap()

 await page.evaluate(()=>qa.warp(0,0,28,Math.PI))
 await page.waitForTimeout(600)
 await page.locator('#keyKeyE').tap()
 await page.waitForFunction(()=>qa.state().playing&&qa.state().yard.locals.trainerTime>0)
 await page.evaluate(()=>qa.warp(9,0,30,-Math.PI/2))
 await page.waitForTimeout(750)
 await page.screenshot({path:'../../work/trener.png'})
 await page.waitForFunction(()=>qa.state().yard.locals.drinks>=1,null,{timeout:90000})
 assert.deepEqual(errors,[])
 console.log('Match and coach OK')
}finally{await browser.close();await server.close()}
