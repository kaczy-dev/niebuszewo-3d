import type {Pose} from './room'

// Text is resolved locally. Actor IDs and private balances never appear in
// broadcasts. A slot labels a live action, but is not a permanent identity.
const labels={
 antenna:'Pan Janek ma obraz na dziewiątym piętrze',
 'shop-theft':'ANKA · Pani Basia zauważyła kradzież',
 'shop-repaid':'ANKA · Rachunek wyrównany',
 darek:'Darek Gałązka dostał pomoc przed klatką'
}
export type SocialKind=keyof typeof labels
type Entry={id:string,seq:number,kind:SocialKind,slot:number}
type Saved=Entry&{actor:string}
export type SocialWire=Entry&{local:boolean}
export type SocialEvent=SocialWire&{label:string,replay:boolean}
export type SocialHooks={
 store:Store
 characterId:()=>string
 worldId:()=>string
 enter:(worldId:string)=>void
 exit:()=>void
 event:(e:SocialEvent)=>void
}
export const socialId=(id:unknown):id is string=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(id)
function validKind(kind:unknown):kind is SocialKind{
 return typeof kind==='string'&&Object.prototype.hasOwnProperty.call(labels,kind)
}
function validEntry(e:Entry){
 return e&&socialId(e.id)&&Number.isSafeInteger(e.seq)&&e.seq>0&&validKind(e.kind)&&Number.isInteger(e.slot)&&e.slot>=0&&e.slot<5
}
function near(kind:SocialKind,p:Pose){
 if(!p||p[9]!==0||p[10]!==-1)return false
 const [x,y,z]=p
 if(kind==='antenna')return Math.abs(y-25.92)<.55&&Math.hypot(x+1.43,z+.86)<2.5
 if(Math.abs(y)>.55||z<=0)return false
 return kind==='darek'?Math.hypot(x+3.55,z-1.65)<3:Math.hypot(x-22,z-2.4)<2.7
}

const limit=64
type Store={getItem:(key:string)=>string|null,setItem:(key:string,value:string)=>void}
const key='syncSocial96'
export function socialLedger(store:Store){
 let rows:Saved[]=[]
 try{
  const saved=JSON.parse(store.getItem(key)??'[]')
  if(Array.isArray(saved)&&saved.length<=limit&&saved.every((e,i)=>validEntry(e)&&socialId(e.actor)&&(!i||e.seq===saved[i-1].seq+1)))rows=saved
 }catch{/* A broken notice history must not prevent joining. */}
 const view=(e:Saved,actor:string):SocialWire=>({id:e.id,kind:e.kind,slot:e.slot,seq:e.seq,local:e.actor===actor})
 return {
  snapshot:(actor:string)=>rows.map(e=>view(e,actor)),
  get sequence(){return rows.at(-1)?.seq??0},
  accept(actor:string,slot:number,p:Pose,kind:unknown,id:unknown){
   if(!socialId(actor)||!socialId(id)||!validKind(kind)||!near(kind,p)||rows.some(e=>e.id===id))return
   const e={id,kind,actor,slot,seq:(rows.at(-1)?.seq??0)+1}
   if(!validEntry(e))return
   rows.push(e)
   if(rows.length>limit)rows.shift()
   try{store.setItem(key,JSON.stringify(rows))}catch{/* Still share within this session. */}
   return (recipient:string)=>view(e,recipient)
  }
 }
}

// Replaying a snapshot updates the public history only. Rewards belong to
// the separate per-character quest record, never to arrival of a packet.
export function socialFeed(apply:(e:SocialEvent)=>void){
 let seq=0
 function emit(e:SocialWire,replay:boolean){
  seq=e.seq
  apply({id:e.id,seq,slot:e.slot,kind:e.kind,local:e.local,label:labels[e.kind],replay})
 }
 const valid=(e:SocialWire)=>validEntry(e)&&typeof e.local==='boolean'
 return {
  get sequence(){return seq},
  reset(){seq=0},
  restore(history:unknown){
   if(!Array.isArray(history)||history.length>limit||!history.every((e,i)=>valid(e)&&(!i||e.seq===history[i-1].seq+1)))return false
   for(const e of history)if(e.seq>seq)emit(e,true)
   return true
  },
  receive(e:SocialWire){
   if(!valid(e)||e.seq>seq+1)return false
   if(e.seq>seq)emit(e,false)
   return true
  }
 }
}
