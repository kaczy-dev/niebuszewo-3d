import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4197,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [true,false]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:660},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(13000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}
 const hit=async key=>mobile?p.locator('#key'+key).tap():p.keyboard.press(key)
 const shot=async n=>p.screenshot({path:'../../work/'+n+(mobile?'m':'d')+'.png'})
 try{
 p.setDefaultNavigationTimeout(60000)
 await p.addInitScript(()=>{
  // The silence checks below exercise the saved opt-out, not the game default.
  localStorage.setItem('voices96','off')
  window.spoken=[]
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
   getVoices:()=>[{lang:'pl-PL',localService:true}],
   speak:message=>spoken.push(message.text),cancel:()=>{}
  }})
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class {
   constructor(text){this.text=text}
  }})
 })
 await p.goto((process.argv[2]||'http://127.0.0.1:4197')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const press=id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click()
 const shaderErrors=[]
 p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))shaderErrors.push(m.text())})
 const click=locator=>mobile?locator.tap():locator.click()
 await press('go')
 await p.waitForFunction(()=>!qa.music().paused)
 if(mobile)await press('tune');else await p.keyboard.press('KeyT')
 await click(p.locator('.radio-dj'))
 assert.ok((await p.locator('.radio-report').innerText()).length>5)
 assert.deepEqual(await p.evaluate(()=>spoken),[])
 await click(p.locator('.radio-off'))
 await click(p.locator('.radio-close'))
 const locals=()=>p.evaluate(()=>qa.state().yard.locals)
 const approach=async (i,d=1.65)=>{
  const [,x,z]=(await locals()).goals[i]
  await warp(x,z+d)
  await p.evaluate(()=>qa.look(-.24))
  await p.waitForTimeout(500)
 }
 await warp(-18,37)
 await p.waitForFunction(()=>qa.state().ground)
 const menus=async()=>mobile?hit('KeyE'):hit('KeyZ')
 await menus()
 await click(p.getByText('Tryb filmowy',{exact:true}))
 await p.waitForFunction(()=>qa.state().film)
 await menus()
 await click(p.getByText('Pomachaj',{exact:true}))
 await p.waitForFunction(()=>qa.state().gesture===1)
 await p.waitForTimeout(330)
 await shot('greeting')
 await p.waitForFunction(()=>qa.state().gesture===0)
 await menus()
 await click(p.getByText('Tańcz',{exact:true}))
 await p.waitForFunction(()=>qa.state().gesture===2)
 await p.waitForTimeout(650)
 await shot('dance')
 await p.keyboard.down('KeyW')
 await p.waitForFunction(()=>qa.state().gesture===0)
 await p.keyboard.up('KeyW')
 await p.keyboard.press('Digit1')
 await approach(3)
 await p.waitForFunction(()=>qa.state().yard.locals.stored)
 await p.waitForTimeout(520)
 await hit('KeyE')
 await p.locator('#voices').getByText(/Bruno/).waitFor()
 await shot('bruno')
 await approach(2)
 await p.waitForFunction(()=>!qa.state().yard.locals.stored)
 await hit('KeyE')
 await p.locator('#voices').getByText(/Matan/).waitFor()
 await shot('matan')
 await p.evaluate(()=>qa.warp(0,11.52,-2.79,Math.PI))
 await p.waitForFunction(()=>qa.state().yard.locals.floor)
 await hit('KeyE')
 await p.locator('#voices').getByText(/Pić, jebać i nikogo się nie bać/).waitFor()
 await shot('leon')
 await approach(0,4)
 await p.waitForFunction(()=>!qa.state().yard.locals.floor)
 const [,x,z]=(await locals()).goals[0]
 await warp(x,z+1.6)
 await hit('KeyE')
 await p.locator('#voices').getByText(/Mazanowa/).waitFor()
 await shot('maz')
 await warp(-100,45.55)
 await hit('KeyE')
 await click(p.getByText('Weź kasetę',{exact:true}))
 await warp(-24,18.75,Math.PI)
 await hit('KeyE')
 await p.locator('#quest').getByText(/Uratowałeś/).waitFor()
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.osiedle96).cash),25)
 await click(p.locator('#quest .close'))
 await warp(-96,44.82)
 await hit('KeyE')
 await click(p.locator('#quest nav button').first())
 await p.locator('#payout').getByText(/Pudło|Para|Trójka/).waitFor()
 await shot('reels')
 await click(p.locator('#quest .close'))
 await warp(-104,44.82)
 await hit('KeyE')
 await p.evaluate(()=>{
  window.sequence=[]
  new MutationObserver(list=>{
   for(const entry of list)if(entry.target.classList.contains('flash'))sequence.push([...entry.target.parentElement.children].indexOf(entry.target))
  }).observe(document.querySelector('.pads'),{attributes:true,subtree:true})
 })
 await click(p.getByText('Start',{exact:true}))
 for(let length=2;length<=4;length++){
  await p.waitForFunction(()=>document.querySelector('#round')?.textContent?.startsWith('Powtórz'))
  const buttons=await p.evaluate(()=>sequence.splice(0))
  assert.equal(buttons.length,length)
  for(const i of buttons)await click(p.locator('.pads button').nth(i))
 }
 await p.getByText(/Trzy rundy/).waitFor()
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.osiedle96).xp[2]),1)
 assert.deepEqual(await p.evaluate(()=>spoken),[])
 assert.deepEqual(shaderErrors,[])
 assert.deepEqual(errors,[]);console.log(mobile?'neighbours touch OK':'neighbours desktop OK')
 }catch(e){await shot('neighboursIssue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
