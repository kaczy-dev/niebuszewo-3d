import {chromium} from 'playwright-core'
import {preview} from 'vite'
const server=await preview({preview:{port:4224,strictPort:true,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(let i=0;i<Number(process.argv[2]||1);i++){
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
await p.goto('http://127.0.0.1:4224/?qa=1&gl=1',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.qa!==undefined,null,{timeout:60000})
console.log(await p.evaluate(()=>performance.getEntriesByType('mark').filter(e=>/boot-|game-ready/.test(e.name)).map(e=>[e.name,Math.round(e.startTime)])))
await p.close()
}
}finally{await browser.close();await server.close()}
