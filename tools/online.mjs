import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4195,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const errors=[]
async function game(mobile){
 const page=await browser.newPage({viewport:{width:840,height:460},hasTouch:mobile,isMobile:mobile})
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.goto((process.argv[2]||'http://127.0.0.1:4195')+'/?qa=1',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 if(mobile){
  await page.locator('#dress').tap()
  await page.locator('#nextLook').tap()
  await page.locator('#wear').tap()
 }
 await page.locator('#room').click()
 return page
}
try{
 const host=await game(false),guest=await game(true)
 await host.evaluate(()=>document.querySelector('#daylight').click())
 await host.locator('#host').click()
 await host.locator('#enter').waitFor()
 const code=await host.locator('#online input').inputValue()
 await guest.locator('#online input').fill(code);await guest.locator('#join').click()
 try{await guest.locator('#enter').waitFor()}catch(e){console.log(await guest.locator('#online output').innerText());throw e}
 await host.waitForFunction(()=>qa.state().clients.length===2)
 await host.waitForFunction(()=>qa.state().clients.some(([id,pose])=>id===1&&pose[7]===1))
 await guest.waitForFunction(()=>qa.state().period===1)
 console.log('Room joined, outfit and sunset received')
 await guest.addScriptTag({path:'node_modules/peerjs/dist/peerjs.min.js'})
 const slots=await guest.evaluate(async code=>{
  const result=[]
  window.testPeers=[]
  for(let i=0;i<4;i++){
   const value=await new Promise((ok,fail)=>{
    const peer=new Peer('qa-'+crypto.randomUUID(),{secure:true})
    testPeers.push(peer)
    const timeout=setTimeout(()=>fail(Error('peer timeout')),15000)
    peer.on('open',()=>{
     const c=peer.connect('niebo96-v5-'+code,{reliable:true,serialization:'json'})
     c.on('data',d=>{if(d.type==='welcome'||d.type==='full'){clearTimeout(timeout);ok(d.slot??d.type)}})
    })
   })
   result.push(value)
  }
  return result
 },code)
 assert.deepEqual(slots,[2,3,4,'full']);console.log('5/5, sixth rejected')
 await guest.evaluate(()=>testPeers.forEach(p=>p.destroy()))
 await host.waitForFunction(()=>qa.state().clients.length===2)
 await guest.locator('#enter').click()
 await host.evaluate(()=>{document.querySelector('#online').close();qa.run();qa.warp(-27,0,14)})
 await host.waitForFunction(()=>qa.state().visited===1)
 await host.evaluate(()=>qa.warp(-21.75,0,1.79))
 await guest.evaluate(()=>qa.warp(-42.55,0,4.2))
 for(const p of [host,guest]){
  await p.waitForFunction(()=>qa.state().ground)
  await p.keyboard.press('KeyE')
  await p.waitForFunction(()=>!!qa.state().address)
 }
 await host.waitForFunction(()=>qa.state().clients.some(([id,p])=>id===1&&p[9]===39*32))
 assert.equal(await host.evaluate(()=>qa.state().visiblePeers[1]),false)
 for(const p of [host,guest]){
  await p.keyboard.press('KeyE')
  await p.waitForFunction(()=>!qa.state().address)
 }
 await host.waitForFunction(()=>qa.state().visiblePeers[1])
 console.log('Different stairwells hide peers, street reunites them')
 await guest.evaluate(()=>qa.warp(187.7,0,-332.3))
 await host.waitForFunction(()=>qa.state().visited===5)
 await guest.evaluate(()=>qa.warp(-124,0,33))
 await guest.waitForFunction(()=>qa.state().visited===7)
 console.log('Co-op tour OK')
 await guest.waitForFunction(()=>qa.state().ground)
 await guest.keyboard.press('KeyZ')
 await guest.getByText('Tańcz',{exact:true}).tap()
 await host.waitForFunction(()=>qa.state().clients.some(([id,pose])=>id===1&&pose[8]===2))
 console.log('Dance received')
 await host.evaluate(()=>qa.warp(0,0,29,Math.PI))
 await host.keyboard.press('KeyE')
 await guest.waitForFunction(()=>qa.state().playing)
 await guest.evaluate(()=>qa.warp(0,0,31.3,0))
 await host.waitForFunction(()=>qa.state().clients.some(([i,p])=>i===1&&Math.abs(p[2]-31.3)<.1))
 await guest.locator('#keyL').tap()
 await host.waitForFunction(()=>qa.state().ball.z<29.8)
 console.log('Shared match and shot OK')
 await guest.evaluate(()=>document.querySelector('#leave').click())
 await host.waitForFunction(()=>qa.state().clients.length===1)
 await guest.evaluate(()=>{document.querySelector('#room').click();document.querySelector('#join').click()})
 await guest.waitForFunction(()=>qa.state().slot===1&&qa.state().period===1)
 await host.evaluate(()=>document.querySelector('#leave').click())
 await guest.waitForFunction(()=>qa.state().slot===-1)
 console.log('Rejoin and host departure OK')
 assert.deepEqual(errors,[])
 console.log('Disconnect OK')
}finally{await browser.close();await server?.close()}
