import './cityRadio.css'

const hosts=[
 'Tu Szczecin dziewięćdziesiąt sześć. Złapaliśmy sygnał, teraz łapiemy tramwaj!',
 'Pozdrawiamy maszynistę z Niebuszewa. Machał nam wczoraj, dziś oddajemy machnięcie.',
 'Na Wałach Chrobrego wieje od Odry. Fryzurę na żel radzimy utrwalić drugi raz.',
 'Komunikat z boiska. Kto kopnął piłkę na balkon, ten idzie po nią z przeprosinami.',
 'Kto zostawił kasetę w radiu? Na stronie B mamy pół godziny odgłosów z klatki.',
 'Pozdrowienia dla pasażerów z placu Rodła. Wasz tramwaj właśnie odjechał, ale następny już dzwoni!'
]

const praise=[
 'Mazanowa potwierdza, że można na ciebie liczyć. Na dowód przez minutę nie wyglądała przez okno.',
 'Kaczak przyznał ci Złotą Siatkę za zasługi sąsiedzkie. Do odbioru w Ance, ziemniaki osobno.',
 'Na zebraniu wspólnoty ktoś powiedział o tobie coś miłego. Protokolant poprosił o powtórzenie.'
]
const warnings=[
 'Uwaga, wracasz na osiedle. Bruno schował już portfel. Teraz szuka spodni, w których go schował.',
 'Mazanowa uruchomiła monitoring. Na razie analogowy, dwie sąsiadki i lornetka.',
 'Kaczak wzywa cię na dywanik. Dywanik od rana wisi na trzepaku.'
]

import {voiceAudio} from './sound'

