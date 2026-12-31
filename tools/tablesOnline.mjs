import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4195,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const errors=[]
async function game(mobile){
 const page=await browser.newPage({viewport:{width:840,height:460},hasTouch:mobile,isMobile:mobile})
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.goto((process.argv[2]||'http://127.0.0.1:4195')+'/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 if(mobile){
  await page.locator('#dress').tap()
  await page.locator('#nextLook').tap()
  await page.locator('#wear').tap()
 }
 await page.locator('#room').click()
 return page
}
try{
 const host=await game(false),guest=await game(true)

 await host.locator('#host').click()
 try{await host.locator('#enter').waitFor()}catch(e){console.log(await host.locator('#online output').innerText());throw e}
 const code=await host.locator('#online input').inputValue()
 await guest.locator('#online input').fill(code);await guest.locator('#join').click()
 try{await guest.locator('#enter').waitFor()}catch(e){console.log(await guest.locator('#online output').innerText());throw e}

 for(const p of [host,guest]){await p.locator('#enter').click();p.setDefaultTimeout(16000)}
 for(const x of [4.6,-4.6,0]){
  for(const p of [host,guest]){
   await p.evaluate(()=>qa.run())
   await p.evaluate(x=>qa.warp(x,-8,x?-18.55:-20,0),x)
   await p.waitForTimeout(650)
   console.log('table',x,await p.evaluate(()=>[qa.state().slot,qa.state().y,document.querySelector('#keyKeyE')?.innerText]))
   await p.keyboard.press('KeyE')
   await p.locator('.table43').getByText('Graj online',{exact:true}).click()
   if(p===host)await p.getByText(/Czekasz na gracza/).waitFor()
  }
  await host.locator('.turn43').filter({hasText:'Twój ruch'}).waitFor()
  if(x>0){
   for(const sq of ['e2','e4'])await host.locator('[data-square='+sq+']').click()
  }else if(x<0){
   const b=host.locator('.hand43 button:enabled')
   if(await b.count())await b.first().click()
   else await host.getByText('Dobierz',{exact:true}).click()
  }else{
   await host.locator('.table43 canvas').evaluate(c=>c.dispatchEvent(new PointerEvent('pointerdown',{clientX:c.getBoundingClientRect().right-30,clientY:c.getBoundingClientRect().top+10})))
   await host.getByText('Uderz',{exact:true}).click()
  }
  await guest.locator('.turn43').filter({hasText:'Twój ruch'}).waitFor()
  if(x>0){
   for(const sq of ['e7','e5'])await guest.locator('[data-square='+sq+']').click()
   await host.locator('.turn43').filter({hasText:'Twój ruch'}).waitFor()
  }
  await host.locator('.fold43').click()
  await host.getByText('Potwierdź poddanie').click()
  await guest.getByText('Zaproponuj rewanż').click()
  await host.getByText('Przyjmij rewanż').click()
  await guest.locator('.turn43').filter({hasText:'Twój ruch'}).waitFor()
  await host.locator('.turn43').filter({hasText:'Ty · 2'}).waitFor()
  await host.getByText('Wstań',{exact:true}).click()
  await guest.getByText(/odszedł od stołu/).waitFor()
  await guest.getByText('Wstań',{exact:true}).click()
  console.log('Online OK',x)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await server?.close()}
