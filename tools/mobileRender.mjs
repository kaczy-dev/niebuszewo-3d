import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4189,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{

 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(13000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}

 const shot=async n=>p.screenshot({path:'../../work/'+n+'m.png'})
 try{
 p.setDefaultNavigationTimeout(60000)
 await p.goto((process.argv[2]||'http://127.0.0.1:4189')+'/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})

 const shaderErrors=[]
 p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))shaderErrors.push(m.text())})

 await p.locator('#go').tap()
 for(const [name,x,z,yaw,pitch] of [['facade',2,9,.7,.36],['courts',-17,7,-2.62,-.06],['trees',-21,32,1.63,.32],['neighbour',6,5.25,0,-.18],['players',-9,33,1.57,-.09]]){
  await warp(x,z,yaw)
  const result=await p.evaluate(async pitch=>{
   qa.look(pitch)
   const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   for(let i=0;i<4;i++)await frame()
   const start=performance.now()
   let calls=0,triangles=0
   for(let i=0;i<18;i++){
    await frame()
    const sample=qa.metrics()
    calls+=sample.calls;triangles+=sample.triangles
   }
   return {ms:Math.round((performance.now()-start)/18),calls:Math.round(calls/18),triangles:Math.round(triangles/18)}
  },pitch)
  console.log(name,result)
  if(['trees','neighbour','players'].includes(name)){
   await p.evaluate(()=>document.querySelector('#hud').hidden=true)
   await shot('profile-'+name)
  }
  assert.ok(result.calls>0&&result.triangles>0,'Missing render counters')
 }
 // Same position at the sideline, 36 camera headings with both shadow phases.
 const sweep=await p.evaluate(async()=>{
  let calls=0,triangles=0,peak=0
  for(let i=0;i<36;i++){
   qa.warp(-17,0,7,i*Math.PI/18)
   for(let j=0;j<2;j++){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const sample=qa.metrics()
    calls+=sample.calls;triangles+=sample.triangles
    peak=Math.max(peak,sample.triangles)
   }
  }
  return {calls:Math.round(calls/72),triangles:Math.round(triangles/72),peak}
 })
 console.log('360°',sweep)
 await warp(-33,11,Math.PI/2)
 await p.evaluate(()=>qa.look(-.24))
 await p.waitForTimeout(350)
 await shot('profile-car')
 await warp(-67,23,Math.PI/2)
 await p.evaluate(()=>qa.look(.46))
 await p.waitForTimeout(350)
 await shot('profile-block')
 assert.deepEqual(shaderErrors,[])
 assert.deepEqual(errors,[]);console.log('mobile render OK')
 }catch(e){await shot('estateIssue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}finally{await browser.close();await server?.close()}
