import type {TableHost,Reply,TableRequest} from './tableHost'
import type {DataConnection,Peer} from 'peerjs'
import {socialFeed,socialId,socialLedger,type SocialHooks,type SocialKind,type SocialWire} from './syncSocial'
import {peerBadge} from './peerMarkers'
import {field} from './pitchFrame'
import {deckHeight} from './roofSpace'
import {validFleet,type VehicleState} from "./vehicles"
// Pose[10]: on foot -1, driving 0/1/2, requesting 3/4/5. Only the host grants seats.
export type Pose=[number,number,number,number,number,number,number,number,number,number,number]
export type Snapshot={event:[number,number,number,number],vehicles:VehicleState[],ball:number[],bots:number[][],match:boolean,score:number[],period:number,season:number,rain:boolean,door:boolean,visited:number}
export const botSlots=[-1,3,1,4,0]
export const red=(slot:number)=>slot===1||slot===3
const valid=(a:unknown,size:number):a is number[]=>Array.isArray(a)&&a.length===size&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<20000)
function pose(a:unknown):a is Pose{
 return valid(a,11)&&[-1,0,1,2,3,4,5].includes(a[10])&&Number.isInteger(a[9])&&a[9]>=0&&[0,1,2].includes(a[8])&&[0,1,2,3].includes(a[7])&&a[5]>=0&&a[5]<=1&&a[6]>=0&&a[6]<=1&&Math.abs(a[0])<=13500&&a[2]>=-18000&&a[2]<=9200&&a[1]>=-5&&a[1]<40
}
export const signals=['Chodź tu','Pomocy','Podaj','Winda 43','Dach 43','Boisko','7. piętro 43','ANKA','Pod Sumem'] as const
// Both peers resolve landmarks locally. The first three wire IDs stay unchanged.
export function signalTarget(index:number,caller?:Pose):Pose|undefined{
 switch(signals[index]){
  case 'Chodź tu':return caller
  case 'Winda 43':return [2.22,0,-2.03,0,0,0,0,0,0,0,-1]
  case 'Dach 43':return [8.5,deckHeight(8.5,-3.8),-3.8,0,0,0,0,0,0,0,-1]
  case 'Boisko':return [field.x,field.y,field.z,0,0,0,0,0,0,0,-1]
  case '7. piętro 43':return [0,7*2.88,-1.7,0,0,0,0,0,0,0,-1]
  case 'ANKA':return [22,0,15.5,0,0,0,0,0,0,0,-1]
  case 'Pod Sumem':return [-27,0,14,0,0,0,0,0,0,0,-1]
 }
}
const signalDuration=3000
export function signalGate(){
 const next=new Map<number,number>()
 return {
  accept(id:number,signal:number,now:number){
   if(!Number.isInteger(id)||id<0||id>=5||!Number.isInteger(signal)||signal<0||signal>=signals.length)return false
   if(now<(next.get(id)??0))return false
   next.set(id,now+signalDuration)
   return true
  },
  clear(id?:number){if(id===undefined)next.clear();else next.delete(id)}
 }
}

