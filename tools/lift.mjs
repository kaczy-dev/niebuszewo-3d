import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4196,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [true,false]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:660},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(30000)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const c=await p.context().newCDPSession(p)
 const walk=async x=>{
  const send=(type,touchPoints=[])=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
  if(mobile){
   const b=await p.locator('#stick').boundingBox()
   const center={x:b.x+b.width/2,y:b.y+b.height/2}
   await send('touchStart',[center]);await send('touchMove',[{...center,y:center.y-35}])
  }else await p.keyboard.down('w')
  try{await p.waitForFunction(x=>qa.state().x<x,x)}
  finally{if(mobile)await send('touchEnd');else await p.keyboard.up('w')}
  await p.waitForTimeout(450)
 }
 const hit=async key=>mobile?p.locator('#key'+key).tap():p.keyboard.press(key)
 const shot=async n=>p.screenshot({path:'../../work/'+n+(mobile?'m':'d')+'.png'})
 try{
 p.setDefaultNavigationTimeout(60000)
 await p.goto((process.argv[2]||'http://127.0.0.1:4196')+'/?qa=1'+(mobile?'&gl=1':''),{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
 const press=id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click()
 const shaderErrors=[]
 p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))shaderErrors.push(m.text())})
 const click=locator=>mobile?locator.tap():locator.click()
 await press('go')

 const at=async(n,x,z,yaw=0)=>{
  await p.evaluate(([n,x,z,yaw])=>{qa.warp(x,n*2.88,z,yaw);qa.look(-.14)},[n,x,z,yaw])
  await p.waitForTimeout(500)
  await p.waitForFunction(()=>qa.state().ground)
  assert.ok(Math.abs((await p.evaluate(()=>qa.state().y))-(n===12?34.855:n*2.88))<.15)
 }
 const use=async()=>{await hit('KeyE');await p.waitForTimeout(380)}
 const travel=async n=>{
  await use()
  await click(p.locator('#lift [data-level="'+n+'"]'))
  await p.waitForFunction(()=>!document.querySelector('#lift').open)
  await p.waitForFunction(()=>qa.state().ground)
  assert.ok(Math.abs((await p.evaluate(()=>qa.state().y))-(n===12?34.855:n*2.88))<.15)
 }
 const cash=()=>p.evaluate(()=>JSON.parse(localStorage.osiedle96||'{}').cash??20)
 const before=await cash()
 for(const [floor,x,line] of [[1,2.53,'Powiedz panu Romanowi'],[6,-1.43,'Zanieś'],[1,2.53,'Garnek wrócił']]){
  await at(floor,x,-1)
  await use()
  await p.waitForFunction(text=>document.querySelector('#voices').textContent.includes(text),line,{timeout:3500})
 }
 assert.equal(await cash(),before+5)
 console.log('Irena and Roman OK')
 await at(0,2.2,-2.03)
 await shot('liftLanding')
 await use();await shot('lift');await p.locator('#lift').waitFor({timeout:2500})
 await click(p.locator('#lift .leave'))
 await use()
 await click(p.getByRole('button',{name:'Na dachu windy'}))
 await click(p.locator('#lift [data-level="7"]'))
 await p.waitForFunction(()=>qa.state().y>3&&qa.state().y<18)
 await shot('shaft')
 await p.waitForFunction(()=>!document.querySelector('#lift').open&&qa.state().ground)
 assert.ok(Math.abs((await p.evaluate(()=>qa.state().y))-20.16)<.15)
 console.log('Shaft ride to floor 7 OK',mobile)
 await shot('floor7')
 await walk(-1.7)
 await at(7,.1,-1.85,Math.PI)
 await use()
 await at(7,2.2,-2.03);await travel(9)
 await walk(-2);await use()
 await p.waitForFunction(()=>qa.state().x< -3.4)
 await shot('hall37')
 await walk(-10.2)
 await at(9,-10.7,-3.78,.41)
 await p.evaluate(()=>document.querySelector('#hud').hidden=true)
 await shot('salon37')
 await at(9,-6.3,-4.2);await shot('kitchen37')
 await p.evaluate(()=>document.querySelector('#hud').hidden=false)
 await at(9,-12.5,-7);await use()
 assert.match(await p.locator(mobile?'#keyKeyE':'#action').innerText(),/Włącz TV/)
 await at(9,-13,-4.55);await use()
 assert.equal(await p.evaluate(()=>qa.state().sitting),true)
 await use()
 await at(9,-4.55,-1.85,-Math.PI/2);await use()
 await p.waitForFunction(()=>qa.state().x> -3.4)
 await at(9,-1.34,-1.21,Math.PI);await use()
 await click(p.getByText('Pomogę',{exact:true}))
 await at(9,-12.5,-7);await use()
 const dial=p.locator('#dial37')
 const save=p.getByText('Zapisz kanał',{exact:true})
 assert.ok(await save.isDisabled())
 await click(p.getByText('Później',{exact:true}));await use()
 const bar=await dial.boundingBox()
 for(let n=50;n<=95&&await save.isDisabled();n+=4){
  const position={x:8+(bar.width-16)*n/100,y:bar.height/2}
  if(mobile)await dial.tap({position});else await dial.click({position})
 }
 assert.ok(await save.isEnabled())
 await shot('tuning37')
 await click(save)
 await p.waitForTimeout(600)
 assert.equal(await p.evaluate(()=>qa.state().mode),0)
 await shot('match37')
 await use()
 assert.match(await p.locator(mobile?'#keyKeyE':'#action').innerText(),/Włącz TV/)
 assert.equal(await cash(),before+10)
 await at(9,2.2,-2.03);await travel(11)
 await at(11,-2.2,-2.04);await use()
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.osiedle96).letter),1)
 await at(11,2.2,-2.03);await travel(4)
 await at(4,0,-1.86);await use()
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.osiedle96).letter),2)
 await at(4,2.2,-2.03);await travel(1);await travel(0)
 await travel(12)
 await p.waitForFunction(()=>qa.music().roofLevel>0&&!qa.music().paused)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>qa.state().x>5)
 await p.keyboard.up('w')
 await p.waitForTimeout(600)
 await use()
 assert.equal(await p.evaluate(()=>qa.state().gesture),2)
 await shot('partyRoof')
 await use()
 assert.equal(await p.evaluate(()=>qa.state().gesture),0)
 await at(11,0,-1.7);await use()
 await p.waitForFunction(()=>qa.state().y>34.8&&qa.state().ground)
 await travel(0)
 await p.waitForFunction(()=>qa.music().roofLevel===0&&qa.music().windowLevel>0)
 assert.deepEqual(shaderErrors,[])
 assert.deepEqual(errors,[]);console.log(mobile?'lift touch OK':'lift desktop OK')
 }catch(e){await shot('liftIssue');console.log(await p.locator('body').innerText());throw e}
 await p.close()
}
}finally{await browser.close();await server?.close()}
