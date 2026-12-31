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
 const shaderErrors=[]
 p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))shaderErrors.push(m.text())})
 const frame=async (name,x,z,yaw,pitch)=>{
  await warp(x,z,yaw)
  await p.evaluate(angle=>{qa.look(angle);document.querySelector('#hud').hidden=true},pitch)
  await p.waitForTimeout(500)
  await shot(name)
 }
 await press('go')
 for(const [x,z,minY] of [[48,-9,1.825],[56,-14,2.345]]){
  await warp(x,z)
  await p.waitForFunction(()=>qa.state().ground)
  assert.ok(await p.evaluate(y=>qa.state().y>=y,minY),'Spawn below slope')
 }
 await warp(56,6)
 await p.waitForFunction(()=>qa.state().ground)
 assert.ok((await p.evaluate(()=>qa.state().y))>=3.025,'Player inside the hill')
 await warp(0,29)
 await p.waitForFunction(()=>qa.state().ground)
 assert.ok((await p.evaluate(()=>qa.state().modelY))>=.014,'Player below pitch')
 await frame('benchWear',-17.5,29,1.04,-.48)
 await frame('rackWear',23.5,35,-1.31,-.42)
 await frame('road',-119,57,0,-.076)
 const road=await p.evaluate(()=>{const {streetHeight,modelY}=qa.state();return {streetHeight,modelY}})
 console.log('road',road)
 assert.ok(road.streetHeight>0&&road.modelY>=road.streetHeight)
 await warp(-119,61)
 await p.waitForFunction(()=>qa.state().ground)
 assert.ok(await p.evaluate(()=>qa.state().streetHeight>.048&&qa.state().modelY>=qa.state().streetHeight),'OSM road height')
 await p.keyboard.down('w')
 try{
  const result=await p.evaluate(async()=>{
   let worst=Infinity,steps=0
   for(let i=0;i<35;i++){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    if(!qa.state().ground)continue
    for(const {heel,toe} of qa.soles())worst=Math.min(worst,heel,toe)
    steps++
   }
   return {worst,steps}
  })
  console.log('sole clearance',result)
  assert.ok(result.steps>10&&result.worst>=-.01,'Sole sank into road')
 }finally{await p.keyboard.up('w')}
 await warp(56,4,Math.PI)
 await p.waitForFunction(()=>qa.state().ground)
 await p.keyboard.down('w')
 try{
  const descent=await p.evaluate(async()=>{
   const start=qa.state()
   let airborne=0
   for(let i=0;i<80;i++){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const {ground,y,z}=qa.state()
    if(!ground)airborne++
    if(z>start.z+2)return {airborne,drop:start.y-y}
   }
   return null
  })
  console.log('hill descent',descent)
  assert.ok(descent&&descent.airborne===0&&descent.drop>.15)
 }finally{await p.keyboard.up('w')}
 await frame('drain',-119,57.6,0,-.52)
 await frame('walk',-31,3,-Math.PI/2,-.08)
 await p.keyboard.down('KeyW')
 await p.waitForFunction(()=>qa.state().x>-29)
 await p.keyboard.up('KeyW')
 await shot('walk2')
 await p.keyboard.press('Escape')
 await press('season');await press('season')
 await press('go')
 await frame('snow',-119,57,0,-.076)
 assert.deepEqual(shaderErrors,[])
 assert.deepEqual(errors,[]);console.log(mobile?'touch OK':'desktop OK')
 }catch(e){await shot('issue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
