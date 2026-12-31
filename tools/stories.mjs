import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.argv[2]?null:await preview({preview:{port:4237,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(15000)
 const dialog=page.locator('#quest')
 const tap=name=>dialog.getByRole('button',{name,exact:true}).tap()
 const wallet=()=>page.evaluate(()=>JSON.parse(localStorage.osiedle96))
 const url=(process.argv[2]||'http://127.0.0.1:4237')+'/?qa=1&gl=1'
 const locals=[null,['DJ Kaseta',-24,20.6],['Darek',-6,3.8],['Pani Krysia',18.9,12],['Mirek',-18.9,29],['Ola',25,20],['Pan Romek',6,3.9],['Wiesiek',-126.25,33],['Pan Henio',187.7,-332.3]]
 const key=code=>page.locator('#keyKey'+code).tap()
 const close=()=>dialog.locator('.close').tap()
 async function start(){
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
  await page.locator('#go').tap()
 }
 async function visit(id){
  const [name,x,z]=locals[id]
  await page.evaluate(([x,z])=>qa.warp(x,0,z+.45,0),[x,z])
  await page.waitForFunction(()=>qa.state().ground)
  console.log(name,await page.locator('#keyKeyE').innerText())
  await key('E')
  await dialog.locator('h2').getByText(name,{exact:true}).waitFor({timeout:4000})
 }
 await start()
 for(let n=0;n<8;n++){
  await key('Q')
  await dialog.waitFor()
  const id=(await wallet()).stories.active
  const destination=dialog.getByRole('button').filter({hasText:locals[id][0]}).filter({hasText:'Prowadź'})
  await destination.first().tap()
  await visit(id)
  const options=dialog.locator('nav button')
  assert.equal(await options.count(),n===1?3:4)
  await options.nth(n===0?1:0).tap()
  await close()
  if(n===0){
   await page.evaluate(()=>qa.warp(-14,0,9,0))
   const voice=page.locator('#voices')
   try{
    await page.waitForFunction(()=>qa.state().yard.locals.exchange&&document.querySelector('#voices').textContent.startsWith('Jola ·'),null,{timeout:42000})
    const first=await voice.innerText()
    assert.ok(!first.includes('Co tam słychać'))
    console.log(first)
    await page.waitForFunction(()=>document.querySelector('#voices').textContent.includes('Przy nim lepiej pilnować kieszeni.'),null,{timeout:10000})
    console.log(await voice.innerText())
   }catch(error){
    console.log(await page.evaluate(()=>{const l=qa.state().yard.locals;return [l.goals.slice(13),l.activities,l.exchange,document.querySelector('#voices').textContent]}))
    throw error
   }
   assert.ok(await page.evaluate(()=>qa.flushSave()))
   await start()
   await visit(id)
   await dialog.getByText('Oddaj 3 zł i przeproś').waitFor()
   await close()
  }
 }
 const data=await wallet()
 assert.equal(data.rep,11)
 const id=Number(Object.keys(data.stories.results).find(k=>data.stories.results[k]==='exploit'))
 await key('Q')
 await tap('Sąsiedzkie sprawy')
 await tap(locals[id][0]+' · Do oddania 3 zł')
 await visit(id)
 await tap('Oddaj 3 zł i przeproś')
 assert.equal((await wallet()).rep,13)
 const before=(await wallet()).cash
 const senders=[id,...Array.from({length:8},(_,i)=>i+1).filter(n=>n!==id)]
 for(const [index,sender] of senders.entries()){
  if(index)await visit(sender)
  await dialog.getByRole('button',{name:/^Przysługa ·/}).tap()
  await tap('Biorę przesyłkę')
  assert.equal((await wallet()).parcel.from,sender)
  if(!index){
   assert.ok(await page.evaluate(()=>qa.flushSave()))
   await start()
   assert.equal((await wallet()).parcel.from,sender)
  }
  await key('Q')
  const guide=dialog.getByRole('button',{name:/^Zanieś .*Prowadź$/})
  const label=await guide.textContent()
  const dest=locals.findIndex(row=>row&&label.includes('· '+row[0]+' ·'))
  assert.ok(dest>0&&dest!==sender,label)
  await guide.tap()
  await visit(dest)
  await dialog.getByRole('button',{name:/^Przekaż /}).tap()
  await tap('Dalej')
  assert.equal((await wallet()).parcel.done.length,index+1)
 }
 assert.equal((await wallet()).cash,before+32)
 assert.equal((await wallet()).rep,21)
 console.log('8 follow-ups, in-transit reload, navigation and rewards OK')
 assert.deepEqual(errors,[])
 console.log('8 stories, personal memory, reputation, reload and apology OK')
}finally{await browser.close();await server?.close()}
