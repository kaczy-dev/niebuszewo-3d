import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4218,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
const action=p.locator('#keyKeyE')
try{
 await p.goto('http://127.0.0.1:4218/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 await p.locator('#go').tap()
 await p.evaluate(()=>qa.warp(17.54,0,10,Math.PI))
 await p.waitForTimeout(600)
 p.setDefaultTimeout(11000)
 const [u,v]=await p.evaluate(()=>{
  const [,x,z]=qa.state().yard.locals.goals.find(([name])=>name.startsWith('Łysy'))
  return qa.project(x,1,z)
 })
 await p.touchscreen.tap((u+1)*195,(1-v)*422)
 await p.waitForFunction(()=>qa.state().walkTarget)
 await p.waitForFunction(()=>!qa.state().walkTarget)
 await p.waitForFunction(()=>document.querySelector('#keyKeyE').textContent==='Łysy')
 await action.tap()
 await p.waitForFunction(()=>qa.state().yard.locals.lesson===1)
 await p.waitForTimeout(450)
 await p.screenshot({path:'../../work/lysy.png'})
 await action.tap()
 await p.getByText('Pomachaj',{exact:true}).tap()
 await p.waitForFunction(()=>qa.state().yard.locals.lesson===2)
 await p.locator('#keyControlLeft').tap({timeout:3000})
 await p.waitForFunction(()=>qa.state().yard.locals.lesson===3)
 await action.tap()
 await p.waitForFunction(()=>qa.state().yard.locals.lesson===4)
 assert.match(await p.locator('body').innerText(),/dyplom/i)
 console.log('coach lesson OK')
} catch(e){
 console.log(await p.evaluate(()=>{const {x,z,walkTarget,yard}=qa.state();return {x,z,walkTarget,lesson:yard.locals.lesson,action:document.querySelector('#keyKeyE').textContent}}))
 await p.screenshot({path:'../../work/coachIssue.png'});throw e
} finally{await browser.close();await server.close()}
