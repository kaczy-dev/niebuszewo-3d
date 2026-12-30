import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'

const server=process.argv[2]?null:await preview({preview:{port:4198,strictPort:true,host:'127.0.0.1'}})
const base=process.argv[2]||'http://127.0.0.1:4198'
let browser
try{
 browser=await chromium.launch({
  executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless:true,args:['--enable-unsafe-swiftshader']
 })
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 page.setDefaultTimeout(60000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{
  if(m.type()==='error'&&/shader|WebGL|wgsl/i.test(m.text()))errors.push(m.text())
 })
 const visit=path=>page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'})
 const shot=name=>page.screenshot({path:'../../work/'+name+'.png'})
 const street=page.locator('#street')
 const at=async name=>{
  await street.filter({hasText:name}).waitFor()
  await page.evaluate(async()=>{
   for(let i=0;i<5;i++)await new Promise(resolve=>requestAnimationFrame(resolve))
  })
 }
 try{
  await visit('/')
  await at('Łucznicza')
  await shot('city')
  await page.locator('#cam').tap()
  await page.locator('#cam').tap()
  await page.waitForTimeout(550)
  await shot('estateOSM')
  await page.locator('#cam').tap()
  await page.locator('#street[data-pos]:not([data-pos=""])').waitFor()
  await page.locator('#door').filter({hasText:'43'}).tap({timeout:6000})
  const zone=page.frameLocator('#zone')
  await zone.getByText('↩ Miasto',{exact:true}).tap({timeout:30000})
  await page.locator('#zone').waitFor({state:'hidden',timeout:5000})
  await page.locator('#tasks').tap()
  await page.getByText('Pub Pod Sumem · DJ',{exact:true}).tap()
  await zone.getByText('↩ Miasto',{exact:true}).tap({timeout:6000})
  await page.locator('#zone').waitFor({state:'hidden',timeout:5000})
  console.log('Indoor and pub return OK')
  const before=await street.getAttribute('data-pos')
  await page.keyboard.down('w')
  try{
   await page.waitForFunction(old=>{
    const pos=document.querySelector('#street')?.dataset.pos
    return !!pos&&pos!==old
   },before)
  }finally{await page.keyboard.up('w')}
  await page.keyboard.down('w')
  try{await page.locator('#door').filter({hasText:'Darek'}).waitFor({timeout:12000})}
  finally{await page.keyboard.up('w')}
  await page.locator('#door').tap()
  await page.locator('#quest button').filter({hasText:'Chowany'}).waitFor({timeout:5000})
  await page.locator('#quest .close').tap()
  console.log('Darek quest OK')
  console.log('City walk',before,'→',await street.getAttribute('data-pos'))
  for(const [open,close] of [['.cityMini','.cityClose'],['#tune','.radio-close']]){
   await page.locator(open).tap()
   await page.locator(close).tap()
   await page.locator(close).waitFor({state:'hidden'})
  }
  await page.locator('#find').tap()
  await page.locator('#places button').filter({hasText:'Wały Chrobrego'}).first().tap()
  await at('Wały Chrobrego')
  await shot('waly')
  console.log('City map, radio, Wały Chrobrego OK')
  await visit('/?classic=1')
  await page.locator('#go:enabled').waitFor()
  assert.deepEqual(errors,[])
  console.log('Classic OK')
 }catch(error){
  await shot('cityIssue').catch(()=>{})
  console.log(await page.locator('body').innerText().catch(()=>''))
  throw error
 }
}finally{
 await browser?.close()
 await server?.close()
}
