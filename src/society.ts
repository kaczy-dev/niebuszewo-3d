export type SocietyEvent='antenna'|'shop-theft'|'shop-repaid'|'darek'
type Resident='janek'|'krysia'|'mirek'|'basia'|'halina'|'darek'|'rysiek'
type News={kind:SocietyEvent,id:string,from:Resident,to:Resident,due:number}
type Memory={trust:number,last:SocietyEvent,source:Resident,eventId:string}
export type SocietyState={
  time:number,seq:number,antenna:'idle'|'tuning'|'done',darek:boolean,debt:boolean,
  pending:News[],memory:Partial<Record<Resident,Memory>>,
  // Personal views of relationships among neighbours, separate from the wallet.
  ties:{janekMirek:number,basiaHalina:number,darekRysiek:number},
  recent:string[]
}
export function createSociety():SocietyState{
  return {time:0,seq:0,antenna:'idle',darek:false,debt:false,pending:[],memory:{},
    ties:{janekMirek:0,basiaHalina:0,darekRysiek:0},recent:[]}
}

// Conversations use an active-play clock. Each group has a recurring time
// to meet. No per-frame NPC search, timers or dialogue during loading.
const circles={
  ninth:{witness:'janek',listeners:['krysia','mirek'],period:18,phase:5},
  shop:{witness:'basia',listeners:['halina'],period:24,phase:10},
  canopy:{witness:'darek',listeners:['rysiek'],period:20,phase:8}
} as const
const trust=(n:number)=>Math.max(-5,Math.min(5,n))
function remember(s:SocietyState,who:Resident,last:SocietyEvent,source:Resident,eventId:string,delta:number){
  const before=s.memory[who]
  if(before?.eventId===eventId)return
  s.memory[who]={trust:trust((before?.trust??0)+delta),last,source,eventId}
}
function hear(s:SocietyState,n:News){
  if(n.to==='mirek')s.ties.janekMirek=-1
  if(n.to==='halina')s.ties.basiaHalina=1
  if(n.to==='rysiek')s.ties.darekRysiek=-1
  const jealous=n.to==='rysiek'||n.to==='mirek'
  remember(s,n.to,n.kind,n.from,n.id,jealous||n.kind==='shop-theft'?-1:1)
}
export type Society=ReturnType<typeof society>
export function society(state:SocietyState|(()=>SocietyState),save:()=>void){
  const read=typeof state==='function'?state:()=>state
  let notify:((event:SocietyEvent)=>void)|undefined
  function record(kind:SocietyEvent,eventId?:string){
    const s=read()
    if(eventId&&s.recent.includes(eventId))return false
    if(kind==='antenna'){
      if(s.antenna==='done')return false
      s.antenna='done'
    }else if(kind==='darek'){
      if(s.darek)return false
      s.darek=true
    }else{
      const theft=kind==='shop-theft'
      if(s.debt===theft)return false
      s.debt=theft
    }
    const group=kind==='antenna'?circles.ninth:kind==='darek'?circles.canopy:circles.shop
    const id=eventId??'local-'+(++s.seq)
    if(eventId){
      s.recent.push(eventId)
      if(s.recent.length>64)s.recent.shift()
    }
    const from=group.witness
    // Repeated theft never farms trust by paying it back.
    remember(s,from,kind,from,id,kind==='shop-theft'?-2:kind==='antenna'?2:1)
    // Settle a debt before the next meeting and nobody hears the accusation.
    if(kind==='shop-repaid'){
      s.pending=s.pending.filter(n=>n.kind!=='shop-theft')
      if(s.memory.halina?.last!=='shop-theft'){
        if(!eventId)notify?.(kind)
        return true
      }
    }
    const first=s.time+4
    const due=first+(group.phase-first%group.period+group.period)%group.period
    for(const to of group.listeners){
      s.pending=s.pending.filter(n=>n.to!==to)
      s.pending.push({kind,id,from,to,due:due+(to==='mirek'?3:0)})
    }
    // The caller persists the new memory and wallet in one save.
    if(!eventId)notify?.(kind)
    return true
  }
  function tick(dt:number){
    if(!(dt>0&&Number.isFinite(dt)))return
    const s=read()
    s.time+=dt
    let dirty=false
    for(let i=s.pending.length-1;i>=0;i--){
      const n=s.pending[i]
      if(n.due>s.time)continue
      hear(s,n)
      s.pending.splice(i,1)
      dirty=true
    }
    if(dirty)save()
  }
  function line(name:string){
    const {memory,ties}=read()
    switch(name){
      case 'Pan Janek':
        if(memory.janek?.last==='antenna')return 'Za tę antenę masz u mnie miejsce na kanapie. Wpadaj na mecz, tylko nie siadaj na pilocie!'
        break
      case 'Pani Krysia':
        if(memory.krysia?.last==='antenna')return 'Janek mówił, kto mu pomógł z anteną. Teraz cały pion wie, że był spalony!'
        break
      case 'Mirek':
        if(ties.janekMirek<0)return 'Janek ciebie zaprosił na mecz? A ja mu od mundialu trzymam antenę!'
        break
      case 'Pani Halina':
        if(memory.halina?.last==='shop-theft')return 'Basia z ANKI mówiła o batoniku. W tym bloku nawet wafelek ma świadków.'
        if(memory.halina?.last==='shop-repaid')return 'Basia potwierdziła, rachunek czysty. Odwołałam zebranie w sprawie batonika.'
        break
      case 'Rysiek':
        if(ties.darekRysiek<0)return 'Gałązka dał ci pół daszku? Przecież mi obiecał cały, jak przyniosę drabinę!'
        break
      case 'Darek Gałązka':
        if(ties.darekRysiek<0)return 'Pamiętam, kto mnie poratował. Rysiek zaznaczył swoją połowę daszku kredą.'
        if(memory.darek)return 'Pamiętam, kto mnie poratował. Masz miejsce pod daszkiem!'
        break
      case 'Pani Basia':
        if(memory.basia?.last==='shop-theft')return 'Najpierw rozliczmy tego batonika.'
        if(memory.basia?.last==='shop-repaid')return 'Rachunek wyrównany. Zaufanie jeszcze na remanencie.'
    }
  }
  return {record,tick,line,onRecord(fn:(event:SocietyEvent)=>void){notify=fn},
    get profile(){return read()},
    get antennaDone(){return read().antenna==='done'},
    get antennaStage(){return read().antenna},
    beginAntenna(){
      const s=read()
      if(s.antenna==='idle'){s.antenna='tuning';save()}
    }
  }
}