export function cityRadio(button:HTMLButtonElement,report:()=>string,reputation=()=>0){
 const dialog=document.createElement('dialog')
 dialog.id='cityRadio'
 dialog.setAttribute('aria-labelledby','radioName')
 dialog.innerHTML=`
 <div class="radio-head">
  <div><small>FIKCYJNA STACJA • UKF</small><h2 id="radioName">Szczecin <strong>96</strong></h2></div>
  <button type="button" class="radio-close" aria-label="Zamknij panel radia">×</button>
 </div>
 <div class="radio-scale" aria-hidden="true"><span>88</span><span>92</span><span>96</span><span>100</span><span>104</span></div>
 <div class="radio-screen" aria-live="polite" aria-atomic="true">
  <b></b><div class="radio-song"></div><div class="radio-report"></div>
 </div>
 <div class="radio-controls">
  <button class="radio-play" type="button">Włącz</button>
  <button class="radio-next" type="button">Dalej</button>
  <button class="radio-off" type="button">Wyłącz</button>
 </div>
 <label class="radio-level">Głośność <input type="range" min="0" max="100" value="65"><output>65%</output></label>
 <div class="radio-source">
  <button class="radio-dj" type="button">Serwis DJ-a</button>
  <button class="radio-load" type="button">Moje pliki</button>
  <input type="file" accept="audio/*" multiple hidden>
 </div>
 <div class="radio-help">Wybierz nagrania z urządzenia. Pliki pozostają na nim. Po zamknięciu panelu radio gra dalej.</div>`
 document.body.append(dialog)
 button.setAttribute('aria-haspopup','dialog')
 button.setAttribute('aria-controls',dialog.id)
 const node=<T extends HTMLElement=HTMLButtonElement>(name:string)=>dialog.querySelector<T>(name)!
 const play=node('.radio-play'),next=node('.radio-next'),off=node('.radio-off')
 const label=node<HTMLElement>('b'),song=node<HTMLElement>('.radio-song'),news=node<HTMLElement>('.radio-report')
 const level=node<HTMLInputElement>('input[type=range]'),files=node<HTMLInputElement>('input[type=file]')
 const audio=new Audio()
 audio.volume=.65
 const synth=window.speechSynthesis
 // Only use installed local voices. Always show the full report as text.
 const polish=()=>synth?.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith('pl'))
 let running=false,paused=false,index=0,edition=0,timer=0,url='',epoch=0
 let tracks:File[]=[]
 let lastRep=0,bulletin=0
 let voice:SpeechSynthesisUtterance|undefined
 function refresh(){
  dialog.classList.toggle('on-air',running&&!paused)
  label.textContent=!running?'Radio wyłączone':paused?'Pauza':tracks.length?'Kaseta • '+(index+1)+' / '+tracks.length:'Na antenie • 96,0 MHz'
  song.textContent=tracks[index]?.name||'Serwis miejski'
  play.textContent=!running?'Włącz':paused?'Wznów':'Pauza'
  off.disabled=!running
  next.disabled=!running
  button.dataset.onAir=String(running&&!paused)
 }
 function silence(){
  clearTimeout(timer)
  if(voice){voice=undefined;synth.cancel()}
  audio.volume=Number(level.value)/100
 }
 window.addEventListener('voices-off',()=>{
  if(voice){voice=undefined;synth.cancel();audio.volume=Number(level.value)/100}
 })
 function announce(){
  silence()
  const rep=reputation()
  const gossip=rep<0?warnings:praise
  const localNews=rep!==0&&(rep!==lastRep||edition%2===1)
  const line=localNews?'Radio Balkon. '+gossip[bulletin++%gossip.length]:hosts[edition%hosts.length]+' '+report()
  lastRep=rep;edition++
  const local=voiceAudio?polish():undefined
  news.textContent=line+(!voiceAudio||local?'':'  •  Brak lokalnego polskiego głosu.')
  if(local&&running&&!paused){
   const utterance=new SpeechSynthesisUtterance(line)
   voice=utterance
   utterance.voice=local;utterance.lang='pl-PL';utterance.rate=1.04
   utterance.volume=Number(level.value)/100
   utterance.onend=utterance.onerror=()=>{
    if(voice===utterance){voice=undefined;audio.volume=Number(level.value)/100}
   }
   audio.volume*=.28
   synth.speak(utterance)
  }
  if(running&&!paused)timer=window.setTimeout(announce,48000)
 }
 function release(){
  epoch++;audio.pause()
  if(url){
   audio.removeAttribute('src');audio.load()
   URL.revokeObjectURL(url);url=''
  }
 }
 function resume(){
  running=true;paused=false
  if(tracks.length){
   if(!url){url=URL.createObjectURL(tracks[index]);audio.src=url}
   const ticket=++epoch
   void audio.play().catch(()=>{
    if(ticket!==epoch)return
    paused=true;silence()
    news.textContent='Nie można odtworzyć pliku. Wybierz inny lub spróbuj ponownie.'
    refresh()
   })
  }
  refresh()
  if(tracks.length)timer=window.setTimeout(announce,48000)
  else announce()
 }
 function advance(){
  if(!running)return
  silence()
  if(tracks.length){release();index=(index+1)%tracks.length;news.textContent=''}
  resume()
 }
 function stop(){
  running=paused=false;silence();release()
  news.textContent='';refresh()
 }
 audio.onended=advance
 play.onclick=()=>{
  if(!running||paused){resume();return}
  paused=true;epoch++;audio.pause();silence();refresh()
 }
 next.onclick=advance
 off.onclick=stop
 level.oninput=()=>{
  audio.volume=Number(level.value)/100*(voice?.28:1)
  node<HTMLOutputElement>('output').value=level.value+'%'
 }
 level.onchange=()=>{if(voice)announce()}
 node('.radio-dj').onclick=()=>{
  if(!running||paused){resume();if(!tracks.length)return}
  announce()
 }
 node('.radio-load').onclick=()=>files.click()
 files.onchange=()=>{
  const selected=Array.from(files.files??[])
  if(!selected.length)return
  stop();tracks=selected;index=0;files.value='';resume()
 }
 node('.radio-close').onclick=()=>dialog.close()
 button.addEventListener('click',()=>{
  if(!running)news.textContent=report()
  dialog.showModal()
 })
 dialog.addEventListener('keydown',e=>e.stopPropagation())
 dialog.addEventListener('pointerdown',e=>e.stopPropagation())
 window.addEventListener('pagehide',stop)
 refresh()
}
