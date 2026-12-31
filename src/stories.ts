import {encounters} from './encounters'

type Choice='help'|'exploit'|'repair'
export type Stories={active:number,results:Record<number,Choice>,last:number}
type Player={stories:Stories,cash:number,rep:number}
export function readStories(raw?:Partial<Stories>):Stories{
 const results:Stories['results']={}
 for(const {npc} of encounters){
  const value=raw?.results?.[npc]
  if(value==='help'||value==='exploit'||value==='repair')results[npc]=value
 }
 const active=encounters.find(e=>e.npc===raw?.active&&!results[e.npc])?.npc??-1
 const last=encounters.find(e=>e.npc===raw?.last&&results[e.npc])?.npc??-1
 return {active,results,last}
}
export function offer(s:Stories,rng=Math.random){
 if(s.active!==-1)return false
 const pool=encounters.filter(e=>!s.results[e.npc])
 if(!pool.length)return false
 s.active=pool[Math.floor(rng()*pool.length)]!.npc
 return true
}
export function decide(p:Player,id:number,choice:Choice){
 const s=p.stories
 if(!encounters.some(e=>e.npc===id))return false
 if(choice==='repair'){
  if(s.results[id]!=='exploit'||p.cash<3)return false
  p.cash-=3;p.rep+=2
 }else{
  if(s.active!==id||s.results[id])return false
  if(choice==='help'){p.cash+=p.rep>=3?3:2;p.rep+=2}
  else{
   if(p.rep<=-3)return false
   p.cash+=3;p.rep-=3
  }
  s.active=-1
 }
 s.results[id]=choice;s.last=id
 return true
}
export function memory(p:Player,id:number){
 const e=encounters.find(e=>e.npc===id)
 const choice=p.stories.results[id]
 if(e&&choice)return choice==='repair'?'Dobrze, że pieniądze wróciły. Od dzisiaj gramy fair, co?':choice==='help'?e.thanks:e.regret
 if(p.stories.last!==-1){
  const last=p.stories.results[p.stories.last]
  if(last==='exploit')return 'Wieści szybko się niosą. Przy tobie lepiej pilnować portfela.'
  if(last==='repair')return 'Podobno udało się wyrównać rachunki. To się chwali.'
  return 'Sąsiedzi mówią, że można na ciebie liczyć.'
 }
 return p.rep>=3?'O, to ty pomagasz ludziom z osiedla!':p.rep<=-3?'Słyszałem różne rzeczy. Bez numerów, dobrze?':''
}