export type Meeting={id:number,x:number,z:number,hall:number,until:number}
type Invitation={id:number,point:Pose,remaining:number}
export function rendezvous(){
 let current:Meeting|undefined
 let height=0,togetherSince=-1,announced=false,cohort=0
 function present(p:Pose,point:Meeting){
  return p[9]===point.hall&&Math.abs(p[1]-height)<1.6&&(p[0]-point.x)**2+(p[2]-point.z)**2<=9
 }
 return {
  mark(id:number,position:Pose,now:number,index=0){
   if(!Number.isInteger(id)||id<0||id>=5||!pose(position))return
   current={id,x:position[0],z:position[2],hall:position[9],until:now+(index===0?30000:90000)}
   height=position[1]
   togetherSince=-1;announced=false
  },
  invitation(now:number):Invitation|undefined{
   if(!current||current.until<=now)return
   const {id,x,z,hall,until}=current
   return {id,point:[x,height,z,0,0,0,0,0,0,hall,-1],remaining:until-now}
  },
  restore(invite:Invitation|undefined,now:number){
   if(!invite||!Number.isInteger(invite.id)||invite.id<0||invite.id>=5||
      !pose(invite.point)||!Number.isFinite(invite.remaining)||invite.remaining<=0||invite.remaining>90000)return
   const [x,y,z]=invite.point
   current={id:invite.id,x,z,hall:invite.point[9],until:now+invite.remaining}
   height=y;togetherSince=-1;announced=false
  },
  // Only the host decides. Ignore menu spawns and brief crossings of the pin.
  gathered(players:ReadonlyMap<number,Pose>,ready:ReadonlySet<number>,hostPlaying:boolean,now:number){
   if(!current||now>=current.until||announced)return false
   if(!hostPlaying||players.size<2||!players.has(0)){togetherSince=-1;return false}
   let members=0
   for(const [id,p] of players){
    members|=1<<id
    if((id!==0&&!ready.has(id))||!present(p,current)){togetherSince=-1;return false}
   }
   // A late arrival must stay for the full dwell time too.
   if(togetherSince<0||members!==cohort){togetherSince=now;cohort=members}
   if(now-togetherSince<600)return false
   announced=true
   return true
  },
  at(hall:number,now:number){
   if(current&&current.until<=now)current=undefined
   return current?.hall===hall?current:undefined
  },
  missing(players:ReadonlyMap<number,Pose>,now:number){
   if(!current||now>=current.until)return []
   const ids:number[]=[]
   for(const [id,p] of players)if(!present(p,current))ids.push(id+1)
   return ids.sort((a,b)=>a-b)
  },
  timeLeft(now:number){
   return current?Math.max(0,Math.ceil((current.until-now)/1000)):0
  },
  cancel(slot:number,now:number){
   if(slot!==0||!current||current.until<=now)return false
   current=undefined
   return true
  },
  progress(local:Pose,players:ReadonlyMap<number,Pose>,now:number){
   if(!current||now>=current.until||local[9]!==current.hall)return ''
   const {x,z}=current
   let count=0
   for(const p of players.values()){
    if(present(p,current))count++
   }
   const distance=Math.hypot(local[0]-x,local[2]-z)
   const direction=Math.abs(height-local[1])>=1.6
    ? (height>local[1]?'↑':'↓')+Math.round(Math.abs(height-local[1]))+' m'
    : distance<=3?'✓':Math.ceil(distance)+' m'
   return ' · ⚑ '+direction+' · '+count+'/'+players.size
  },
  clear(id?:number){
   if(id===undefined||current?.id===id)current=undefined
   // A new connection can reuse this slot before the next host tick.
   if(id!==undefined&&(cohort&(1<<id)))togetherSince=-1
  }
 }
}

