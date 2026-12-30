import type {Vector3} from 'three'
import {locals,spots} from './pub'

export function life(feet:Vector3, pause:()=>void,resume:()=>void,toast:(s:string)=>void){
 const box=document.createElement('dialog');box.id='quest';document.body.append(box)
 const song=new Audio('/parkiet.wav');song.loop=true;song.volume=0
 let muted=false,active=false,hidden=-1,job=-1,timer=0,ride=false,seat=false
 let target=0
 const titles=['Sprint','Celność','Rytm']
 const progress={xp:[0,0,0],done:[] as number[]}
 try{Object.assign(progress,JSON.parse(localStorage.getItem('osiedle96')||'{}'))}catch{}
 const goals:[string,number,number][]=[['Pub Pod Sumem',-27,14],['Klatka 43',0,1.7],['Boisko',0,16],['Plac zabaw',25,20],['Rower',2.4,.64],...locals.map(([name,x,z])=>[name,x,z] as [string,number,number])]
 const intro=[
 'Postawiłem na stole dwa zera. To mój wynik i zawartość alkoholu. Trafiaj w złote pole szybciej ode mnie!',
 'Mam dwie kasety. Na jednej same hity, na drugiej komunia kuzyna. Sprawdźmy, co się wylosowało. Trafiaj w złote pole!',
 'Licz do dziesięciu! Tylko bez „raz, dwa, dziesięć”, bo tym razem sprawdzam. Poszukaj mnie za boiskiem albo obok placu zabaw.',
 'Ktoś zmył połowę kredy. Pokaż, jak skaczesz w klasy. Wybierz pola od 1 do 8 po kolei.',
 'Papier, kamień, nożyce. Jak wygram, niesiesz mi siatkę z ziemniakami. Do dwóch zwycięstw!',
 'Mam tu automat z przyszłości. Podobno w telefonach nie będzie klawiszy! Kliknij dopiero, gdy zobaczysz zielone pole.',
 'Co na osiedlu ma cztery nogi, stoi pod blokiem, a w sobotę dostaje dywanem po głowie?'
 ]
 const dist=(x:number,z:number)=>Math.hypot(feet.x-x,feet.z-z,feet.y)
 function nearby(){return locals.findIndex(([,x,z],i)=>i===2&&hidden>=0?dist(spots[hidden]![0],spots[hidden]![1])<2.6:dist(x,z)<2.45)}
 function bench(){return [14,27,37,48].find(z=>dist(Math.sign(feet.x)*20,z)<1.9)}
 const save=()=>{try{localStorage.setItem('osiedle96',JSON.stringify(progress))}catch{}}
 function close(){clearInterval(timer);box.close();resume()}
 function page(title:string,body:string,buttons:[string,()=>void][]){
  clearInterval(timer)
  if(!box.open){pause();box.showModal()}
  song.pause()
  box.innerHTML='<small>NIEBUSZEWO  /  LATO 96</small><h2>'+title+'</h2><div class="copy">'+body+'</div><nav></nav>'
  const nav=box.querySelector('nav')!
  for(const [text,fn] of buttons){const b=document.createElement('button');b.textContent=text;b.onclick=fn;nav.append(b)}
  const b=document.createElement('button');b.className='close';b.textContent='×';b.setAttribute('aria-label','Zamknij');b.onclick=close;box.append(b)
 }
 box.oncancel=e=>{e.preventDefault();close()}
 function finish(win:boolean,line:string){
  const skill=[1,2,0,0,1,1,2][job]!
  if(win){progress.xp[skill]=Math.min(5,progress.xp[skill]!+1);if(!progress.done.includes(job))progress.done.push(job);save()}
  page(win?'Brawo!':'Jeszcze raz?',line+(win?'<br><b>'+titles[skill]+' · '+progress.xp[skill]+'/5</b>':''),[[win?'Dalej':'Spróbuj ponownie',win?close:begin],['Zadania',journal]])
 }
 function begin(){
  if(job===2){hidden=Math.floor(Math.random()*spots.length);target=7;close();toast('Darek się schował. Szukaj wokół boiska!');return}
  if(job===6){page('Zagadka Romka',intro[6]!,['Maluch','Trzepak','Pies sąsiada'].map((s,i)=>[s,()=>finish(i===1,i===1?'Trzepak! Kariera w administracji stoi otworem.':'Nie ten lokator.')]));return}
  if(job===4){
   let a=0,b=0
   function round(line:string){
    page('Ty '+a+' : '+b+' Mirek',line,['Papier','Kamień','Nożyce'].map((s,i,all)=>[s,()=>{
     const r=Math.floor(Math.random()*3)
     if((r-i+3)%3===1)a++;else if(i!==r)b++
     if(a===2||b===2)finish(a===2,a===2?'Dobra, sam poniosę ziemniaki.':'No to łap za siatkę!')
     else round('Mirek wybrał '+all[r]!.toLowerCase()+'. '+(i===r?'Remis!':'Gramy dalej.'))
    }]))
   }round('Wybierz gest.');return
  }
  if(job===3){
   let next=1
   const order=[1,2,3,4,5,6,7,8]
   for(let i=7;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j]!,order[i]!]}
   page('Klasy','<b id="next">Skocz na 1</b><div id="grid"></div>',[])
   for(const i of order){
    const b=document.createElement('button');b.textContent=String(i)
    b.onclick=()=>{if(i!==next)return finish(false,'Noga na linii!');b.disabled=true;next++;if(next>8)finish(true,'Kreda cała, podwórko twoje!');else box.querySelector('#next')!.textContent='Skocz na '+next}
    box.querySelector('#grid')!.append(b)
   }return
  }
  if(job===5){
   let go=0
   page('Test refleksu','Zaczekaj na zielony sygnał.',[['Czekaj…',()=>{
    const ms=Math.round(performance.now()-go)
    if(!go)return finish(false,'Falstart! Zielone miało być na ekranie, nie na drzewie.')
    finish(ms<650,ms+' ms. '+(ms<650?'Szybciej niż pilot od telewizora!':'Za wolno!'))
   }]])
   timer=window.setTimeout(()=>{const b=box.querySelector('nav button') as HTMLElement;b.style.background='#6cffa2';b.textContent='TERAZ!';go=performance.now()},1200+Math.random()*2400)
   return
  }
  const dance=job===1
  let score=0,locked=0
  const start=performance.now(),seconds=dance?16:12
  const hitWidth=.16+.016*progress.xp[dance?2:1]!
  const pos=()=>.5+.47*Math.sin((performance.now()-start)*Math.PI/500-Math.PI/2)
  page(dance?'Król parkietu':'Przepij Pana Fisza · 0,0%','<b id="time"></b><div class="meter"><div></div><i></i></div><span id="feedback">Traf 6 razy w złote pole.</span>',[[dance?'Krok!':'Łyk 0,0%',()=>{
   if(performance.now()-start>=seconds*1000||performance.now()<locked)return
   locked=performance.now()+340
   const good=Math.abs(pos()-.5)<=hitWidth
   if(good)score++
   box.querySelector('#feedback')!.textContent=good?'W punkt!':'Pudło!'
   if(score===6)finish(true,dance?'Kaseta się skończyła, ale parkiet wciąż cały.':'Fisz odstawia kufel. „Remis! Tylko ty pierwszy.”')
  }]])
  if(dance&&!muted){song.currentTime=0;void song.play().catch(()=>{})}
  const zone=box.querySelector('.meter div') as HTMLElement
  zone.style.width=(hitWidth*200)+'%'
  timer=window.setInterval(()=>{
   const time=seconds-(performance.now()-start)/1000
   if(time<=0)return finish(false,dance?'Kaseta wciągnięta!':'Fisz był szybszy.')
   box.querySelector('#time')!.textContent=score+'/6  ·  '+time.toFixed(1)+' s'
   ;(box.querySelector('.meter i') as HTMLElement).style.left=pos()*100+'%'
  },20)
 }
 function journal(){
  page('Osiedlowe sprawy','<div class="skills">'+titles.map((s,i)=>s+' '+progress.xp[i]+'/5').join(' · ')+'</div>Sprint zwiększa prędkość biegu. Celność i rytm poszerzają pola trafień w pubie. Wybierz cel na mapie.',
  goals.map(([name],i)=>[(i>=5?(progress.done.includes(i-5)?'✓ ':'')+name+' · '+locals[i-5]![4]:name),()=>{target=i;close();toast('Cel: '+name)}]))
 }
 function action(){
  if(ride)return 'Zsiądź'
  if(seat)return 'Wstań'
  if(dist(goals[4]![1],goals[4]![2])<1.6)return 'Wsiądź na rower'
  const n=nearby()
  if(n>=0)return n===2&&hidden>=0?'Złap Darka':'Rozmawiaj · '+locals[n]![0]
  if(bench())return 'Usiądź'
  return ''
 }
 function interact(){
  const s=action()
  if(!s)return false
  if(ride){ride=false;goals[4]![1]=feet.x;goals[4]![2]=feet.z}
  else if(seat)seat=false
  else if(s.startsWith('Wsiądź'))ride=true
  else if(s==='Usiądź')seat=true
  else{
   job=nearby()
   if(job===2&&hidden>=0){hidden=-1;target=0;finish(true,'Darek: „Widziałeś mnie? To przez te odblaski od mamy!”')}
   else page(locals[job]![0],intro[job]!,[[locals[job]![4],begin],['Może później',close]])
  }return true
 }
 function play(value:boolean){
  active=value
  if(value&&!muted)void song.play().catch(()=>{})
  else song.pause()
 }
 return {action,interact,journal,play,toggle:()=>{muted=!muted;play(active)},
  get riding(){return ride},get sitting(){return seat},get bench(){return bench()},get hidden(){return hidden},
  get boost(){return progress.xp[0]!* .25},get goal():[string,number,number]{return hidden>=0&&target===7?[dist(spots[hidden]![0],spots[hidden]![1])<7?'Gorąco!':dist(spots[hidden]![0],spots[hidden]![1])<16?'Ciepło…':'Szukaj Darka',Math.round(spots[hidden]![0]/20)*20,Math.round(spots[hidden]![1]/20)*20]:goals[target]!},get bike(){return goals[4]!},
  update(){song.volume=muted?0:Math.min(.48,Math.max(0,(22-dist(-24,17))*.028))}}
}
