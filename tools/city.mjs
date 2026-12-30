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
  for(const [name,x] of [['Łucznicza 31',-57.85],['Łucznicza 33',-61.45],['Łucznicza 35',-64.45],['Łucznicza 41',-21.75],['Łucznicza 39',-42.55],['Łucznicza 37',-68.95],['SP 35 · brama',187.7],['Boisko 3×3',0]]){
   await page.locator('#find').tap()
   await page.getByRole('button',{name,exact:true}).tap()
   await page.waitForFunction(x=>Math.abs(parseFloat(document.querySelector('#hud').dataset.coords)-x)<.8,x)
   await page.locator('.cityMini').waitFor()
   console.log(name,await page.locator('#hud').getAttribute('data-coords'))
   if(x<0){
    const street=await page.evaluate(()=>document.querySelector('#hud').dataset.coords.split(',').map(Number))
    if(name==='Łucznicza 39'){await page.waitForTimeout(600);await shot('door39')}
    await page.keyboard.press('e')
    await page.waitForFunction(()=>document.querySelector('#place')?.textContent?.includes('PARTER'))
    await page.waitForFunction(([x,z])=>{
     const [a,b]=document.querySelector('#hud').dataset.coords.split(',').map(Number)
     return Math.abs(Math.hypot(a-x,b-z)-3.2)<.3
    },street,{timeout:5000})
    await page.keyboard.press('e')
    await page.waitForFunction(([x,z])=>{
     const [a,b]=document.querySelector('#hud').dataset.coords.split(',').map(Number)
     return Math.hypot(a-x,b-z)<.4
    },street,{timeout:5000})
   }
  }
  await shot('pitchOSM')
  await page.keyboard.press('e')
  await page.locator('#score').waitFor()
  await page.waitForTimeout(900)
  await shot('matchOSM')
  await visit('/?gl=1&qa=1')
  await page.locator('#go:enabled').tap({timeout:60000})
  await page.getByRole('button',{name:'Gesty',exact:true}).tap()
  await page.getByText('Kapsle',{exact:true}).tap()
  const track=page.locator('#caps')
  await track.waitFor()
  const rect=await track.boundingBox()
  await shot('kapsle')
  for(const x of [74,119,167,211,253,296]){
   const y=105+43*Math.cos((x-30)*Math.PI/130)
   await page.touchscreen.tap(rect.x+rect.width*x/320,rect.y+rect.height*y/210)
   await page.waitForTimeout(420)
  }
  assert.match(await page.locator('#capStatus').innerText(),/Meta!/)
  await page.getByText('Wróć na osiedle',{exact:true}).tap()
  console.log('Touch bottle cap race OK')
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
  await page.locator('.radio-off').tap()
  await page.locator('.radio-close').tap()
  await page.evaluate(()=>{window.qa.warp(-22.5,0,34,Math.PI/2);window.qa.look(-.16)})
  await page.locator('#keyKeyE').filter({hasText:'Rudzik'}).tap()
  const stop=page.locator('#keyKeyE').filter({hasText:'Stop'})
  await stop.waitFor()
  await shot('rudzik')
  await stop.tap()
  await page.locator('#keyKeyE').filter({hasText:'Rudzik'}).waitFor()
  console.log('Rudzik touch timer OK')
  await page.evaluate(()=>window.qa.warp(24.6,0,34,-Math.PI/2))
  const action=page.locator('#keyKeyE')
  await action.filter({hasText:'Szatan'}).tap()
  assert.ok(await page.locator('#keyKeyY').isHidden())
  await page.evaluate(()=>window.qa.warp(25.6,0,35.65,-Math.PI/2))
  await action.filter({hasText:/kred/i}).tap()
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.osiedle96).cash),saved.cash+5)
  console.log('School chalk quest OK')
  await page.evaluate(()=>window.qa.warp(-9,0,1.7,0))
  await action.filter({hasText:'Graffiti'}).tap()
  const spray=page.locator('#spray')
  const mural=()=>spray.evaluate(c=>c.toDataURL())
  const original=await mural()
  await spray.tap()
  assert.ok(await mural()!==original)
  await page.getByText('Cofnij',{exact:true}).tap()
  assert.ok(await mural()===original)
  await page.getByText('Wyczyść',{exact:true}).tap()
  await page.locator('#tag').fill('NIEBO 96')
  await page.getByText('Napisz',{exact:true}).tap()
  const painted=await mural()
  await page.getByText('Zapisz na ścianie',{exact:true}).tap()
  assert.ok(await page.evaluate(()=>localStorage.mural96)===painted)
  console.log('Mural touch, undo and save OK')
  await page.locator('#find').tap()
  await page.getByRole('button',{name:'Pierzyna · 7 piętro'}).tap()
  await page.waitForFunction(()=>Math.abs(qa.state().z-20)<.2&&qa.state().pitch>.7)
  await page.waitForTimeout(500)
  await shot('pierzyna-view')
  await page.locator('#find').tap()
  await page.getByRole('button',{name:'Dach 43 · impreza'}).tap()
  await page.locator('#voices').filter({hasText:'Dawajcie na imprezę na dachu!'}).waitFor()
  await shot('roof-view')
  await page.evaluate(()=>{qa.warp(.84,34.8,7.3,0);qa.look(-.1)})
  await page.waitForTimeout(500)
  await shot('roof-close')
  console.log('Pierzyna and rooftop invitation OK')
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
