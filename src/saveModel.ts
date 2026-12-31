export type Character={sourceId?:string,id:string,name:string,outfit:number,xp:number[],homeId:string}
type Values=Record<string,string>
type World={sourceId?:string,id:string,values:Values}
type Visit={worldId:string,characterId:string,values:Values}
export type Archive={
 version:1,revision:number,savedAt:number,active:string,
 characters:Character[],worlds:World[],visits:Visit[],device:Values
}
type Reader={getItem:(key:string)=>string|null}
const uuid=()=>{
 const bytes=crypto.getRandomValues(new Uint8Array(16))
 return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('')
}
export const deviceKeys=['intro96']
export const worldKeys=['world96','mural96','syncSocial96']
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(x)
const validXP=(x:unknown):x is number[]=>Array.isArray(x)&&x.length===3&&x.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=5)
function plain(x:unknown):x is Values{
 return !!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>k!=='__proto__'&&k!=='constructor'&&k!=='prototype')
}
const values=(x:unknown)=>plain(x)&&Object.values(x).every(v=>typeof v==='string')
function progress(raw:string){
 const obj=JSON.parse(raw)
 if(!plain(obj))throw Error('Niepoprawny zapis postępu')
 for(const field of ['cash','rep','goods','antenna','letter','tape']){
  if(field in obj&&!Number.isSafeInteger(obj[field]))throw Error('Niepoprawna wartość postępu')
 }
 if('done' in obj&&(!Array.isArray(obj.done)||!obj.done.every(Number.isSafeInteger)))throw Error('Niepoprawna lista zadań')
 if('relations' in obj&&(!plain(obj.relations)||!Object.values(obj.relations).every(item=>
  plain(item)&&(!('owed' in item)||Number.isSafeInteger(item.owed)))))throw Error('Niepoprawne relacje')
 return obj as Record<string,unknown>
}
export function validArchive(data:unknown):data is Archive{
 const a=data as Archive
 try{
  if(a?.version!==1||!Number.isSafeInteger(a.revision)||a.revision<0||!Number.isFinite(a.savedAt)||
    !Array.isArray(a.characters)||!Array.isArray(a.worlds)||!Array.isArray(a.visits)||!values(a.device))return false
  const chars=new Set(a.characters.map(c=>c.id)),worlds=new Set(a.worlds.map(w=>w.id))
  const visits=new Set(a.visits.map(v=>v.characterId+'/'+v.worldId))
  return chars.has(a.active)&&chars.size===a.characters.length&&worlds.size===a.worlds.length&&visits.size===a.visits.length&&
   a.characters.every(c=>validId(c.id)&&worlds.has(c.homeId)&&validXP(c.xp)&&typeof c.name==='string'&&c.name.length<=48&&Number.isInteger(c.outfit)&&c.outfit>=0&&c.outfit<4)&&
   a.worlds.every(w=>validId(w.id)&&values(w.values)&&(!w.values.mural96||/^data:image\/(png|jpeg|webp);base64,/.test(w.values.mural96)))&&
   a.visits.every(v=>chars.has(v.characterId)&&worlds.has(v.worldId)&&values(v.values)&&(!v.values.osiedle96||!!progress(v.values.osiedle96)))
 }catch{return false}
}
export function addCharacter(a:Archive,name:string){
 const id=uuid(),homeId=uuid()
 a.characters.push({id,homeId,name:name.trim().slice(0,48)||'Gość',outfit:0,xp:[0,0,0]})
 a.worlds.push({id:homeId,values:{}})
 a.active=id
 return id
}
export function migrateLegacy(reader:Reader):Archive{
 const a:Archive={version:1,revision:0,savedAt:0,active:'',characters:[],worlds:[],visits:[],device:{}}
 addCharacter(a,'Gość')
 const home=a.worlds[0].id
 for(const key of ['osiedle96','outfit96',...worldKeys,...deviceKeys]){
  const raw=reader.getItem(key)
  if(raw!==null)writeValue(a,home,key,raw)
 }
 return a
}
export function ensureWorld(a:Archive,id:string){
 if(!validId(id))throw Error('Niepoprawny identyfikator osiedla')
 if(!a.worlds.some(w=>w.id===id))a.worlds.push({id,values:{}})
}
function bucket(a:Archive,id:string,key:string,create:boolean):Values|undefined{
 if(deviceKeys.includes(key))return a.device
 if(worldKeys.includes(key))return a.worlds.find(w=>w.id===id)!.values
 const found=a.visits.find(v=>v.worldId===id&&v.characterId===a.active)
 if(found||!create)return found?.values
 const data={}
 a.visits.push({characterId:a.active,worldId:id,values:data})
 return data
}
export function readValue(a:Archive,id:string,key:string){
 const c=a.characters.find(c=>c.id===a.active)!
 if(key==='outfit96')return String(c.outfit)
 const raw=bucket(a,id,key,false)?.[key]
 if(key==='osiedle96')return JSON.stringify({...progress(raw??'{}'),xp:c.xp})
 return raw??null
}
export function writeValue(a:Archive,id:string,key:string,value:string){
 const c=a.characters.find(c=>c.id===a.active)!
 if(key==='outfit96'){
  const n=Number(value)
  if(Number.isInteger(n)&&n>=0&&n<4)c.outfit=n
  return
 }
 if(key==='osiedle96'){
  const own=progress(value)
  if(validXP(own.xp))c.xp=own.xp
  delete own.xp
  value=JSON.stringify(own)
 }
 bucket(a,id,key,true)![key]=value
}

// Merge by stable identity. A divergent history becomes a separate copy.
// Compare content too so retrying the same import cannot duplicate a copy.
export function mergeArchive(a:Archive,raw:string){
 const incoming=JSON.parse(raw)
 if(!validArchive(incoming))throw Error('Nie można odczytać kopii osiedla')
 const before=a.characters.length
 const remap=new Map<string,string>()
 for(const w of incoming.worlds){
  const collision=a.worlds.find(x=>x.id===w.id)
  const same=a.worlds.find(x=>(x.id===w.id||x.sourceId===w.id)&&JSON.stringify(x.values)===JSON.stringify(w.values))
  if(same){remap.set(w.id,same.id);continue}
  const id=collision?uuid():w.id
  a.worlds.push({...w,id,...(collision?{sourceId:w.id}:{})})
  remap.set(w.id,id)
 }
 for(const c of incoming.characters){
  const visits=incoming.visits.filter(v=>v.characterId===c.id)
  const homeId=remap.get(c.homeId)!
  const duplicate=a.characters.some(old=>{
   if((old.id!==c.id&&old.sourceId!==c.id)||old.homeId!==homeId||old.name!==c.name||old.outfit!==c.outfit||
    old.xp.some((n,i)=>n!==c.xp[i]))return false
   const previous=a.visits.filter(v=>v.characterId===old.id)
   return previous.length===visits.length&&visits.every(v=>previous.some(p=>
    p.worldId===remap.get(v.worldId)&&JSON.stringify(p.values)===JSON.stringify(v.values)))
  })
  if(duplicate)continue
  const id=a.characters.some(x=>x.id===c.id)?uuid():c.id
  a.characters.push({...c,id,homeId,...(id===c.id?{}:{sourceId:c.id})})
  for(const v of visits)a.visits.push({characterId:id,worldId:remap.get(v.worldId)!,values:v.values})
 }
 return a.characters.length-before
}
