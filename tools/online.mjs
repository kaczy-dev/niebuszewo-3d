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
 try{await host.locator('#enter').waitFor()}catch(e){console.log(await host.locator('#online output').innerText());throw e}
 const code=await host.locator('#online input').inputValue()
 await guest.locator('#online input').fill(code);await guest.locator('#join').click()
 try{await guest.locator('#enter').waitFor()}catch(e){console.log(await guest.locator('#online output').innerText());throw e}
 await host.waitForFunction(()=>qa.state().clients.length===2)
 await host.waitForFunction(()=>qa.state().clients.some(([id,pose])=>id===1&&pose[7]===1))
 await guest.waitForFunction(()=>qa.state().period===1)
 console.log('Room joined, outfit and sunset received')
 if(process.env.FULL_ROOM){
  const extras=[]
  for(let id=2;id<=4;id++){
   const player=await game(true)
   await player.locator('#online input').fill(code)
   await player.locator('#join').click()
   await player.locator('#enter').click()
   await player.waitForFunction(slot=>qa.state().slot===slot,id)
   extras.push(player)
  }
  await guest.locator('#enter').click()
  await host.locator('#enter').click()
  for(const player of [host,guest,...extras]){
   await player.waitForFunction(()=>qa.state().clients.length===5&&qa.state().visiblePeers.filter(Boolean).length===4)
  }
  console.log('Five complete clients see four peers each')
  assert.deepEqual(errors,[])
 }else{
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
     const c=peer.connect('niebo96-v7-'+code,{reliable:true,serialization:'json'})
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
 await host.evaluate(()=>qa.warp(0,0,9))
 await guest.evaluate(()=>qa.warp(0,0,15))
 await guest.waitForTimeout(950)
 await guest.screenshot({path:'../../work/peer-label.png'})
 await guest.keyboard.press('KeyZ')
 await guest.getByRole('button',{name:'Chodź tu',exact:true}).tap()
 const signal=async(page,label)=>page.waitForFunction(label=>document.querySelector('#teamSignal').textContent===label,label,{timeout:6500})
 await signal(host,'Gracz 2 · Chodź tu')
 await host.waitForFunction(()=>qa.state().meeting?.id===1)
 for(const page of [host,guest]){
  await page.waitForFunction(()=>document.querySelector('#roomBadge').textContent.includes('⚑'))
  assert.ok(await page.locator('#roomBadge').evaluate(el=>el.getBoundingClientRect().left>=0 && el.getBoundingClientRect().right<=innerWidth))
 }
 const here=await host.evaluate(()=>qa.state().meeting)
 await guest.evaluate(()=>qa.warp(8,0,20))
 await host.waitForFunction(()=>qa.state().clients.some(([id,pose])=>id===1&&pose[0]>7))
 assert.deepEqual(await host.evaluate(()=>qa.state().meeting),here)
 console.log('Meeting point stays where sent')
 await signal(host,'')
 await host.locator('#roomBadge').click()
 await host.locator('#teamChoices').getByRole('button',{name:'Podaj',exact:true}).click()
 await signal(guest,'Gospodarz · 1 · Podaj')
 await guest.screenshot({path:'../../work/teamSignal.png'})
 await signal(guest,'')
 console.log('Bidirectional team signals and expiry OK')
 await host.locator('#roomBadge').click()
 await host.locator('#teamChoices').getByRole('button',{name:'Boisko',exact:true}).click()
 for(const page of [host,guest])await page.waitForFunction(()=>qa.state().meeting?.z===16,null,{timeout:6500})
 console.log('Shared pitch destination OK')
 await guest.locator('#roomBadge').tap()
 await guest.locator('#meetingAttendance').filter({hasText:'Brakuje graczy'}).waitFor({timeout:3000})
 await guest.locator('#roomBadge').tap()
 for(const page of [host,guest])await page.evaluate(()=>qa.warp(0,0,16))
 for(const page of [host,guest])await signal(page,'✓ Cała ekipa na miejscu!')
 console.log('Team arrival confirmed on both clients')
 await host.locator('#roomBadge').click()
 await host.locator('#meetingAttendance').filter({hasText:'Wszyscy na miejscu'}).waitFor({timeout:3000})
 await host.locator('#cancelMeeting').click()
 for(const page of [host,guest])await page.waitForFunction(()=>!qa.state().meeting,null,{timeout:6500})
 console.log('Meeting cancelled on both clients')
 const car=async page=>{
  await page.evaluate(()=>qa.warp(-51,0,11.4))
  await page.waitForFunction(()=>qa.state().ground)
 }
 await Promise.all([car(host),car(guest)])
 await Promise.all([host,guest].map(p=>p.keyboard.press('KeyE')))
 await host.waitForFunction(()=>qa.state().vehicles[0][0]>=0)
 const owner=await host.evaluate(()=>qa.state().vehicles[0][0])
 await guest.waitForFunction(id=>qa.state().vehicles[0][0]===id,owner)
 const driver=owner===0?host:guest,other=owner===0?guest:host
 await driver.waitForFunction(()=>qa.state().vehicle===0)
 assert.equal(await other.evaluate(()=>qa.state().vehicle),-1)
 await driver.keyboard.press('KeyE')
 for(const page of [host,guest])await page.waitForFunction(()=>qa.state().vehicles[0][0]===-1)
 await car(guest)
 await guest.keyboard.press('KeyE')
 await guest.waitForFunction(()=>qa.state().vehicle===0)
 const x=await guest.evaluate(()=>qa.state().vehicles[0][1])
 await guest.keyboard.down('w')
 try{await host.waitForFunction(x=>Math.abs(qa.state().vehicles[0][1]-x)>.4,x)}
 finally{await guest.keyboard.up('w')}
 await guest.evaluate(()=>document.querySelector('#leave').click())
 await host.waitForFunction(()=>qa.state().clients.length===1&&qa.state().vehicles[0][0]===-1)
 await guest.evaluate(()=>{document.querySelector('#room').click();document.querySelector('#join').click()})
 await guest.waitForFunction(()=>qa.state().slot===1)
 await guest.locator('#enter').click()
 console.log('Car arbitration, movement and disconnect OK')
 await guest.evaluate(()=>qa.warp(187.7,0,-332.3))
 await host.waitForFunction(()=>qa.state().visited===5)
 await guest.evaluate(()=>qa.warp(-124,0,33))
 await guest.waitForFunction(()=>qa.state().visited===7)
 console.log('Co-op tour OK')
 const start=async()=>{
  await host.keyboard.press('Escape')
  await host.locator('#event').click()
  for(const p of [host,guest])await p.waitForFunction(()=>qa.state().event)
 }
 await start()
 const route=[[-8,6],[-18,23],[-18,49],[0,56],[18,46],[18,10]]
 for(const [i,point] of route.entries()){
  await (i%2?host:guest).evaluate(([x,z])=>qa.warp(x,0,z),point)
  if(i<5)for(const p of [host,guest])await p.waitForFunction(n=>qa.state().checkpoint===n,i+1)
 }
 for(const p of [host,guest])await p.waitForFunction(()=>!qa.state().event)
 await start()
 await host.keyboard.press('Escape')
 await host.locator('#event').click()
 await guest.waitForFunction(()=>!qa.state().event)
 console.log('Shared relay, finish and cancellation OK')
 await guest.evaluate(()=>qa.warp(4,0,2))
 await guest.waitForFunction(()=>qa.state().ground)
 await guest.keyboard.press('KeyE')
 await host.waitForFunction(()=>qa.state().vehicles[1][0]===1)
 await guest.waitForFunction(()=>qa.state().vehicle===1)
 await guest.keyboard.press('KeyE')
 await host.waitForFunction(()=>qa.state().vehicles[1][0]===-1)
 console.log('Scooter reservation and release OK')
 for(const player of [guest,host]){
  await player.evaluate(()=>qa.warp(2.4,0,1.8,Math.PI))
  await player.waitForFunction(()=>qa.state().ground)
 }
 await guest.keyboard.press('KeyE')
 await guest.waitForFunction(()=>qa.state().riding)
 await host.waitForFunction(()=>qa.state().vehicles[2][0]===1)
 await host.keyboard.press('KeyE')
 assert.equal(await host.evaluate(()=>qa.state().riding),false)
 await guest.keyboard.down('w')
 try{await host.waitForFunction(()=>qa.state().vehicles[2][3]>4)}
 finally{await guest.keyboard.up('w')}
 await guest.keyboard.press('KeyE')
 await host.waitForFunction(()=>qa.state().vehicles[2][0]===-1)
 const parked=await host.evaluate(()=>qa.state().vehicles[2])
 assert.ok(parked[3]>4)
 await host.evaluate(([,x,y,z])=>qa.warp(x,y,z),parked)
 await host.waitForFunction(()=>qa.state().ground)
 await host.keyboard.press('KeyE')
 await guest.waitForFunction(()=>qa.state().vehicles[2][0]===0)
 await host.keyboard.press('KeyE')
 await guest.waitForFunction(()=>qa.state().vehicles[2][0]===-1)
 console.log('Shared bicycle, lock, ride, park and handover OK')
 await host.keyboard.press('Escape')
 for(let n=0;n<2;n++)await host.locator('#season').click()
 await host.locator('#event').click()
 for(const page of [host,guest])await page.waitForFunction(()=>qa.state().event&&qa.state().season===2)
 for(const page of [host,guest])await page.waitForFunction(()=>!qa.state().event&&qa.state().z>=32)
 console.log('Winter slalom finished on both clients')
 await guest.evaluate(()=>qa.warp(18,0,10))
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
 await host.locator('#roomBadge').click()
 await host.locator('#teamChoices').getByRole('button',{name:'Dach 43',exact:true}).click()
 await host.waitForFunction(()=>qa.state().meeting?.x===8.5)
 await guest.evaluate(()=>{document.querySelector('#room').click();document.querySelector('#join').click()})
 await guest.waitForFunction(()=>qa.state().slot===1&&qa.state().period===1)
 await guest.waitForFunction(()=>qa.state().meeting?.x===8.5,null,{timeout:5000})
 console.log('Roof meeting restored after reconnect')
 await host.evaluate(()=>document.querySelector('#leave').click())
 await guest.waitForFunction(()=>qa.state().slot===-1)
 console.log('Rejoin and host departure OK')
 assert.deepEqual(errors,[])
 console.log('Disconnect OK')
 }
}finally{await browser.close();await server?.close()}
