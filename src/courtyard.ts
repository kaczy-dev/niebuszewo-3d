import {voiceAudio} from './sound'
import {landing} from './landing'
import * as T from 'three'
import {neighbours} from './neighbours'
import {person} from './people'

export function courtyard(scene:T.Scene,feet:T.Vector3,reward:()=>void,galazka?:()=>void,trader?:(index:number)=>void){
 const neighbour=person(0xa24242)
 const senior=person(0x696b79)
 const runner=person(0xf29436)
 runner.scale.setScalar(.81)
 neighbour.position.set(7.7,2.95,.22)
 neighbour.userData.window=true
 scene.add(neighbour,senior,runner)
 const host=person(0xec762a,3)
 host.name='Gospodarz imprezy na dachu'
 host.position.set(.84,12*2.88+.3525,2.38)
 scene.add(host)
 let nextInvite=0,waveUntil=0
 const windowFrame=new T.Group()
 windowFrame.position.set(8,4.49,.215)
 scene.add(windowFrame)
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
  m.position.set(x,y,z);m.castShadow=true;windowFrame.add(m)
  return m
 }
 box(-.32,0,0,1.15,1.39,.034,0x231e21)
 box(-.32,-.69,.13,1.24,.08,.42,0xd7d1bb)
 for(const side of [-1,1]){
  for(let i=0;i<4;i++)box(-.32+side*(.43+.036*i),.08,.04+i*.008,.055,1.24,.036,i%2?0xa4765d:0xc9977c)
 }
 const sash=box(-.97,0,.54,.055,1.39,1.05,0x759198)
 sash.rotation.y=-.18
 for(const y of [-.69,0,.69])box(-.97,y,.54,.072,.054,1.07,0xf2e5ce).rotation.y=-.18
 box(-1.06,0,1.05,.06,1.42,.06,0xe9e5d8)
 const purse=new T.Mesh(new T.BoxGeometry(.16,.11,.056),new T.MeshStandardMaterial({color:0x633924}))
 runner.getObjectByName('hand')!.add(purse)
 purse.position.set(.03,-.33,.04)
 const subtitle=document.createElement('div')
 subtitle.id='voices';document.querySelector('#hud')!.append(subtitle)
 const lines=['Zamknijcie te drzwi! Ja całego osiedla nie ogrzewam!',
  'Piłka znowu u mnie! Następna wraca z czynszem!',
  'Kto zostawił rower pod klatką? Zaraz nim jadę do pracy!']
 let time=0,until=0,round=0,stage='waiting',elapsed=0,next=6,call=2
 let muted=false,voice:SpeechSynthesisUtterance|undefined
 function silence(){
  if(voice&&'speechSynthesis' in window)window.speechSynthesis.cancel()
  voice=undefined
 }
 function say(name:string,text:string){
  subtitle.textContent=name+' · '+text
  until=time+3.6
  silence()
  if(!voiceAudio||muted||!('speechSynthesis' in window))return
  const polish=speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith('pl'))
  if(!polish.length)return
  voice=new SpeechSynthesisUtterance(text)
  voice.lang='pl-PL';voice.voice=polish[0];voice.rate=1.13
  voice.pitch=name.startsWith('Leon')||name==='Pan Józek'?.83:1.16;voice.volume=.64
  if(name==='Dach 43'){voice.pitch=1.07;voice.volume=1;voice.rate=1.05}
  speechSynthesis.speak(voice)
 }
 const halls=landing(scene,feet,say,reward)
 const neighbours96=neighbours(scene,feet,say,reward,galazka,trader)
 const route=[[-7,5.7],[17,5.7],[17,54],[-17,54],[-17,5.7]]
 function follow(actor:T.Group,distance:number,speed:number){
  for(let i=1;i<route.length;i++){
   const [x,z]=route[i-1],[u,v]=route[i]
   const length=Math.hypot(u-x,v-z)
   if(distance>length&&i<route.length-1){distance-=length;continue}
   const part=T.MathUtils.clamp(distance/length,0,1)
   actor.position.set(x+(u-x)*part,.025,z+(v-z)*part)
   actor.rotation.y=Math.atan2(u-x,v-z)
   actor.userData.speed=speed
   break
  }
 }
 const nearby=()=>feet.y<1&&feet.z>0&&feet.z<10&&Math.abs(feet.x)<18
 function action(){
  if(stage==='chase'&&feet.distanceTo(runner.position)<2.9)return 'Zawołaj'
  if(stage==='return'&&feet.distanceTo(senior.position)<3)return 'Oddaj portfel'
  if(time<until&&neighbour.userData.wave&&feet.distanceTo(neighbour.position)<7.8)return 'Odmachaj'
  return ''
 }
 function interact(){
  const choice=action()
  if(!choice)return false
  if(choice==='Odmachaj'){
   neighbour.userData.wave=false
   say('Pani Ela','O, chociaż jeden dobrze wychowany!')
  }else if(choice==='Zawołaj'){
   stage='return';elapsed=0;purse.visible=false
   runner.userData.speed=0
   say('Kuba','No dobra, masz. Oddaj panu Józkowi!')
  }else{
   stage='done';elapsed=0;reward()
   senior.userData.wave=true
   say('Pan Józek','Dzięki! Masz piątaka. Resztę trzymam w skarpecie.')
  }
  return true
 }
 function update(dt:number,free:boolean,primary=true,wave=false,crouched=false,landingWeight=0,dancing=false){
  time+=dt
  const audible=free&&feet.y<2&&feet.z>0
  host.visible=primary&&feet.z>1&&feet.distanceToSquared(host.position)<85**2
  if(host.visible){
   host.rotation.y=T.MathUtils.clamp(Math.atan2(feet.x-.84,Math.max(1,feet.z-2.38)),-.8,.8)
   host.userData.lookPitch=.36
   if(audible&&feet.z>12&&feet.z<50&&Math.abs(feet.x)<7&&time>until&&time>=nextInvite&&stage!=='return'){
    say('Dach 43','Dawajcie na imprezę na dachu!')
    nextInvite=time+55;waveUntil=time+3.6
   }
   host.userData.wave=time<waveUntil||time%11<2
  }
  if(!free||time>until){subtitle.textContent='';neighbour.userData.wave=false}
  if(!free&&voice)silence()
  neighbour.visible=feet.distanceTo(neighbour.position)<42
  neighbour.rotation.y=T.MathUtils.clamp(Math.atan2(feet.x-7.7,Math.max(1,feet.z)),-.62,.62)
  if(audible&&nearby()&&time>=call&&time>until&&stage==='waiting'){
   neighbour.userData.wave=true
   say('Pani Ela',lines[round%lines.length]);call=time+40
  }
  if(stage==='waiting'&&time>=next&&nearby()&&free&&time>until){
   stage='chase';elapsed=0;round++;purse.visible=true
   say('Pan Józek','Łapcie go! Zabrał mi portfel!')
  }
  neighbours96.update(dt,free,time>until&&(!nearby()||time>10)&&stage!=='return',wave,crouched)
  halls.update(dt,free&&primary,time>until,wave,crouched,landingWeight,dancing)
  const active=stage!=='waiting'
  senior.visible=runner.visible=active
  if(!active)return
  elapsed+=dt
  const speed=elapsed>30?2:4.2
  if(stage==='chase'){
   follow(runner,Math.min(elapsed,30)*4.2+Math.max(0,elapsed-30)*2+3,speed)
   follow(senior,elapsed*3.93,3.93)
   if(elapsed>35){
    stage='done';elapsed=0;purse.visible=false
    if(audible&&feet.distanceTo(runner.position)<18)say('Kuba','Dobra, oddaję! Ale kondycję to pan ma!')
   }
  }else{
   senior.userData.speed=runner.userData.speed=0
   senior.rotation.y=Math.atan2(feet.x-senior.position.x,feet.z-senior.position.z)
   runner.rotation.y=Math.atan2(senior.position.x-runner.position.x,senior.position.z-runner.position.z)
   if(elapsed>(stage==='done'?5:55)){
    stage='waiting';next=time+65;senior.userData.wave=false
    senior.visible=runner.visible=false
   }
  }
  if(audible&&time>until&&stage==='return')subtitle.textContent='Pan Józek · '+Math.round(feet.distanceTo(senior.position))+' m · Oddaj portfel'
  if(audible&&time>until&&stage==='chase'&&feet.distanceTo(runner.position)<20)subtitle.textContent='Dogonisz Kubę? · '+Math.round(feet.distanceTo(runner.position))+' m'
 }
 function capture(){
  return {stage,elapsed,round,delay:Math.max(0,next-time),runner:runner.position.toArray(),senior:senior.position.toArray()}
 }
 function restore(v:ReturnType<typeof capture>,seconds:number){
  if(!v||!['waiting','chase','return','done'].includes(v.stage)||!Number.isFinite(v.elapsed))return
  if(![v.runner,v.senior].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))return
  stage=v.stage;elapsed=v.elapsed;round=v.round
  if(stage!=='return'&&seconds>60){stage='waiting';elapsed=0}
  next=time+Math.max(2,v.delay-seconds)
  runner.position.fromArray(v.runner);senior.position.fromArray(v.senior)
  purse.visible=stage==='chase'
 }
 return {capture,restore,say,halls,neighbours96,action,interact,update,silence,get speaking(){return !!subtitle.textContent},mute(value:boolean){muted=value;if(value)silence()},
  get state(){return {locals:neighbours96.state,stage,runner:runner.position.toArray(),senior:senior.position.toArray()}}}
}
