import {chromium} from 'playwright-core'
import {preview} from 'vite'
const server=await preview({preview:{port:4224,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(let i=0;i<Number(process.argv[2]||1);i++){
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
const c=await p.context().newCDPSession(p)
for(const reload of process.env.RELOAD_BOOT?[false,true]:[false]){
if(process.env.PROFILE_BOOT){await c.send('Profiler.enable');await c.send('Profiler.start')}
if(reload)await p.reload({waitUntil:'domcontentloaded'})
else await p.goto('http://127.0.0.1:4224/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
console.log(reload?'reload':'fresh',i+1,await p.evaluate(()=>qa.state().backend))
console.log(await p.evaluate(()=>performance.getEntriesByType('mark').filter(e=>/boot-|game-ready|pitch-|sector-/.test(e.name)).map(e=>[e.name,Math.round(e.startTime)])))
if(process.env.PROFILE_BOOT){
 const {profile}=await c.send('Profiler.stop')
 const counts={}
 for(const n of profile.nodes){
  const k=(n.callFrame.functionName||'(anonymous)')+' '+n.callFrame.lineNumber
  counts[k]=(counts[k]||0)+n.hitCount
 }
 console.log(Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,20))
}
}
await p.close()
}
}finally{await browser.close();await server.close()}
