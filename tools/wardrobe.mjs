import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4194,strictPort:true,host:'127.0.0.1'}})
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
 await p.goto((process.argv[2]||'http://127.0.0.1:4194')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const press=id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click()
 await press('dress')
 for(let i=0;i<4;i++){
  await p.waitForTimeout(500)
  await shot('look'+i)
  if(i<3)await press('nextLook')
 }
 await p.mouse.move(160,280)
 await p.mouse.down()
 await p.mouse.move(320,280,{steps:5})
 await p.mouse.up()
 await shot('rotated')
 await press('wear')
 await p.reload({waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined)
 assert.equal(await p.evaluate(()=>qa.state().outfit),3)
 await press('dress');await press('nextLook');await press('cancelLook')
 assert.equal(await p.evaluate(()=>qa.state().outfit),3)
 await press('go');await hit('KeyV');await p.waitForTimeout(750);await shot('denim')
 await warp(-6,5.3);for(let i=0;i<4;i++)await hit('KeyV');await p.waitForTimeout(400);await shot('friend')
 await hit('Escape')
 await press('weather')
 await press('go')
 await warp(-42,12)
 await shot('rain')
 assert.deepEqual(errors,[]);console.log(mobile?'touch OK':'desktop OK')
 }catch(e){await shot('issue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
