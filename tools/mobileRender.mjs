import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4189,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
const device={viewport:{width:390,height:844},hasTouch:true,isMobile:true}
const url=(process.argv[2]||'http://127.0.0.1:4189')+'/?qa=1&gl=1&profile=1'

// BOOT_BENCH=1 node tools/mobileRender.mjs [base URL]
// Cold = fresh HTTP cache/storage in a new browser context, not a cold OS
// or graphics driver. Revisit in a new tab of the same context for warm.
async function benchmark(){
 const samples={cold:[],warm:[]}
 for(let run=1;run<=5;run++){
  const context=await browser.newContext(device)
  try{
   for(const kind of ['cold','warm']){
    const p=await context.newPage()
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))errors.push(m.text())})
    await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000})
    await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
    await p.evaluate(()=>document.querySelector('#go').addEventListener('click',()=>{
     qa.clear()
     performance.mark('bench-click')
     requestAnimationFrame(()=>performance.mark('bench-raf'))
    },{capture:true,once:true}))
    await p.locator('#go').tap()
    await p.waitForFunction(()=>qa.state().frames.length>=12&&performance.getEntriesByName('bench-raf').length>0)
    const result=await p.evaluate(()=>{
     const mark=name=>performance.getEntriesByName(name,'mark')[0].startTime
     const phases=['boot-init','boot-engines','boot-estate','boot-sector','boot-scene','boot-shaders','game-ready']
     const frames=qa.state().frames.slice(0,12)
     const resources=performance.getEntriesByType('resource').filter(r=>r.responseEnd<=mark('game-ready'))
     const metrics={
      ready:Math.round(mark('game-ready')),
      clickToRaf:Math.round(mark('bench-raf')-mark('bench-click')),
      peak12:Math.round(Math.max(...frames)),
      transferKiB:Math.round(resources.reduce((n,r)=>n+r.transferSize,0)/1024)
     }
     for(const [i,key] of ['init','engines','estate','sector','scene','shaders','finalDraw'].entries())
      metrics[key]=Math.round(mark(phases[i])-(i?mark(phases[i-1]):0))
     return {metrics,first12:frames.map(Math.round)}
    })
    assert.deepEqual(errors,[])
    assert.ok(Object.values(result.metrics).every(Number.isFinite))
    samples[kind].push(result.metrics)
    console.log('boot sample',JSON.stringify({run,kind,...result}))
    await p.close()
   }
  }finally{await context.close()}
 }
 for(const [kind,rows] of Object.entries(samples)){
  const median=Object.fromEntries(Object.keys(rows[0]).map(k=>[k,rows.map(r=>r[k]).sort((a,b)=>a-b)[2]]))
  console.log('boot summary',JSON.stringify({kind,runs:rows.length,median,worstPeak12:Math.max(...rows.map(r=>r.peak12))}))
 }
}
try{
 if(process.env.BOOT_BENCH==='1')await benchmark()
 else if(process.env.TREE_BENCH==='1'){
  // One fresh browser context per trial. Keep the same route as the full test.
  const peaks={trees:[],returnTrees:[]}
  for(let i=1;i<=5;i++){
   console.log('trial',i)
   await mobileRender(peaks)
  }
  for(const [view,values] of Object.entries(peaks)){
   assert.equal(values.length,5)
   const median=[...values].sort((a,b)=>a-b)[2]
   console.log('tree summary',JSON.stringify({view,values,median,withinBudget:median<=33.3&&Math.max(...values)<=50}))
  }
 }else await mobileRender()
}finally{await browser.close();await server?.close()}

