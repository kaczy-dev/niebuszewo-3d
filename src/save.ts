import {addCharacter,deviceKeys,ensureWorld,mergeArchive,migrateLegacy,readValue,validArchive,writeValue,type Archive} from './saveModel'

type Status='loading'|'ready'|'fallback'|'error'|'recovered'
const store='snapshots',fallbackKey='niebuszewo.save.v1'
let data:Archive,world='',db:IDBDatabase|undefined,status:Status='loading'
let readOnly=false,dirty=false,running:Promise<boolean>|undefined,opening:Promise<void>|undefined
const mirrorKeys=['osiedle96','outfit96','mural96',...deviceKeys]
const legacy={
 getItem(key:string){try{return localStorage.getItem(key)}catch{return null}},
 setItem(key:string,value:string|null){
  try{
   if(value===null)localStorage.removeItem(key)
   else localStorage.setItem(key,value)
  }catch{/* IndexedDB remains the authoritative save. */}
 }
}

function openDB(){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('niebuszewo96',1)
  req.onupgradeneeded=()=>req.result.createObjectStore(store)
  req.onerror=()=>reject(req.error)
  req.onblocked=()=>reject(Error('Baza zablokowana'))
  req.onsuccess=()=>{
   req.result.onversionchange=()=>req.result.close()
   resolve(req.result)
  }
 })
}
async function readSlot(key:string):Promise<Archive|undefined>{
 if(!db){
  const raw=legacy.getItem(fallbackKey+key)
  if(!raw)return
  try{return JSON.parse(raw)}catch{return {} as Archive}
 }
 return new Promise((resolve,reject)=>{
  const request=db!.transaction(store).objectStore(store).get(key)
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })
}
// Rotate both snapshots under the same lock. Refuse stale writes from a
// second tab, including a tab which opened during the initial migration.
function commit(next:Archive){
 const rotate=(old:Archive|undefined,put:(v:Archive,key:string)=>void)=>{
  if(validArchive(old)){
   if(old.revision!==next.revision-1)return false
   put(old,'previous')
  }
  put(next,'current')
  return true
 }
 if(!db)return readSlot('current').then(old=>rotate(old,(v,key)=>localStorage.setItem(fallbackKey+key,JSON.stringify(v))))
 return new Promise<boolean>((resolve,reject)=>{
  const tx=db!.transaction(store,'readwrite'),slots=tx.objectStore(store)
  const request=slots.get('current')
  request.onsuccess=()=>{
   if(!rotate(request.result,(v,k)=>slots.put(v,k)))tx.abort()
  }
  tx.oncomplete=()=>resolve(true)
  tx.onabort=()=>reject(tx.error)
 })
}
function active(){return data.characters.find(c=>c.id===data.active)!}
function mirror(){
 if(readOnly)return
 for(const key of mirrorKeys)legacy.setItem(key,readValue(data,world,key))
}
function schedule(){
 if(readOnly)return
 dirty=true
 if(!running)queueMicrotask(()=>void flush())
}
function flush():Promise<boolean>{
 if(readOnly)return Promise.resolve(false)
 if(running)return running
 if(!dirty)return Promise.resolve(status!=='error'&&status!=='loading')
 running=(async()=>{
  try{
   while(dirty){
    dirty=false
    const next=structuredClone(data)
    next.revision++
    next.savedAt=Date.now()
    if(!validArchive(next)||!await commit(next))throw Error('Zapis nie powiódł się')
    data.revision=next.revision
    data.savedAt=next.savedAt
    if(status==='error')status=db?'ready':'fallback'
   }
   return true
  }catch{
   dirty=true
   status='error'
   return false
  }
 })().finally(()=>{running=undefined})
 return running
}
export function initSave(){
 return opening??=load()
}
async function load(){
 try{db=await openDB()}catch{db=undefined}
 status=db?'ready':'fallback'
 try{
  const current=await readSlot('current')
  if(validArchive(current))data=current
  else{
   const previous=await readSlot('previous')
   if(validArchive(previous)){
    data=previous
    status='recovered'
   }else if(current!==undefined||previous!==undefined)throw Error('Nieznany format zapisu')
   else{
    const fallback=db?legacy.getItem(fallbackKey+'current'):null
    data=fallback?JSON.parse(fallback):migrateLegacy(legacy)
    if(!validArchive(data))throw Error('Niepoprawna kopia')
   }
   dirty=true
   if(!await flush()||!validArchive(await readSlot('current')))throw Error('Brak potwierdzenia zapisu')
  }
  world=active().homeId
  mirror()
 }catch{
  readOnly=true
  // Never replace an unreadable database with an empty guest.
  if(!data||!validArchive(data))data=migrateLegacy({getItem:()=>null})
  world=active().homeId
  status='error'
 }
}
let progressChanged:(()=>void)|undefined
export const gameStorage={
 onProgress(fn:()=>void){progressChanged=fn},
 getItem(key:string):string|null{
  return world?readValue(data,world,key):legacy.getItem(key)
 },
 setItem(key:string,value:string){
  if(!world){legacy.setItem(key,value);return}
  if(readValue(data,world,key)===value)return
  writeValue(data,world,key,value)
  if(!readOnly&&mirrorKeys.includes(key))legacy.setItem(key,value)
  if(key==='osiedle96'&&!readOnly)progressChanged?.()
  schedule()
 }
}
export const saveGame={
 get status(){return status},
 get characterId(){return data.active},
 get worldId(){return world},
 get homeId(){return active().homeId},
 get characters(){return structuredClone(data.characters)},
 flush,
 selectWorld(id:string){
  ensureWorld(data,id)
  world=id;mirror();schedule()
 },
 selectCharacter(id:string){
  const character=data.characters.find(c=>c.id===id)
  if(!character)return false
  data.active=id;world=character.homeId;mirror();schedule()
  return true
 },
 createCharacter(name:string){
  const id=addCharacter(data,name)
  world=active().homeId;mirror();schedule()
  return id
 },
 exportData(){return JSON.stringify({...data,device:{}})},
 importData(raw:string){
  const next=structuredClone(data)
  const count=mergeArchive(next,raw)
  if(count){data=next;schedule()}
  return count
 },
 async recover(){
  if(readOnly)return false
  try{
   if(running)await running
   const previous=await readSlot('previous')
   if(!validArchive(previous))return false
   previous.revision=data.revision
   data=previous;world=active().homeId
   dirty=true
   if(!await flush())return false
   mirror();status='recovered'
   return true
  }catch{return false}
 }
}
