import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'

const server=process.argv[2]?null:await preview({preview:{port:4198,strictPort:true,host:'127.0.0.1'}})
const base=process.argv[2]||'http://127.0.0.1:4198'
let browser
try{
 browser=await chromium.launch({
  executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless:true,args:['--enable-unsafe-swiftshader']
 })
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 page.setDefaultTimeout(60000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{
  if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))errors.push(m.text())
 })
 const visit=path=>page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'})
 const shot=name=>page.screenshot({path:'../../work/'+name+'.png'})
 try{
  await visit('/?gl=1')
  await page.locator('#go:enabled').tap()
  await page.locator('.cityMini').waitFor()
  assert.equal(await page.locator('iframe').count(),0)
  await shot('unified')
  console.log('Started',await page.locator('#hud').getAttribute('data-coords'))
  page.setDefaultTimeout(15000)
  for(const [open,close] of [['.cityMini','.cityClose'],['#tune','.radio-close']]){
   await page.locator(open).tap()
   if(open==='.cityMini')await page.locator('.cityGoal').tap()
   await page.locator(close).tap()
   await page.locator(close).waitFor({state:'hidden'})
  }
  for(const name of ['Wały Chrobrego','Łucznicza 43']){
   await page.locator('#find').tap()
   await page.locator('#places button').filter({hasText:name}).first().tap()
   await page.waitForFunction(far=>Math.abs(parseFloat(document.querySelector('#hud').dataset.coords))>2000===far,name==='Wały Chrobrego')
   await page.locator('.cityMini').waitFor()
   console.log(name,await page.locator('#hud').getAttribute('data-coords'))
   await shot(name==='Łucznicza 43'?'home':'walyNew')
  }
  await page.locator('#find').tap()
  await page.getByRole('button',{name:'ANKA',exact:true}).tap()
  await page.waitForFunction(()=>document.querySelector('#hud').dataset.coords==='22.0,15.5')
  await page.waitForTimeout(500)
  await shot('anka')
  for(const [name,x] of [['Łucznicza 31',-57.85],['Łucznicza 33',-61.45],['Łucznicza 35',-64.45],['Łucznicza 41',-21.75],['Łucznicza 39',-42.55],['Łucznicza 37',-68.95],['SP 35 · brama',187.7],['Boisko 3×3',306]]){
   await page.locator('#find').tap()
   await page.getByRole('button',{name,exact:true}).tap()
   await page.waitForFunction(x=>Math.abs(parseFloat(document.querySelector('#hud').dataset.coords)-x)<.8,x)
   await page.locator('.cityMini').waitFor()
   console.log(name,await page.locator('#hud').getAttribute('data-coords'))
   if(x<0){
    if(name==='Łucznicza 39'){await page.waitForTimeout(600);await shot('door39')}
    await page.keyboard.press('e')
    await page.waitForFunction(()=>document.querySelector('#place')?.textContent?.includes('PARTER'))
    await page.keyboard.press('e')
    await page.waitForFunction(x=>Math.abs(parseFloat(document.querySelector('#hud').dataset.coords)-x)<.8,x)
   }
  }
  await shot('pitchOSM')
  await page.keyboard.press('e')
  await page.locator('#score').waitFor()
  await page.waitForTimeout(900)
  await shot('matchOSM')
  await visit('/?gl=1&qa=1')
  await page.locator('#go:enabled').tap({timeout:60000})
  await page.evaluate(()=>window.qa.warp(18.35,0,30,0))
  await page.getByRole('button',{name:'Sąsiad',exact:true}).tap()
  await shot('social')
  await page.locator('#quest nav button').filter({hasText:/Pomóż/i}).tap()
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('osiedle96')))
  assert.equal(saved.rep,2)
  await page.locator('#quest .close').tap()
  await page.locator('#tune').tap()
  await page.locator('.radio-dj').tap()
  assert.match(await page.locator('.radio-report').innerText(),/Radio Balkon/)
  console.log('Social actions and reputation radio OK')
  assert.deepEqual(errors,[])
 }catch(error){
  await shot('cityIssue').catch(()=>{})
  console.log(await page.locator('body').innerText().catch(()=>''))
  throw error
 }
}finally{
 await browser?.close()
 await server?.close()
}
