// From the project root: node tools/qa.mjs http://127.0.0.1:4173 [--gl] [--bench]
// --bench runs only the three timed scenes. Set EDGE_PATH for another installation.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const args=process.argv.slice(2)
const url=new URL(args.find(a=>!a.startsWith('--'))??'http://127.0.0.1:4173')
url.searchParams.set('qa','1')
if(args.includes('--gl'))url.searchParams.set('gl','1')
const work=fileURLToPath(new URL('../../../work/',import.meta.url))
const browser=await chromium.launch({
  executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless:true,args:['--enable-unsafe-swiftshader']
})
const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
page.on('console',m=>{
  if(m.type()==='error'&&!m.text().includes('Failed to load resource')){
    errors.push(m.text());console.error(m.text().slice(0,800))
  }
})
const state=()=>page.evaluate(()=>{const {frames,...s}=window.qa.state();return s})
const warp=(...p)=>page.evaluate(p=>window.qa.warp(...p),p)
const press=code=>page.keyboard.press(code)
const wait=(fn,arg,timeout=20000)=>page.waitForFunction(fn,arg,{timeout})
const capture=async name=>{
  if(existsSync(work))await page.screenshot({path:work+'qa-'+name+'.png',timeout:15000})
}
async function advance(condition,arg){
  await page.keyboard.down('KeyW')
  try{await wait(condition,arg)}finally{await page.keyboard.up('KeyW')}
}
async function pitch(){
  await warp(0,.035,31,0)
  await press('KeyV')
  await press('KeyE')
  await wait(()=>window.qa.state().playing)
  const s=await state()
  assert.ok(s.score!=null,'Missing scoreboard')
  console.log('Match',s)
}
async function stairs(){
  // Move through each flight using the keyboard. Warp only for the turn on each landing.
  for(const direction of [1,-1]){
    for(let i=0;i<22;i++){
      const from=direction===1?i:22-i
      const to=from+direction
      const front=from%2===0
      const x=(front?-1:1)*direction*.9
      await warp(x,from*1.44+.025,front?-2.52:-7.18,front?0:Math.PI)
      try {
        await advance(({front,h})=>{
          const s=window.qa.state()
          return (front?s.z< -6.79:s.z> -2.91)&&Math.abs(s.y-h)<.12
        },{front,h:to*1.44})
      } catch(e) {
        console.error('Flight failed',{from,to,x,state:await state()})
        throw e
      }
      if(to===22)await capture('top')
      if(to%2===0)console.log('Floor',to/2)
    }
  }
}
async function smoke(){
  await capture('entrance')
  await warp(0,.03,1.48,0)
  assert.equal((await state()).open,false)
  await press('KeyE')
  await wait(()=>window.qa.state().open)
  await advance(()=>window.qa.state().z< -1.6)
  await capture('lobby')
  await stairs()
  await pitch()
  await capture('match')
  await press('KeyV')
  await warp(0,.035,31.12,0)
  await page.mouse.move(640,360)
  await page.mouse.down()
  await page.waitForTimeout(330)
  await page.mouse.up()
  await wait(()=>Math.abs(window.qa.state().ball.z-30)>1)
  await press('KeyE')
  const s=await state()
  assert.ok([s.x,s.y,s.z,s.ball.x,s.ball.y,s.ball.z].every(Number.isFinite))
  console.log('After shot',s)
}
async function benchmark(){
  for(const [scene,prepare] of [
    ['estate',()=>warp(5,.03,10,Math.atan(.5))],
    ['stairs',()=>warp(-.9,5.79,-2.22,0)],
    ['match',pitch]
  ]){
    await prepare()
    await page.waitForTimeout(3000)
    await page.evaluate(()=>window.qa.clear())
    await page.waitForTimeout(90000)
    const frames=await page.evaluate(()=>window.qa.state().frames)
    assert.ok(frames.length>0&&frames.every(n=>Number.isFinite(n)&&n>=0),'Invalid frame times')
    const sorted=frames.slice().sort((a,b)=>a-b)
    const ms=frames.reduce((a,b)=>a+b,0)
    const quantile=q=>+sorted[Math.ceil(q*frames.length)-1].toFixed(2)
    console.log(JSON.stringify({scene,backend:(await state()).backend,frames:frames.length,
      sampledMs:Math.round(ms),fps:+(frames.length*1000/ms).toFixed(2),
      medianMs:quantile(.5),p95Ms:quantile(.95),p99Ms:quantile(.99),maxMs:quantile(1),
      over50ms:frames.filter(t=>t>50).length}))
  }
}
try {
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:90000})
  await wait(()=>!!window.qa,undefined,120000)
  console.log(url.href,await state())
  console.log('GPU',await page.evaluate(async()=>{const a=await navigator.gpu?.requestAdapter();return [a?.info.vendor,a?.info.architecture,a?.info.description]}))
  await capture('menu')
  await page.evaluate(()=>window.qa.run())
  await wait(()=>window.qa.state().frames.length>=3)
  if(args.includes('--bench'))await benchmark()
  else await smoke()
  assert.deepEqual(errors,[])
  console.log('OK')
} catch(error){
  console.error(await state().catch(()=>null))
  await capture('failure').catch(()=>{})
  throw error
} finally {
  await browser.close()
}