async function mobileRender(peaks){
 const p=await browser.newPage(device)
 p.setDefaultTimeout(13000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const warp=async(x,z,yaw=0)=>{await p.evaluate(([x,z,a])=>window.qa.warp(x,0,z,a),[x,z,yaw]);await p.waitForTimeout(340)}

 const shot=async n=>p.screenshot({path:'../../work/'+n+'m.png'})
 try{
 p.setDefaultNavigationTimeout(60000)
 if(process.env.TRACE_GL)await p.addInitScript(()=>{
  const gl=WebGL2RenderingContext.prototype
  for(const name of ['getProgramParameter','texImage2D','texSubImage2D','bufferData']){
   const original=gl[name]
   gl[name]=function(...args){
    const start=performance.now(),out=original.apply(this,args)
    if(window.qa&&performance.now()-start>8)console.log('frame-ms GL',name,Math.round(performance.now()-start))
    return out
   }
  }
 })
 p.on('console',m=>{if(m.text().startsWith('frame-ms'))console.log(m.text())})
 await p.goto(url,{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})

 if(server){
  const boot=await p.evaluate(()=>({
   wasm:performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.wasm')).map(r=>r.initiatorType),
   marks:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('boot-')).map(m=>[m.name,Math.round(m.startTime)])
  }))
  console.log('boot',boot)
  assert.deepEqual(boot.wasm,['link'],'Rapier should reuse the single preloaded binary')
 }

 const shaderErrors=[]
 p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))shaderErrors.push(m.text())})

 await p.evaluate(()=>document.querySelector('#go').addEventListener('click',()=>{
  const start=performance.now()
  requestAnimationFrame(()=>console.log('frame-ms click-to-raf',Math.round(performance.now()-start)))
 },{capture:true,once:true}))
 if(process.env.MENU_DELAY)await p.waitForTimeout(Number(process.env.MENU_DELAY))
 if(process.env.TRACE_GL)await p.evaluate(()=>{
  new PerformanceObserver(entries=>{
   for(const e of entries.getEntries())console.log('frame-ms browser',Math.round(e.duration),Math.round(e.renderStart-e.startTime),JSON.stringify(e.scripts.map(s=>[s.invoker,Math.round(s.duration)])))
  }).observe({type:'long-animation-frame'})
 })
 const bootProfile=process.env.TRACE_GL?await p.context().newCDPSession(p):null
 if(bootProfile){await bootProfile.send('Profiler.enable');await bootProfile.send('Profiler.start')}
 const timeline=process.env.TRACE_START?await p.context().newCDPSession(p):null
 const events=[]
 if(timeline){
  timeline.on('Tracing.dataCollected',({value})=>events.push(...value))
  await timeline.send('Tracing.start',{categories:'devtools.timeline,gpu,v8,blink.user_timing,renderer.scheduler,cc,toplevel'})
 }
 if(process.env.AUTO_START)await p.evaluate(()=>qa.run())
 else await p.locator('#go').tap()
 await p.waitForFunction(()=>qa.state().frames.length>=12)
 if(timeline){
  const done=new Promise(resolve=>timeline.once('Tracing.tracingComplete',resolve))
  await timeline.send('Tracing.end')
  await done
  const threads=new Map(events.filter(e=>e.name==='thread_name').map(e=>[e.tid,e.args.name]))
  const longest=new Map()
  for(const e of events)if(e.dur>8000){
   const key=(threads.get(e.tid)||e.tid)+' '+e.name
   longest.set(key,Math.max(longest.get(key)||0,Math.round(e.dur/1000)))
  }
  console.log([...longest].sort((a,b)=>b[1]-a[1]).slice(0,22))
 }
 if(bootProfile){
  const {profile}=await bootProfile.send('Profiler.stop')
  console.log(profile.nodes.sort((a,b)=>b.hitCount-a.hitCount).slice(0,10).map(n=>[n.callFrame.functionName,n.hitCount,n.callFrame.lineNumber,n.callFrame.columnNumber]))
 }
 console.log('startup',await p.evaluate(()=>({ready:Math.round(performance.getEntriesByName('game-ready')[0]?.startTime||0),first:qa.state().frames.slice(0,12).map(Math.round),song:qa.music()})))
 if(process.env.BOOT_ONLY){
  assert.deepEqual(errors,[])
  assert.deepEqual(shaderErrors,[])
 }else{
 for(const [name,x,z,yaw,pitch] of [['facade',2,9,.7,.36],['courts',-17,7,-2.62,-.06],['trees',-21,32,1.63,.32],['neighbour',6,5.25,0,-.18],['players',3,43,0,-.09],['returnCourts',-17,7,-2.62,-.06],['returnTrees',-21,32,1.63,.32]]){
  const {firstPeak,peakFrame}=await p.evaluate(async ([x,z,yaw,pitch])=>{
   const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   await next()
   let last=performance.now(),peak=0
   let peakFrame=0
   qa.warp(x,0,z,yaw);qa.look(pitch)
   for(let i=0;i<20;i++){
    await next()
    const now=performance.now()
    if(now-last>peak){peak=now-last;peakFrame=i}
    last=now
   }
   return {firstPeak:Math.round(peak*100)/100,peakFrame}
  },[x,z,yaw,pitch])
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
  console.log(name,{firstPeak,peakFrame,...result})
  if(peaks){
   peaks[name]?.push(firstPeak)
   assert.ok(result.calls>0&&result.triangles>0)
   if(name==='returnTrees'){
    assert.deepEqual(errors,[])
    assert.deepEqual(shaderErrors,[])
    await p.close()
    return
   }
   continue
  }
  if(['trees','neighbour','players'].includes(name)){
   await p.evaluate(()=>document.querySelector('#hud').hidden=true)
   await shot('profile-'+name)
  }
  await p.evaluate(()=>document.querySelector('#hud').hidden=false)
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
 // Walk along the pavement in fixed-step simulation. Discard warmup frames.
 await warp(-18,11,Math.PI)
 await p.keyboard.down('w')
 try{
  await p.waitForFunction(()=>qa.state().speed>3.5)
  const walk=await p.evaluate(async()=>{
   const start=qa.state().z
   let calls=0,total=0,peak=0
   const frameTimes=[]
   let previous=performance.now()
   for(let i=0;i<120;i++){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const now=performance.now()
    frameTimes.push(now-previous);previous=now
    const sample=qa.metrics()
    calls+=sample.calls;total+=sample.triangles
    peak=Math.max(peak,sample.triangles)
   }
   frameTimes.sort((a,b)=>a-b)
   return {metres:+(qa.state().z-start).toFixed(2),p95:Math.round(frameTimes[113]),worst:Math.round(frameTimes[119]),over50ms:frameTimes.filter(t=>t>50).length,calls:Math.round(calls/120),triangles:Math.round(total/120),peak}
  })
  console.log('walk',walk)
  assert.ok(walk.metres>1,'Player blocked on pavement')
  await shot('profile-walk')
 }finally{await p.keyboard.up('w')}
 // Stream a neighbouring area while recording the cost of the transition.
 const profiler=process.env.PROFILE?await p.context().newCDPSession(p):null
 if(profiler){await profiler.send('Profiler.enable');await profiler.send('Profiler.start')}
 const streaming=await p.evaluate(async()=>{
  for(let i=0;i<8;i++)await new Promise(resolve=>requestAnimationFrame(resolve))
  const delta=[],sectors=[]
  let prev=performance.now()
  for(const x of [-180,0,-180,0]){
   const start=delta.length
   qa.warp(x,0,9,0)
   for(let i=0;i<90;i++){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const now=performance.now()
    delta.push(now-prev);prev=now
   }
   const times=delta.slice(start)
   sectors.push({...qa.stream(),peak:Math.round(Math.max(...times)),frame:times.indexOf(Math.max(...times))})
  }
  delta.sort((a,b)=>a-b)
  return {sectors,p95:Math.round(delta[Math.ceil(.95*delta.length)-1]),worst:Math.round(delta.at(-1)),over50ms:delta.filter(t=>t>50).length}
 })
 console.log('streaming',streaming)
 if(profiler){
  const {profile}=await profiler.send('Profiler.stop')
  const nodes=new Map(profile.nodes.map(n=>[n.id,n.callFrame]))
  let t=0
  const bins=[]
  profile.samples.forEach((id,i)=>{
   const ms=profile.timeDeltas[i]/1000
   t+=ms
   const bin=bins[Math.floor(t/100)]??={}
   const f=nodes.get(id),key=f.functionName+':'+f.lineNumber+':'+f.columnNumber
   bin[key]=(bin[key]||0)+ms
  })
  bins.forEach((b,i)=>{const a=Object.entries(b).filter(([k])=>!k.startsWith('(idle)')).sort((a,b)=>b[1]-a[1]);if(a[0]?.[1]>15) console.log(i,a.slice(0,3))})
 }
 assert.ok(streaming.sectors.every(s=>!s.busy),'Unfinished map transition')
 assert.equal(streaming.sectors.at(-1).builds,streaming.sectors[0].builds)
 assert.ok(streaming.sectors.at(-1).reuses-streaming.sectors[0].reuses>=3,'Return trips rebuilt cached geometry')
 await warp(4.8,7.3,0)
 await p.evaluate(()=>{qa.warp(4.8,19.65,7.3,0);qa.look(-.1);document.querySelector('#hud').hidden=true})
 await p.waitForTimeout(500)
 await shot('profile-fiszu')
 await p.evaluate(()=>{qa.warp(8,20.1,4.6,0);qa.look(-.055)})
 await p.waitForTimeout(500)
 await shot('pierzyna')
 assert.ok(await p.evaluate(()=>!qa.music().paused&&qa.music().windowLevel>.9))
 await p.keyboard.press('Escape')
 await p.locator('#help').tap()
 assert.equal(await p.locator('#voiceAudio').isChecked(),true)
 await p.locator('#backgroundAudio').uncheck()
 await p.locator('#back').tap()
 await p.locator('#go').tap()
 await p.waitForFunction(()=>qa.music().paused)
 const quiet=await p.evaluate(()=>qa.music())
 assert.ok(quiet.paused&&quiet.windowLevel===0,'Window music must stop when ambience is disabled')
 await p.keyboard.press('Escape')
 await p.locator('#help').tap()
 await p.locator('#backgroundAudio').check()
 await p.locator('#back').tap()
 await p.locator('#go').tap()
 await p.waitForFunction(()=>qa.music().time>0&&qa.music().windowLevel>.9)
 const stereo=await p.evaluate(()=>qa.music())
 assert.ok(stereo.spatial&&!stereo.paused&&stereo.time>0&&stereo.windowLevel>.9)
 await p.keyboard.press('m')
 await p.waitForFunction(()=>qa.music().paused)
 await p.keyboard.press('m')
 await p.waitForFunction(()=>!qa.music().paused)
 await p.evaluate(()=>{qa.warp(8,0,20,0);qa.look(.79)})
 await p.waitForTimeout(400)
 await shot('pierzyna-street')
 const street=await p.evaluate(()=>qa.music())
 assert.ok(street.windowLevel>0&&street.windowLevel<stereo.windowLevel)
 await warp(3.2,6.2,.56)
 await p.evaluate(()=>qa.look(.09))
 await p.waitForTimeout(350)
 await shot('profile-entry43')
 await warp(-46,11,Math.PI/2)
 await p.evaluate(()=>qa.look(-.24))
 await p.waitForTimeout(350)
 await shot('profile-car')
 await warp(-67,23,Math.PI/2)
 await p.evaluate(()=>qa.look(.46))
 await p.waitForTimeout(350)
 await shot('profile-block')
 // Measure new builds separately from reversals between cached sectors.
 const fresh=await p.evaluate(async()=>{
  const samples=[]
  for(const x of [165,330,495]){
   const before=qa.stream().builds
   let last=performance.now(),peak=0,slow=0,settled=0
   qa.warp(x,0,9,0)
   for(let i=0;i<240&&settled<20;i++){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const now=performance.now(),ms=now-last
    peak=Math.max(peak,ms);last=now
    if(ms>50)slow++
    const state=qa.stream()
    if(!state.busy&&state.builds>before&&Math.abs(state.cz-x-.2)<4)settled++
    else settled=0
   }
   samples.push({x,peak:Math.round(peak),slow,settled})
  }
  return samples
 })
 console.log('fresh sectors',fresh)
 assert.ok(fresh.every(s=>s.settled===20),'New sectors did not settle')
 assert.deepEqual(shaderErrors,[])
 assert.deepEqual(errors,[]);console.log('mobile render OK')
 }
 }catch(e){await shot('estateIssue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
