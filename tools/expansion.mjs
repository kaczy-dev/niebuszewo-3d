import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4199,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [true,false]){
 const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1100,height:660},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(13000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}
 const hit=async key=>mobile?p.locator('#key'+key).tap():p.keyboard.press(key)
 const shot=async n=>p.screenshot({path:'../../work/'+n+(mobile?'m':'d')+'.png'})
 try{
 await p.goto((process.argv[2]||'http://127.0.0.1:4199')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const state=()=>p.evaluate(()=>window.qa.state())
 const click=async text=>p.locator('#quest').getByText(text,{exact:true}).click()
 const close=()=>p.locator('#quest .close').click()
 await shot('menu')
 await p.locator('#go').click()
 for(const [x,z,title] of [[-25.6,1.8,'Łucznicza 37'],[12.8,1.8,'Łucznicza 41'],[8,-34.82,'Łucznicza 25'],[-126.82,45,'Osiedle 33']]){
  await warp(x,z);await hit('KeyE');assert.equal((await state()).address,title);await hit('KeyE');assert.ok(Math.abs((await state()).x-x)<.1)
 }
 await warp(-124.3,33,Math.PI/2);await shot('balcony');await hit('KeyE');await click('Balkon na Tarczowej');await click('Czynsz');await close()
 await warp(82,68,Math.PI);await shot('school')
 await warp(82,74,Math.PI);await hit('KeyE');await click('SP 35');await click('SP 35');await close()
 await warp(27,46,Math.PI);await hit('KeyE');await click('Ukradnij');await click('Oddaj batonik');await click('Kup · 2 zł');await close()
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.osiedle96).cash),18)
 await warp(-9,1.4);await hit('KeyE');await p.locator('#tag').fill('NIEBO');await click('Napisz');await click('Zapisz na ścianie')
 assert.ok(await p.evaluate(()=>localStorage.mural96.length>500))
 for(const [i,x,z] of [[1,4,2],[0,-42,4]]){
  await warp(x,z);await hit('KeyE');assert.equal((await state()).vehicle,i)
  await p.waitForFunction(i=>document.querySelector('#place').textContent.includes(i?'KuKirin':'Samochód'),i)
  await p.keyboard.down('w')
  await p.waitForFunction(({z,i})=>qa.state().z<z-(i?.7:3),{z,i})
  await shot('drive'+i)
  await p.keyboard.down('Space')
  await p.waitForFunction(()=>document.querySelector('#place').textContent.endsWith('· 0 km/h'))
  await p.keyboard.up('w');await p.keyboard.up('Space')
  await hit('KeyE');assert.equal((await state()).vehicle,-1)
 }
 await hit('Escape')
 for(let n=0;n<4;n++){
  if(n)await p.locator('#season').click()
  if(n===1||n===3)await p.locator('#weather').click()
  await p.locator('#event').click();assert.equal((await state()).season,n)
  if(n===2){
   await shot('winter');await p.waitForFunction(()=>!window.qa.state().event,null,{timeout:45000})
   assert.ok((await state()).z>=32)
  }else{
   const points=[[[-8,6],[-18,23],[-18,49],[0,56],[18,46],[18,10]],[[10,6],[23,19],[24,39],[31,49],[17,54]],[],[[-8,5],[-19,15],[-25,27],[-20,39],[-14,51]]]
   const route=points[n]
   for(const [i,[x,z]] of route.entries()){
    await warp(x,z)
    await p.waitForFunction(({step,count})=>step===count?!qa.state().event:
     document.querySelector('#action').textContent.includes(step+'/'+count),{step:i+1,count:route.length})
   }
   assert.ok(!(await state()).event)
  }
  await hit('Escape')
 }
 assert.deepEqual(errors,[]);console.log(mobile?'touch OK':'desktop OK')
 }catch(e){await shot('issue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
