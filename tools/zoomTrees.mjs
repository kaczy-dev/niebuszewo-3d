import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4198,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 for(let i=0;i<3;i++){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto((process.argv[2]||'http://127.0.0.1:4198')+'/?qa=1&gl=1&profile=1',{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
  await p.locator('#go').tap()
  await p.keyboard.press('1')
  await p.waitForFunction(()=>qa.state().mode===0)
  const data=await p.evaluate(async()=>{
   const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   const canvas=document.querySelector('body > canvas')
   const measure=async(x,z,yaw,pitch,zoom)=>{
    await next()
    qa.warp(x,0,z,yaw);qa.look(pitch)
    // Record the camera cut separately. A relocation forces a shadow pass
    // unrelated to the pinch itself, even before the field of view changes.
    const cutStart=performance.now()
    if(zoom)for(let i=0;i<8;i++)await next()
    const cutMs=Math.round(performance.now()-cutStart)
    let previous=performance.now(),calls=0,triangles=0
    const frames=[]
    for(let n=0;n<(zoom?84:20);n++){
     if(zoom&&n%3===0&&(n<15||n>=42&&n<57))
      canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:n<15?-150:150,cancelable:true}))
     await next()
     const now=performance.now(),m=qa.metrics()
     frames.push(now-previous);previous=now
     calls=Math.max(calls,m.calls);triangles=Math.max(triangles,m.triangles)
     if(zoom&&n===36&&qa.state().fov>30)throw Error('Zoom did not reach target')
    }
    const peakFrame=frames.indexOf(Math.max(...frames))
    frames.sort((a,b)=>a-b)
    return {cutMs,peakFrame,peak:+frames.at(-1).toFixed(1),p95:+frames[Math.ceil(frames.length*.95)-1].toFixed(1),calls,triangles}
   }
   return {trees:await measure(-21,32,1.63,.32,false),zoom:await measure(0,27,0,.03,true),back:await measure(-21,32,1.63,.32,false)}
  })
  assert.deepEqual(errors,[])
  assert.ok(data.zoom.triangles>1000&&data.trees.triangles>1000)
  console.log(JSON.stringify(data))
  await p.close()
 }
}finally{await browser.close();await server?.close()}