type Packet={table?:TableRequest,reply?:Reply,type:string,worldId?:string,history?:SocialWire[],socialSeq?:number,notice:SocialWire,kind:unknown,id:unknown,signal:number,slot:number,players:[number,Pose][],pose:Pose,world:Snapshot,power:number,playing:boolean,ready:number[],meeting?:Invitation}
export function room(read:()=>Pose,snapshot:()=>Snapshot,apply:(s:Snapshot,id:number)=>void,
 action:(id:number,p:Pose,kind:string,power:number)=>void,reset:()=>void,welcome:(slot:number)=>void,playing:()=>boolean,vehicleUpdate:(id:number,pose?:Pose)=>void,hooks?:SocialHooks){
 let peer:Peer|undefined,link:DataConnection|undefined,slot=-1,code='',timer=0,last=0,attempt=0
 const guests=new Map<number,DataConnection>(),players=new Map<number,Pose>()
 const ready=new Set<number>()
 const panel=document.querySelector<HTMLDialogElement>('#online')!
 const input=panel.querySelector<HTMLInputElement>('input')!
 const status=panel.querySelector('output')!,badge=document.querySelector<HTMLElement>('#roomBadge')!
 const button=(id:string)=>document.querySelector<HTMLButtonElement>('#'+id)!
 const send=(c:DataConnection|undefined,data:object)=>{if(c?.open&&c.dataChannel.bufferedAmount<64000)c.send(data)}
 // Signals are separate one-shot packets. No extra data on the pose stream.
 const gate=signalGate(),meeting=rendezvous()
 const actors=new Map<number,string>()
 const feed=socialFeed(e=>hooks?.event(e))
 let ledger:ReturnType<typeof socialLedger>|undefined,home='',resyncAfter=0
 let tableHost:TableHost|undefined
 let receiveTable:((reply:Reply)=>void)|undefined
 let chain=Promise.resolve()
 function tableAction(id:number,request:TableRequest){
  if(slot>0){link?.send({type:'table',table:request});return}
  const token=attempt,conn=guests.get(id)
  chain=chain.then(async()=>{
   const {TableHost}=await import('./tableHost')
   if(token!==attempt||slot!==0||id!==0&&(!conn||guests.get(id)!==conn))return
   tableHost??=new TableHost((p,reply)=>{
    if(!p)receiveTable?.(reply)
    else guests.get(p)?.send({type:'table',reply})
   })
   tableHost.receive(id,request)
  }).catch(()=>{receiveTable?.('Nie udało się otworzyć stołu.')})
 }
 function hostLedger(){
  if(!hooks)return
  const world=hooks.worldId()
  if(!ledger||home!==world){
   home=world
   ledger=socialLedger(hooks.store)
   feed.reset()
   feed.restore(ledger.snapshot(hooks.characterId()))
  }
  return ledger
 }
 function publish(actor:string,id:number,p:Pose,kind:unknown,request:unknown){
  if(!hooks)return false
  const project=hostLedger()?.accept(actor,id,p,kind,request)
  if(!project)return false
  feed.receive(project(hooks.characterId()))
  for(const [player,c] of guests)send(c,{type:'notice',notice:project(actors.get(player)??'')})
  return true
 }
 function social(kind:SocialKind){
  if(!hooks)return false
  const id=crypto.randomUUID()
  if(slot<=0)return publish(hooks.characterId(),0,read(),kind,id)
  if(!link?.open)return false
  // Reliable channel, unlike disposable movement samples. The host checks
  // against the last pose it accepted for this connection, not this message.
  link.send({type:'social',id,kind})
  return true
 }
 function requestHistory(){
  if(performance.now()<resyncAfter||!link?.open)return
  resyncAfter=performance.now()+1000
  send(link,{type:'history'})
 }
 const banner=document.createElement('div'),choices=document.createElement('div')
 banner.id='teamSignal';banner.setAttribute('role','status')
 choices.id='teamChoices';choices.hidden=true
 badge.after(banner,choices)
 badge.setAttribute('role','button');badge.setAttribute('aria-controls',choices.id)
 badge.setAttribute('aria-expanded','false');badge.title='Sygnały do graczy'
 let hideTimer=0,choiceTimer=0
 function show(id:number,index:number|null|'gathered'){
  const sender=peerBadge(id)
  banner.textContent=index==='gathered'?'✓ Cała ekipa na miejscu!':index===null?'Gospodarz odwołał zbiórkę':sender.label+' · '+signals[index]
  banner.style.borderColor=index==='gathered'?'#86ecb2':sender.color
  clearTimeout(hideTimer)
  hideTimer=window.setTimeout(()=>{banner.textContent=''},signalDuration)
 }
 function relay(id:number,index:number,where?:Pose){
  if(!gate.accept(id,index,performance.now()))return false
  show(id,index)
  // A single frozen pose travels with a call, never on every world frame.
  const point=index===0?(id===0?read():pose(where)?where:players.get(id)):undefined
  const target=signalTarget(index,point)
  if(target)meeting.mark(id,target,performance.now(),index)
  for(const c of guests.values())send(c,{type:'signal',slot:id,signal:index,pose:point})
  return true
 }
 function signal(index:number){
  if(slot===0)return relay(0,index)
  if(slot<0||!link?.open||!gate.accept(slot,index,performance.now()))return false
  send(link,{type:'signal',signal:index,pose:index===0?read():undefined})
  return true
 }
 function closeChoices(){
  clearTimeout(choiceTimer);choices.hidden=true;badge.setAttribute('aria-expanded','false')
 }
 function toggleChoices(){
  if(!choices.hidden||slot<0){closeChoices();return}
  refreshCancel()
  choices.hidden=false;badge.setAttribute('aria-expanded','true')
  choiceTimer=window.setTimeout(closeChoices,5500)
 }
 badge.onclick=toggleChoices
 badge.onkeydown=e=>{
  if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();if(!e.repeat)toggleChoices()}
 }
 signals.forEach((text,index)=>{
  const item=document.createElement('button')
  item.textContent=text
  item.onclick=()=>{signal(index);closeChoices()}
  choices.append(item)
 })
 const attendance=document.createElement('div')
 attendance.id='meetingAttendance'
 attendance.hidden=true
 choices.append(attendance)
 const cancel=document.createElement('button')
 cancel.id='cancelMeeting'
 cancel.setAttribute('aria-label','Odwołaj zbiórkę')
 cancel.hidden=true
 choices.append(cancel)
 function refreshCancel(){
  const now=performance.now(),seconds=meeting.timeLeft(now)
  attendance.hidden=!seconds
  if(seconds){
   const absent=meeting.missing(players,now)
   const summary=seconds+' s · '+(absent.length?'Brakuje graczy nr '+absent.join(', '):'Wszyscy na miejscu')
   if(attendance.textContent!==summary)attendance.textContent=summary
  }
  cancel.hidden=slot!==0||!seconds
  const label='Odwołaj zbiórkę'
  if(seconds&&cancel.textContent!==label)cancel.textContent=label
 }
 cancel.onclick=()=>{
  closeChoices()
  if(!meeting.cancel(slot,performance.now()))return
  updateBadge()
  show(0,null)
  // A separate host message keeps signal IDs stable and works immediately
  // even when a player has called the wrong meeting during the cooldown.
  for(const c of guests.values())if(c.open)c.send({type:'cancelMeeting'})
 }
 function updateBadge(){
  const local=players.get(slot)
  const progress=local?meeting.progress(local,players,performance.now()):''
  const text=slot>=0?code+' · '+players.size+'/5'+progress:''
  if(badge.textContent!==text)badge.textContent=text
  const title=progress?'Sygnały · odległość do zbiórki i liczba graczy na miejscu':'Sygnały do graczy'
  if(badge.title!==title)badge.title=title
 }
 function ui(message='',busy=false){
  const active=slot>=0
  badge.tabIndex=active?0:-1
  status.textContent=message||(active?'Kod '+code+' · '+players.size+'/5 · '+(slot?'Gracz '+(slot+1):'Gospodarz'):'')
  updateBadge()
  button('leave').hidden=!active&&!busy
  button('host').disabled=button('join').disabled=input.disabled=busy||active
  button('enter').hidden=button('invite').hidden=!active
  button('room').textContent=active?'Online · '+players.size+'/5':'Multiplayer'
 }
 function leave(message=''){
  tableHost=undefined;receiveTable?.('Pokój zamknięty.')
  ++attempt;clearInterval(timer);timer=0
  closeChoices();gate.clear();meeting.clear();clearTimeout(hideTimer);banner.textContent=''
  const was=slot>=0,visiting=slot>0
  actors.clear();feed.reset();ledger=undefined;resyncAfter=0
  for(const c of guests.values())send(c,{type:'end'})
  guests.clear();players.clear();ready.clear();slot=-1;link=undefined
  peer?.destroy();peer=undefined
  if(visiting)hooks?.exit()
  if(was)reset()
  ui(message)
 }
 function tick(){
  if(slot<0)return
  if(!choices.hidden)refreshCancel()
  const p=read()
  players.set(slot,p)
  if(meeting.at(p[9],performance.now()))updateBadge()
  else if(badge.title!=='Sygnały do graczy')badge.title='Sygnały do graczy'
  if(slot===0){
   if(meeting.gathered(players,ready,playing(),performance.now())){
    show(0,'gathered')
    for(const c of guests.values())send(c,{type:'gathered'})
   }
   if(!guests.size)return
   const frame={type:'frame',socialSeq:ledger?.sequence,players:Array.from(players),ready:Array.from(ready),world:snapshot()}
   for(const c of guests.values())send(c,frame)
  }else{
   if(performance.now()-last>15000){leave('Utracono połączenie. Dołącz ponownie kodem.');return}
   send(link,{type:'move',pose:p,playing:playing()})
  }
 }
 function accept(c:DataConnection,token:number){
  let id=-1,previous=0,historyAfter=0,active=false
  const drop=()=>{if(guests.get(id)===c){tableHost?.leave(id);guests.delete(id);actors.delete(id);players.delete(id);gate.clear(id);meeting.clear(id);ready.delete(id);vehicleUpdate(id);ui()}}
  c.on('close',drop);c.on('error',drop)
  c.on('open',()=>{
   if(token!==attempt||slot!==0){c.close();return}
   id=[1,2,3,4].find(i=>!guests.has(i))??-1
   if(id<0){send(c,{type:'full'});setTimeout(()=>c.close(),500);return}
   const actor=c.metadata?.characterId
   if(hooks&&socialId(actor)){
    if(actor===hooks.characterId()||Array.from(actors.values()).includes(actor)){
     send(c,{type:'duplicate'});setTimeout(()=>c.close(),500);return
    }
    actors.set(id,actor)
   }
   guests.set(id,c);players.set(id,[id*1.1,0,6,0,0,0,0,0,0,0,-1]);ui()
   send(c,{type:'welcome',slot:id,worldId:hooks?.worldId(),history:hostLedger()?.snapshot(actors.get(id)??''),meeting:meeting.invitation(performance.now())})
  })
  c.on('data',data=>{
   const m=data as Packet
   if(!m||guests.get(id)!==c)return
   if(m.type==='table'&&m.table){tableAction(id,m.table);return}
   // The connection determines the sender. Ignore any client-supplied slot.
   if(m.type==='history'){
    if(hooks&&performance.now()>=historyAfter){
     historyAfter=performance.now()+800
     send(c,{type:'history',history:hostLedger()?.snapshot(actors.get(id)??'')})
    }
    return
   }
   if(m.type==='social'){
    const actor=actors.get(id),p=players.get(id)
    // Dialogue pauses movement; require a genuine prior playing sample.
    if(actor&&active&&p&&performance.now()-previous>=140&&publish(actor,id,p,m.kind,m.id))previous=performance.now()
    return
   }
   if(m.type==='signal'){relay(id,m.signal,m.pose);return}
   if(!pose(m.pose))return
   if(m.type==='move'){
    players.set(id,m.pose)
    vehicleUpdate(id,m.pose)
    if(m.playing===true){ready.add(id);active=true}
    else ready.delete(id)
    return
   }
   if(performance.now()-previous<140)return
   previous=performance.now()
   if(['shot','pass','tackle','door'].includes(m.type)&&Number.isFinite(m.power))action(id,m.pose,m.type,Math.max(0,Math.min(1,m.power)))
  })
 }
 function receive(data:unknown){
  const m=data as Packet
  if(!m)return
  if(m.type==='table'&&m.reply&&slot>0){receiveTable?.(m.reply);return}
  if(m.type==='duplicate')return leave('Ta postać już jest w pokoju. Wybierz inną.')
  if(m.type==='full')return leave('Pokój pełny · zajęto 5 z 5 miejsc.')
  if(m.type==='end')return leave('Gospodarz zakończył sesję.')
  if(m.type==='welcome'&&slot<0&&[1,2,3,4].includes(m.slot)){
   if(hooks){
    if(!socialId(m.worldId)||!Array.isArray(m.history))return leave('Wersje gry są różne. Odśwież obie strony.')
    hooks.enter(m.worldId)
   }
   slot=m.slot
   if(hooks&&!feed.restore(m.history))return leave('Błąd historii osiedla.')
   welcome(slot);players.set(slot,read());last=performance.now()
   meeting.restore(m.meeting,last)
   ui();return
  }
  if(slot>0&&hooks){
   if(m.type==='history'){feed.restore(m.history);return}
   if(m.type==='notice'){if(!feed.receive(m.notice))requestHistory();return}
   if(m.type==='frame'&&typeof m.socialSeq==='number'&&m.socialSeq>feed.sequence)requestHistory()
  }
  if(slot>0&&m.type==='gathered'){
   if(meeting.timeLeft(performance.now()))show(0,'gathered')
   return
  }
  if(slot>0&&m.type==='cancelMeeting'){
   meeting.clear()
   updateBadge()
   show(0,null)
   return
  }
  if(slot>0&&m.type==='signal'){
   if(players.has(m.slot)&&Number.isInteger(m.signal)&&m.signal>=0&&m.signal<signals.length){
    show(m.slot,m.signal)
    const target=signalTarget(m.signal,m.pose??players.get(m.slot))
    if(target)meeting.mark(m.slot,target,performance.now(),m.signal)
   }
   return
  }
  if(slot<=0||m.type!=='frame'||!Array.isArray(m.players)||m.players.length>5)return
  const w=m.world
  if(!w||!valid(w.event,4)||!Number.isInteger(w.event[0])||![0,1,2].includes(w.event[1])||!Number.isInteger(w.event[2])||w.event[2]<0||w.event[2]>6||w.event[3]<0||!validFleet(w.vehicles)||![0,1,2].includes(w.period)||typeof w.match!=='boolean'||typeof w.rain!=='boolean'||typeof w.door!=='boolean'||!Number.isInteger(w.visited)||w.visited<0||w.visited>7||!valid(w.ball,3)||!valid(w.score,2)||!Array.isArray(w.bots)||w.bots.length!==5||!w.bots.every(b=>valid(b,4))||![0,1,2,3].includes(w.season))return
  const count=players.size
  players.clear()
  ready.clear()
  if(Array.isArray(m.ready)&&m.ready.length<=4)for(const id of m.ready)if([1,2,3,4].includes(id))ready.add(id)
  for(const row of m.players)if(Array.isArray(row)&&[0,1,2,3,4].includes(row[0])&&pose(row[1]))players.set(row[0],row[1])
  for(let i=0;i<5;i++)if(!players.has(i))meeting.clear(i)
  if(count!==players.size)ui()
  last=performance.now();apply(w,slot)
 }
 async function start(host:boolean){
  if(!host&&!/^[A-Z0-9]{6}$/.test(input.value.trim().toUpperCase())){ui('Wpisz sześć znaków kodu.');return}
  leave()
  const token=attempt
  code=host?Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join(''):input.value.trim().toUpperCase()
  input.value=code;ui('Łączenie…',true)
  const fail=(msg:string)=>{if(token===attempt)leave(msg)}
  setTimeout(()=>{if(slot<0)fail('Brak połączenia. Sprawdź kod lub sieć.')},20000)
  try{
   const {Peer}=await import('peerjs')
   if(token!==attempt)return
   const name='niebo96-v7-'+code
   const node=peer=new Peer(host?name:name+'-'+crypto.randomUUID(),{secure:true})
   node.on('connection',c=>accept(c,token))
   node.on('error',e=>{
    if(slot>=0&&e.type!=='network'&&e.type!=='server-error')return
    if(slot<0)fail(e.type==='peer-unavailable'?'Nie znaleziono pokoju.':'Nie udało się połączyć. Spróbuj ponownie.')
   })
   node.on('disconnected',()=>{if(!node.destroyed&&token===attempt)setTimeout(()=>{if(node.disconnected&&!node.destroyed)node.reconnect()},1500)})
   node.on('open',()=>{
    if(token!==attempt||timer)return
    if(host){slot=0;players.set(0,read());hostLedger();ui()}
    else{
     const c=link=node.connect(name,{reliable:true,serialization:'json',metadata:{characterId:hooks?.characterId()}})
     c.on('data',data=>{if(token===attempt&&link===c)receive(data)})
     c.on('close',()=>fail('Rozłączono. Możesz dołączyć ponownie.'))
     c.on('error',()=>fail('Połączenie niedostępne.'))
    }
    timer=window.setInterval(tick,67)
   })
  }catch{fail('Nie udało się uruchomić sieci.')}
 }
 const invite=location.hash.match(/^#pokoj=([A-Z0-9]{6})$/i)
 if(invite){
  input.value=invite[1].toUpperCase()
  history.replaceState(null,'',location.pathname+location.search)
  panel.showModal()
 }
 input.onkeydown=e=>{if(e.key==='Enter')button('join').click()}
 button('invite').onclick=async()=>{
  try{
   await navigator.clipboard.writeText(location.origin+location.pathname+'#pokoj='+code)
   button('invite').textContent='Skopiowano'
   setTimeout(()=>button('invite').textContent='Kopiuj link',2000)
  }catch{status.textContent='Przekaż znajomym kod '+code}
 }
 button('room').onclick=()=>panel.showModal()
 button('host').onclick=()=>void start(true)
 button('join').onclick=()=>void start(false)
 button('leave').onclick=()=>leave()
 button('enter').onclick=()=>{panel.close();button('go').click()}
 button('dismiss').onclick=()=>panel.close()
 addEventListener('pagehide',()=>leave())
 ui()
 return {table:(r:TableRequest)=>tableAction(0,r),listenTables(fn?:typeof receiveTable){receiveTable=fn},social,meetingAt:(hall:number)=>meeting.at(hall,performance.now()),players,ready,signal,toggleChoices,closeChoices,get slot(){return slot},get guest(){return slot>0},get active(){return slot>=0},
  send:(type:string,power=0)=>send(link,{type,power,pose:read()})}
}
