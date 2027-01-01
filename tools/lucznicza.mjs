import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4191,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [false,true]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:660},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(13000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}
 const hit=async key=>mobile?p.locator('#key'+key).tap():p.keyboard.press(key)
 const shot=async n=>p.screenshot({path:'../../work/'+n+(mobile?'m':'d')+'.png'})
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

 await p.keyboard.press('Shift+v')
 await p.waitForFunction(()=>qa.state().mode===0)
 if(process.env.PEOPLE_ONLY==='1'){
  const tag=process.env.PEOPLE_BASE?'beforePeople':'people'
  for(const [name,x,z,yaw,pitch] of [
   ['Face',6,4.59,0,.01],['Jacket',6,5.25,0,-.18],['Hands',6.24,5.03,.04,-.59],
   ['Side',7.08,3.95,1.73,-.1],['Crowd',1,21,0,.04]
  ]){
   if(name==='Side'){
    // Take the profile before the neighbour turns towards the camera.
    await p.evaluate(async([x,z,a,pitch])=>{
     qa.warp(x,0,z,a)
     qa.look(pitch)
     await new Promise(resolve=>requestAnimationFrame(resolve))
    },[x,z,yaw,pitch])
    await shot(tag+name)
   }else await frame(tag+name,x,z,yaw,pitch)
   const {calls,triangles}=await p.evaluate(()=>qa.metrics())
   console.log(tag+name,calls,triangles)
   assert.ok(calls>0&&triangles>1000)
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(shaderErrors,[])
  await p.close()
  continue
 }
 if(process.env.LAWN_ONLY==='1'){
  for(const side of [-1,1]){
   const tag=(process.env.LAWN_BASE?'before':'')+(side<0?'West':'East')
   await frame(tag+'Rack',side*21.2,35.35,-side*1.35,-.32)
   await frame(tag+'Bench',side*24,33.6,side*2.08,-.42)
   await frame(tag+'Pitch',side*17,27.7,side*1.45,-.48)
   console.log(tag,await p.evaluate(()=>qa.metrics()))
  }
  await p.keyboard.press('Escape')
  await press('season');await press('season')
  await press('go')
  await frame('snowRack',-21.2,35.35,1.35,-.32)
  assert.equal(await p.evaluate(()=>qa.state().season),2)
  assert.deepEqual(errors,[])
  assert.deepEqual(shaderErrors,[])
  await p.close()
  continue
 }
 await frame('entry43',0,10.8,0,.19)
 assert.ok((await p.evaluate(()=>qa.metrics().triangles))>1000)
 await frame('threshold43',0,4.35,0,-.19)
 await frame('walk43',0,9.3,0,-.23)
 await frame('avenue43',0,10.8,1.21,.17)
 await frame('goal43',0,mobile?26:22,0,.14)
 await frame('bannerPitch',4.8,19,0,.8)
 await frame('bannerStreet',4.8,10.8,0,1.12)
 const corners=await p.evaluate(()=>[3.26,6.34].flatMap(x=>[19.895,21.44].map(y=>qa.project(x,y,1.714))))
 for(const [x,y,z] of corners)assert.ok(Math.abs(x)<1&&Math.abs(y)<1&&z>=-1&&z<=1,'Banner outside the pavement view')
 await p.evaluate(()=>{qa.warp(4.8,19.65,7.3,0);qa.look(-.1)})
 await p.waitForTimeout(500)
 await shot('bannerDetail')
 await frame('pavilion',-10,17,Math.PI/2,.04)
 await frame('birch43',-3.48,17.5,0,.68)
 await frame('treeUnder',-26,30,1.98,.93)
 await frame('treeFar',0,30,1.57,.14)
 await frame('treeLine',-21,32,1.63,.32)
 if(mobile&&process.env.TREE_ORBIT==='1'){
  // Camera samples around the goal birch, broad crown and tall roadside tree.
  // Warp between angles so the route does not depend on NPC movement.
  for(const [name,x,z,r] of [['goal',-3.48,12.42,3],['yard',-30,27,4],['road',-48,31,4]]){
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    await frame('orbit-'+name+i,x+Math.sin(a)*r,z+Math.cos(a)*r,a,.92)
    const {calls,triangles}=await p.evaluate(()=>qa.metrics())
    assert.ok(calls>0&&triangles>1000,'Empty tree view '+name+i)
   }
  }
 }
 await frame('row41',-17,10.8,.4,.18)
 await p.evaluate(()=>{document.querySelector('#hud').hidden=false})
 await warp(4.45,13.4)
 await hit('KeyE')
 await p.waitForFunction(()=>qa.state().sitting,null,{timeout:3500})
 await hit('KeyE')
 await p.waitForFunction(()=>!qa.state().sitting,null,{timeout:3500})
 await warp(0,1.48)
 assert.equal(await p.evaluate(()=>qa.state().open),false)
 await hit('KeyE')
 await p.waitForFunction(()=>qa.state().open,null,{timeout:3500})
 assert.deepEqual(errors,[])
 assert.deepEqual(shaderErrors,[])
 console.log('Łucznicza',mobile?'mobile':'desktop',await p.evaluate(()=>qa.metrics()))
 await p.close()
}
}finally{await browser.close();await server?.close()}
