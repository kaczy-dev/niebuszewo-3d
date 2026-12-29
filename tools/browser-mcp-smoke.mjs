// node tools/browser-mcp-smoke.mjs [http://127.0.0.1:4173/] [--list-only]
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { setTimeout as sleep } from 'node:timers/promises'
import assert from 'node:assert/strict'

const root=new URL('../',import.meta.url)
const {mcpServers}=JSON.parse(readFileSync(new URL('.mcp.json',root),'utf8'))
const url=new URL(process.argv.slice(2).find(s=>!s.startsWith('--'))??'http://127.0.0.1:4173/')
assert.ok(url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname))
const listOnly=process.argv.includes('--list-only')

async function check(key){
  const {command,args}=mcpServers[key]
  assert.ok(args.includes('--isolated'),'Require an isolated browser profile')
  const proc=spawn(command,[...args,'--headless'],{cwd:root,windowsHide:true,stdio:['pipe','pipe','pipe']})
  let id=0,diagnostics=''
  const pending=new Map()
  proc.stderr.on('data',bytes=>{diagnostics=(diagnostics+bytes).slice(-2000)})
  const lines=createInterface({input:proc.stdout})
  lines.on('line',line=>{
    let msg
    try{msg=JSON.parse(line)}catch{return}
    if(pending.has(msg.id)){
      const {resolve,reject}=pending.get(msg.id)
      msg.error?reject(new Error(JSON.stringify(msg.error))):resolve(msg.result)
    }
  })
  const fail=err=>{for(const {reject} of pending.values())reject(err)}
  proc.stdin.on('error',fail)
  proc.on('error',fail)
  proc.on('exit',code=>fail(new Error('Server exited with '+code+' '+diagnostics)))
  function send(body){proc.stdin.write(JSON.stringify({jsonrpc:'2.0',...body})+'\n')}
  async function request(method,params){
    const seq=++id
    let timer
    try{
      return await new Promise((resolve,reject)=>{
        timer=setTimeout(()=>reject(new Error(method+' timeout '+diagnostics)),50000)
        pending.set(seq,{resolve,reject})
        send({method,params,id:seq})
      })
    }finally{clearTimeout(timer);pending.delete(seq)}
  }
  async function call(name,args={}){
    const result=await request('tools/call',{name,arguments:args})
    const text=result.content.map(s=>s.text).join('\n')
    assert.ok(!result.isError,name+' '+text.slice(0,800))
    return text
  }
  try{
    const init=await request('initialize',{protocolVersion:'2025-06-18',capabilities:{},
      clientInfo:{name:'niebuszewo-menu-test',version:'1.0.0'}})
    send({method:'notifications/initialized'})
    const {tools}=await request('tools/list',{})
    const pw=key==='playwright'
    const navigate=pw?'browser_navigate':'new_page'
    const snapshot=pw?'browser_snapshot':'take_snapshot'
    console.log(key,init.serverInfo,tools.length,'tools')
    for(const name of [navigate,snapshot])assert.ok(tools.some(t=>t.name===name),name)
    if(listOnly)return
    const navigation=await call(navigate,{url:url.href})
    const params={}
    if(!pw){
      const line=navigation.split('\n').find(s=>s.includes(url.origin))
      const match=line?.split(url.origin)[0].match(/\d+/)
      assert.ok(match,'Missing pageId in '+navigation)
      params.pageId=Number(match[0])
    }
    const deadline=Date.now()+45000
    let text
    do{
      text=await call(snapshot,params)
      if(['Niebuszewo','Łucznicza 43','Wejdź na osiedle','Sterowanie'].every(label=>text.includes(label))){
        console.log(key,'menu OK',text.split('\n').filter(l=>l.includes('Wejdź na osiedle')||l.includes('WebG')).join(' '))
        if(pw)await call('browser_close')
        return
      }
      await sleep(900)
    }while(Date.now()<deadline)
    throw new Error('Menu not ready: '+text.slice(-1000))
  }finally{
    proc.stdin.end()
    const timer=setTimeout(()=>proc.kill(),6000)
    timer.unref()
    proc.once('exit',()=>clearTimeout(timer))
  }
}

for(const key of ['playwright','devtools']){
  try{await check(key)}catch(e){console.error(key,e.message);process.exitCode=1}
}
