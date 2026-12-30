import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4191,strictPort:true,host:'127.0.0.1'}})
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
 await p.goto((process.argv[2]||'http://127.0.0.1:4191')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const press=id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click()
 await press('go')
 await warp(7.7,7)
 await p.keyboard.down('ArrowUp');await p.waitForTimeout(335);await p.keyboard.up('ArrowUp')
 await p.locator('#voices').getByText(/Pani Ela/).waitFor({timeout:20000})
 await shot('window')
 await hit('KeyE')
 await p.locator('#voices').getByText(/wychowany/).waitFor()
 await p.waitForFunction(()=>qa.state().yard.stage==='chase',null,{timeout:20000})
 await warp(-3.6,11.8);await shot('pursuit')
 const follow=role=>p.evaluate(role=>{
  const [x,y,z]=qa.state().yard[role]
  qa.warp(x+1.25,y,z+.45,Math.PI/2)
 },role)
 await follow('runner');await hit('KeyE')
 assert.equal(await p.evaluate(()=>qa.state().yard.stage),'return')
 await follow('senior');await hit('KeyE')
 assert.equal(await p.evaluate(()=>qa.state().yard.stage),'done')
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.osiedle96).cash),25)
 assert.deepEqual(errors,[]);console.log(mobile?'touch OK':'desktop OK')
 }catch(e){await shot('issue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
