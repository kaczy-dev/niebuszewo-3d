import {localWalk,routine} from './routines'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {person} from './people'
import type {Goal} from './street'
import type {Deed} from './social'

type Point=[number,number]
type Say=(name:string,text:string)=>void
const {damp,clamp,smoothstep}=T.MathUtils
const leonLine='Pić, jebać i nikogo się nie bać!'
const names=['Mazanowa','Leon · IV piętro','Matan','Bruno','Kaczak · Król osiedla','Gigi','Rudzik','Szatan · 7 klasa','Łysy · Szef Niebuszewa','Darek Gałązka','Bolo','Kosa','Baryła','Jola','Witek','Renia','Zbyszek']

function handset(){
 const parts:T.BoxGeometry[]=[]
 function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
  const shape=new T.BoxGeometry(w,h,d).translate(x,y,z)
  const color=new T.Color(tint)
  const attr=new T.Float32BufferAttribute(new Float32Array(shape.attributes.position.count*3),3)
  for(let i=0;i<attr.count;i++)attr.setXYZ(i,color.r,color.g,color.b)
  shape.setAttribute('color',attr)
  parts.push(shape)
 }
 box(0,0,0,.068,.168,.042,0x262b35)
 box(.023,.111,0,.012,.06,.012,0x181818)
 box(0,.037,-.022,.052,.034,.004,0xabc879)
 box(0,.067,-.022,.036,.008,.004,0x0b1214)
 for(let row=0;row<4;row++)for(let col=-1;col<=1;col++)
  box(col*.018,.004-row*.017,-.022,.013,.01,.004,0xb5b6b3)
 const phone=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.48}))
 phone.name='Telefon Gigi'
 phone.position.set(-.03,-.324,.063)
 phone.rotation.set(1.05,.46,0)
 return phone
}

function stroll(actor:T.Group,points:Point[],pace:number){
 let next=1
 actor.position.set(points[0][0],.023,points[0][1])
 actor.rotation.y=Math.atan2(points[1][0]-points[0][0],points[1][1]-points[0][1])
 return (dt:number,stop:boolean,feet:T.Vector3)=>{
  const p=actor.position,[x,z]=points[next],dx=x-p.x,dz=z-p.z
  const d=Math.hypot(dx,dz)
  const speed=damp(actor.userData.speed,stop?0:pace,8,dt)
  if(d<.08)next=(next+1)%points.length
  else{
   const move=Math.min(d,dt*speed)/d
   p.x+=move*dx;p.z+=move*dz
  }
  const angle=(stop?Math.atan2(feet.x-p.x,feet.z-p.z):Math.atan2(dx,dz))-actor.rotation.y
  actor.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-7*dt))
  actor.userData.speed=speed
 }
}

export function neighbours(scene:T.Scene,feet:T.Vector3,say:Say,reward:()=>void,galazka?:()=>void,trader?:(index:number)=>void){
 const residents=[0x863353,0x916944,0xa65a28,0x344c39].map(c=>person(c))
 const [maz,leon,matan,bruno]=residents
 const kids=[person(0x2887a0),person(0xe4c043)]
 const king=person(0x502956,3)
 const gigi=person(0x356fa2,1)
 gigi.scale.set(1.1,.9,1.14)
 // Reuse the bent-elbow grip for the chunky 1990s handset.
 gigi.userData.beer=true
 const phone=handset()
 gigi.getObjectByName('hand')!.add(phone)
 const rudzik=person(0x964127,4)
 rudzik.position.set(-24,.023,34)
 rudzik.rotation.y=Math.PI/2
 rudzik.userData.smoker=true
 const pupil=person(0x2887a0,1)
 pupil.position.set(26,.023,34)
 pupil.rotation.y=-Math.PI/2
 pupil.scale.setScalar(.81)
 const coach=person(0x174d45,28)
 coach.name='Łysy'
 const coachWalk=stroll(coach,[[17.54,16],[17.54,25],[18.46,25],[18.46,16]],.88)
 let lesson=0,teachingUntil=0,waiting:T.Group|undefined
 let tipUntil=0,nextTip=0,tip=0
 const tips=[
  'Bruno, podajesz wewnętrzną stroną stopy. Zewnętrzną otwierasz drzwi do klatki!',
  'Najpierw głowa do góry, potem podanie. Latarnia nie gra w naszej drużynie!'
 ]
 const darek=person(0x75452f,29)
 darek.name='Darek Gałązka'
 darek.position.set(-3.55,.023,1.65)
 darek.rotation.y=.6
 darek.userData.beer=true
 let nextAsk=0,ask=0
 const traders=[0x702d2b,0x263345,0x495136].map((shirt,i)=>{
  const m=person(shirt,50+i)
  m.name=names[i+10]
  m.position.set([-4.9,-6.25,-7.55][i],.027,[2.45,1.52,2.34][i])
  m.rotation.y=[-.95,.12,.88][i]
  m.scale.set([1,.96,1.15][i],[1,1.055,.99][i],1)
  return m
 })
 const routes:Point[][]=[
  [[-12,3.5],[-17,3.5],[-17,12],[-17,3.5]],
  [[17.1,13],[17.1,24]],
  [[-26.5,9],[-26.5,3.4],[-18.6,3.4],[-26.5,3.4]],
  [[-18.5,21],[-18.5,10]]
 ]
 const locals=[0xa34b89,0x325986,0xb25233,0x637237].map((shirt,i)=>{
  const actor=person(shirt,34+i)
  actor.name=names[13+i]
  actor.position.set(routes[i][0][0],.023,routes[i][0][1])
  return {actor,walk:localWalk(routes[i],.76+i*.09)}
 })
 residents.push(king,gigi,rudzik,pupil,coach,darek,...traders,...locals.map(l=>l.actor))
 const chalk=new T.Mesh(new T.BoxGeometry(.13,.035,.035),new T.MeshStandardMaterial({color:0xffe786}))
 chalk.name='Kreda szkolna'
 chalk.position.set(26,.065,35.65)
 chalk.visible=false
 chalk.userData.warmup=true
 scene.add(chalk)
 let homework=0
 const callWalk=stroll(gigi,[[-17.6,24],[-17.6,47],[-18.4,47],[-18.4,13],[-17.6,13]],1.15)
 let shout=0
 const patrol=stroll(king,[[18.35,29],[18.35,47],[17.55,47],[17.55,29]],.84)
 kids[0].scale.setScalar(.73);kids[1].scale.setScalar(.79)
 residents.forEach((m,i)=>m.userData.targetName=names[i].split(" · ")[0])
 scene.add(...residents,...kids)
 const goals:Goal[]=names.map(name=>[name,0,0])
 const walkLeon=stroll(leon,[[10,3.54],[15,3.54],[15,4.36],[-14,4.36],[-14,3.54]],1.04)
 const walkMatan=stroll(matan,[[-23,3.4],[-22,3.4],[-18.45,3.4],[-18.45,53],[-17.6,53],[-17.6,4],[-26.5,4],[-26.5,10],[-27.48,10],[-27.48,3.4]],1.18)
 let trainerTime=0,drinks=0,score='',lastLine=-1
 const bench=new T.Group()
 const reserve=person(0x244d9b,78)
 reserve.userData.pose='sit'
 reserve.position.set(12.45,.025,30.64);reserve.rotation.y=-Math.PI/2
 bench.visible=reserve.visible=false
 scene.add(bench,reserve)
 const plank=new T.BoxGeometry()
 for(const [x,y,z,w,h,d] of [[12.45,.43,30,.56,.11,3.8],[12.72,.79,30,.08,.51,3.8],[12.45,.2,28.6,.41,.4,.15],[12.45,.2,31.4,.41,.4,.15]]){
  const piece=new T.Mesh(plank,new T.MeshLambertMaterial({color:y>.3?0x84472b:0x444746}))
  piece.position.set(x,y,z);piece.scale.set(w,h,d);bench.add(piece)
 }
 const walkBruno=stroll(bruno,[[18.35,21],[18.35,55.55],[-17,55.55],[-17,54.7],[17.46,54.7],[17.46,4],[18.35,4]],1.26)
 const labels=names.map((name,i)=>{
  const c=document.createElement('canvas');c.width=384;c.height=76
  const pen=c.getContext('2d')!
  pen.fillStyle='#19282eec';pen.fillRect(0,0,384,76)
  pen.fillStyle='#ffda91';pen.fillRect(0,70,384,6)
  pen.font='bold 41px Arial';pen.textAlign='center';pen.fillText(name,192,50,360)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const sign=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  sign.userData.warmup=true
  sign.position.y=2.06;residents[i].add(sign);return sign
 })
 const cylinder=new T.CylinderGeometry(1,1,1,12)
 const enamel=new Map<number,T.MeshStandardMaterial>()
 function prop(group:T.Object3D,r:number,h:number,y:number,color:number){
  if(!enamel.has(color))enamel.set(color,new T.MeshStandardMaterial({color,roughness:.36}))
  const piece=new T.Mesh(cylinder,enamel.get(color))
  piece.scale.set(r,h,r);piece.position.y=y;group.add(piece)
 }
 for(const man of [matan,bruno,darek,...traders]){
  man.userData.beer=true
  const can=new T.Group()
  man.getObjectByName('hand')!.add(can);can.position.set(-.022,-.34,.056)
  can.rotation.x=1.26
  prop(can,.042,.168,0,man===darek?0x274884:man===matan?0x337042:0x9b3226)
  for(const s of [-1,1])prop(can,.043,.012,.08*s,0xd1d2c9)
  prop(can,.043,.065,.005,0xf1c87d)
  prop(can,.044,.017,.004,0x603827)
  can.name='can'
 }
 bruno.userData.smoker=true
 const cig=new T.Group()
 bruno.getObjectByName('leftHand')!.add(cig)
 cig.position.set(-.017,-.341,.021);cig.rotation.z=1.2
 prop(cig,.006,.087,.044,0xf5ebd6);prop(cig,.0065,.027,.014,0xb27636)
 prop(cig,.0065,.009,.087,0xff6824)
 const stub=cig.clone()
 rudzik.getObjectByName('leftHand')!.add(stub)
 let watch:number|undefined,won=false
 const can=bruno.getObjectByName('can')!
 const pocket=bruno.getObjectByName('chest')!
 const hand=bruno.getObjectByName('hand')!
 let tucked=false,hide=0,clock=0,nextVoice=0,wasNear=false,scolded=false
 let floor=false,landingTime=0
 const outside=new T.Vector3(),held=new T.Vector3(-.022,-.34,.056)
 const conversations=[
  ['Ciszej tam! Ja ten mecz słyszę przez dwa zamknięte okna!','Do domu, bo zaraz będę sędziować!'],
  [leonLine,'Czwarte piętro. Jak winda stoi, to mam trening.'],
  ['Nie stoję pod sklepem. Robię rundę honorową.','Z pubu na boisko i z powrotem. Taka moja liga.'],
  ['Piwo? To kieszeń tak odstaje.','Nie widziałeś zapalniczki? Moja też poszła na spacer.'],
  ['Król jest jeden. A klucze do pralni i tak ma Mazanowa.','Cisza nocna od dziesiątej. Dekret królewski!'],
  ['JA NIE KRZYCZĘ! To ty masz cicho ustawione!','Mam jedną kreskę. Jak stanę na palcach, mam dwie!'],
  ['Stoper pożyczony od wuefisty. Od dwóch lat.','Mój rekord? Pięć sekund w cztery i pół!'],
  ['Z matmy mam już plus. Pionową kreskę sam dorysowałem!','Tablica czysta, sumienie prawie.'],
  ['Przy podaniu patrz na kolegę. Piłka i tak wie, jak wygląda.','Po stracie wracaj za piłką. Od machania rękami jest wiatrak.'],
  ['Masz złotówkę? Do miliona brakuje mi już tylko miliona!','Postawisz piwo? Ja postawię puszkę. Tu, na murku.']
 ]
 const visits=names.map(()=>0)
 let truce=0
 const gossip=[
  ['Witek trzyma miejsce w kolejce. Do czego? Jeszcze nie wiadomo.','Gazety już nie kupuję. Z okna mam lepsze wiadomości.'],
  ['Sędzia kalosz! A nie, to moje buty.','Tu nawet gołębie grają na skrzydle.'],
  ['W pubie karaoke. Ostatnio śpiewał nawet alarm w maluchu.','Ktoś przewinął kasetę długopisem i teraz gra od tyłu.'],
  ['Rower mam na dwa zamki. Oba klucze w tej samej kurtce.','Na tej ławce zapadło więcej decyzji niż w urzędzie.']
 ]
 const errands=[
  ['Poczta pantoflowa','Powiedz Zbyszkowi, że zebranie jest jutro!','Jutro? To dzisiaj mogę spokojnie pospać.',3],
  ['Mecz pod blokiem','Zanieś Joli gwizdek. Dziś ona sędziuje!','Wreszcie! Pierwsza żółta za trzepanie dywanu.',0],
  ['Kaseta na sobotę','Podrzuć Witkowi kasetę na rozgrzewkę.','Aerobik dla seniorów?! Dobra, puszczę dwa razy szybciej.',1],
  ['Klucze z ławki','Oddaj Reni klucze. Trzeci raz w tym tygodniu!','Dzięki! Teraz jeszcze muszę znaleźć malucha.',2]
 ] as const
 const eventGoal:Goal=['',0,0]
 let event=-1,recipient=-1,remaining=0,rest=6,announced=false
 function pointEvent(){
  const p=locals[recipient].actor.position
  eventGoal[0]='★ '+names[13+recipient]+' · '+(recipient===event?errands[event][0]:'Dostarcz')+' · '+Math.ceil(remaining)+' s'
  eventGoal[1]=p.x;eventGoal[2]=p.z
 }
 function finishEvent(){
  recipient=-1;rest=32;eventGoal[0]=''
 }
 let period=()=>0,news:()=>[string,string]=()=>['Co słychać?','Po staremu.']
 let exchange:{a:number,b:number,reply:string,due:number,answered?:number}|undefined
 let nextChat=0,previous='',banter=0
 const smallTalk=[
  ['Kto ostatni widział mój trzepak?','Stoi tam od budowy bloku. Spróbuj wyjrzeć przez okno.'],
  ['Znowu winda stoi?','Nie, teraz odpoczywa. Od wtorku.'],
  ['Dzisiaj u Fisza wieczór poezji.','Znowu czyta na głos listę dłużników?'],
  ['Basia mówi, że jutro będzie kawa.','To dobrze, bo kolejka już jest.']
 ] as const
 const pairs=[[0,3],[0,2]] as const
 function chat(j:number){
  nextVoice=clock+6
  if(j!==recipient){
   const visit=visits[13+j]++
   const personal=recall(names[j+13])
   say(names[j+13],personal&&visit%2===0?personal:visit%3===0?routine(j,period())[3]:visit%3===1?news()[0]:gossip[j][visit%2])
   return
  }
  const task=errands[event]
  if(j===event){
   recipient=task[3];remaining=100;pointEvent()
   say(names[j+13],task[1])
  }else{
   finishEvent();reward();say(names[j+13],task[2]+' +5 zł')
  }
 }
 function train(dt:number,match:boolean,result:string,live:boolean){
  if(!match&&!trainerTime)return
  if(!trainerTime){
   score=result;tucked=false;hide=0
   bruno.userData.speed=0
   bruno.position.set(12.45,.025,30)
   bruno.rotation.y=-Math.PI/2
  }
  trainerTime+=live?dt:0
  bench.visible=feet.distanceToSquared(bruno.position)<55**2
  reserve.visible=bench.visible&&drinks<5
  if(drinks>=5)return
  const phase=trainerTime%16
  const slap=Math.max(0,1-Math.abs(phase-8)*3)
  bruno.userData.pose='sit'
  bruno.userData.sip=phase>12&&phase<14
  bruno.userData.slap=slap
  reserve.userData.lookPitch=slap*.6
  reserve.userData.lean=slap*.32
  cig.scale.y=1-(trainerTime%7)/9
  bruno.userData.puff=phase<11?Math.max(0,Math.sin(trainerTime*1.65)):0
  const line=Math.floor(trainerTime/16)
  if(match&&live&&(score!==result||line>lastLine&&phase>=7.8)){
   if(bench.visible&&feet.distanceToSquared(bruno.position)<24**2){
    say('Trener Bruno',score!==result?'Gol! Widzicie, jak się słucha trenera?!':
     ['Ty, drewniaku! Podaj, zanim ci korzenie wyrosną!','Kryj go! Co ty, miejsce w kolejce trzymasz?!','Na skrzydło, gamonie! To nie wycieczka do spożywczaka!'][line%3])
   }
   score=result;lastLine=line
  }
  drinks=Math.floor((trainerTime+2)/16)
  if(drinks>=5){
   bruno.userData.pose=undefined;bruno.userData.smoker=false;bruno.userData.puff=0;bruno.userData.sip=false
   bruno.rotation.set(Math.PI/2,0,0)
   bruno.position.set(12.45,.72,29.05)
   cig.visible=false;reserve.visible=false
   if(bench.visible&&live)say('Trener Bruno','Przerwa taktyczna. Budzić mnie po finale…')
  }
 }
 function nearest(){
  if(waiting&&waiting.visible&&feet.distanceToSquared(waiting.position)<=2.1**2)return residents.indexOf(waiting)
  let best=-1,limit=2.25
  residents.forEach((m,i)=>{
   const distance=m===pupil&&homework===1&&chalk.position.distanceTo(feet)<.95?0:m.position.distanceTo(feet)
   if(distance<limit&&(feet.z>0||i===1&&floor)){limit=distance;best=i}
  })
  return best
 }
 let recall:(name:string)=>string=()=>''
 function talk(){
  const i=nearest()
  if(i<0)return false
  if(i===3&&trainerTime){say('Bruno',drinks>=5?'Chrrr… spalony…':'Podawaj przed zawodnika, a nie za niego!');return true}
  if(i>=13){chat(i-13);return true}
  if(i>=10){trader?.(i-10);return true}
  let line=conversations[i][visits[i]++%2]
  if(residents[i]===darek&&galazka){
   nextAsk=clock+35;nextVoice=clock+5;galazka();return true
  }
  if(residents[i]===coach){
   teachingUntil=clock+4
   if(lesson===0){lesson=1;line='Lekcja pierwsza! Otwórz „Gesty” i wybierz „Pomachaj”.'}
   else if(lesson===1)line='Wybierz machanie w gestach. Ręka do góry, jak po ostatni chleb w Ance!'
   else if(lesson===2)line='Teraz kucnij przy mnie. Nisko na nogach, jak bramkarz!'
   else if(lesson===3){lesson=4;reward();line='Masz piątaka i dyplom. Dyplom ustny, bo drukarka jest u Kaczaka.'}
  }else if(residents[i]===pupil&&homework<2){
   if(homework===0){
    homework=1;chalk.visible=true
    line='Dyżur w klasie! Znajdź żółtą kredę przy południowym słupku trzepaka.'
   }else if(chalk.position.distanceTo(feet)<.95){
    homework=2;chalk.visible=false;reward()
    line='Jest kreda! Masz piątaka. Teraz muszę zgubić sprawdzian.'
   }else line='Podejdź do południowego słupka i wybierz „Podnieś kredę”.'
  }else if(i===6&&!won){
   if(watch===undefined){
    watch=clock
    line='Start! Odlicz w głowie 5 sekund i wciśnij Stop. Masz pół sekundy zapasu!'
   }else{
    const time=clock-watch
    watch=undefined
    const result=time.toFixed(2).replace('.',',')+' s. '
    won=Math.abs(time-5)<=.5
    if(won){reward();line=result+'Masz piątaka! Ja przez ten czas nawet nie znalazłem zapałek.'}
    else line=result+(time<5?'Falstart!':'Przespałeś przystanek!')+' Jeszcze raz?'
   }
  }else if(i===4&&truce<2){
   truce=1
   line='Spytaj Mazanową przy dzieciakach, do której wolno grać.'
  }else if(i===0&&truce===1){
   truce=2
   line='Do dwudziestej! Potem serial. Powiedz Kaczakowi!'
  }else if(i===4&&truce===2){
   truce=3;reward()
   line='Do ósmej gramy, potem oglądamy! Masz piątaka.'
  }
  if(conversations[i].includes(line)&&visits[i]%2===1)line=recall(names[i])||line
  say(names[i],line);nextVoice=clock+7
  return true
 }
 const recoil=residents.map(()=>0)
 function encounter(){
  const i=nearest()
  if(i<0||residents[i]===pupil)return
  return {name:names[i],talk,react(deed:Deed){
   if(deed==='hit')recoil[i]=.65
   nextVoice=clock+5
  }}
 }
 function update(dt:number,free:boolean,canSpeak:boolean,wave=false,crouched=false){
  clock+=dt
  const upstairs=Math.abs(feet.x)<3.5&&feet.z<0&&feet.z> -9&&Math.abs(feet.y-11.52)<1.32
  if(upstairs!==floor){
   if(upstairs){outside.copy(leon.position);landingTime=0}
   else leon.position.copy(outside)
   floor=upstairs
  }
  const near=free?nearest():-1
  const outdoors=free&&feet.z>0&&Math.abs(feet.y)<2
  if(outdoors&&recipient<0&&(rest-=dt)<=0){
   event=event<0?Math.floor(Math.random()*4):(event+1+Math.floor(Math.random()*3))%4
   recipient=event;remaining=90;announced=false
  }
  const phaseOfDay=period()
  if(exchange){
   const {a,b,due,reply}=exchange
   if(!outdoors||near===13+a||near===13+b||waiting||feet.distanceToSquared(locals[b].actor.position)>144||clock>due+5)exchange=undefined
   else if(exchange.answered!==undefined){
    if(clock-exchange.answered>=3.2)exchange=undefined
   }else if(clock>=due&&canSpeak&&clock>=nextVoice){
    say(names[13+b],reply);nextVoice=clock+5;exchange.answered=clock
   }
  }else if(outdoors&&canSpeak&&near<0&&!waiting&&clock>=nextChat&&clock>=nextVoice){
   for(const [a,b] of pairs){
    const p=locals[a].actor.position,q=locals[b].actor.position
    if(p.distanceToSquared(q)>8||feet.distanceToSquared(p)>100||feet.distanceToSquared(q)>100)continue
    const [opening,response]=news()
    const repeat=opening===previous
    const topic=smallTalk[banter%smallTalk.length]!
    if(repeat)banter++
    previous=opening
    say(names[13+a],repeat?topic[0]:opening)
    exchange={a,b,due:clock+4,reply:repeat?topic[1]:response}
    nextVoice=clock+4;nextChat=clock+32
    break
   }
  }
  locals.forEach(({actor,walk},j)=>{
   const p=actor.position,x=p.x,z=p.z
   const other=exchange&&(exchange.a===j?exchange.b:exchange.b===j?exchange.a:-1)
   const chatting=other!==undefined&&other>=0
   const paused=near===13+j||waiting===actor
   const speed=walk.step(p,dt,phaseOfDay,j,paused||chatting)
   const look=paused?feet:chatting?locals[other!].actor.position:null
   if(look||p.x!==x||p.z!==z){
    const turn=(look?Math.atan2(look.x-p.x,look.z-p.z):Math.atan2(p.x-x,p.z-z))-actor.rotation.y
    actor.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-7*dt))
   }
   actor.userData.speed=damp(actor.userData.speed,speed,9,dt)
   const task=walk.busy&&!paused&&!chatting?routine(j,phaseOfDay)[2]:0
   // Keep both neighbours facing each other through the reply. The
   // listener acknowledges the line without mimicking the speaker.
   const turnTime=chatting?clock-(exchange!.answered??(exchange!.due-4)):0
   const speaking=chatting&&j===(exchange!.answered===undefined?exchange!.a:exchange!.b)
   actor.userData.talk=chatting?(speaking?turnTime:-1):undefined
   actor.userData.lookPitch=chatting&&!speaking&&turnTime>.82&&turnTime<1.38
    ?.115*Math.sin((turnTime-.82)*Math.PI/.56)**2:0
   actor.userData.collect=task===3||speaking&&turnTime<.92
   actor.userData.dance=task===2
   actor.userData.lookYaw=walk.busy&&!paused&&!chatting ? .47*Math.sin(clock*1.6):0
   actor.userData.wave=task===1&&clock%4<1.5||outdoors&&recipient===j&&p.distanceToSquared(feet)<100&&clock%5<1.6
  })
  if(recipient>=0){
   if(outdoors)remaining-=dt
   pointEvent()
   if(remaining<=0){
    finishEvent()
    if(canSpeak)say('Osiedle','Koniec czasu. Sąsiedzi już to załatwili.')
   }else if(outdoors&&!announced&&canSpeak&&clock>nextVoice){
    say('Osiedle',eventGoal[0]+' · Cele → Prowadź')
    announced=true;nextVoice=clock+8
   }
  }
  const distance=darek.position.distanceToSquared(feet)
  if(distance<18**2){
   const visitor=feet.z>0&&distance<5**2
   const other=matan.position.distanceToSquared(darek.position)<leon.position.distanceToSquared(darek.position)?matan:leon
   const listener=visitor?feet:other.position
   const passing=!visitor&&listener.distanceToSquared(darek.position)<3.6**2
   const angle=(visitor||passing?Math.atan2(listener.x-darek.position.x,listener.z-darek.position.z):.6)-darek.rotation.y
   darek.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-5*dt))
   darek.userData.sip=clock%9<1.7&&near!==9
   if(free&&canSpeak&&clock>nextVoice&&clock>nextAsk&&!darek.userData.sip&&(visitor||passing&&distance<8**2)){
    say(darek.name,conversations[9][ask++%2]);nextAsk=clock+32;nextVoice=clock+6
   }
  }else darek.userData.sip=false
  const studying=near===8
  if(studying&&((lesson===1&&wave)||(lesson===2&&crouched&&!wave))){
   lesson++;teachingUntil=clock+4;nextVoice=clock+6
   say(names[8],lesson===2?'Dobra! Teraz kucnij jak bramkarz.':'Tak jest! Podejdź po dyplom i pogadaj ze mną.')
  }
  if(!free||near>=0||waiting)tipUntil=0
  else if(clock>=nextTip&&coach.position.distanceToSquared(bruno.position)<2.2**2){
   tipUntil=clock+3.4;nextTip=clock+40
   if(canSpeak&&clock>=nextVoice&&feet.distanceToSquared(coach.position)<9**2){
    say(names[8],tips[tip++%tips.length]);nextVoice=clock+7
   }
  }
  const coaching=clock<tipUntil
  coachWalk(dt,studying||waiting===coach||coaching,coaching?bruno.position:feet)
  coach.userData.teach=coaching||studying&&clock<teachingUntil
  stub.visible=rudzik.position.distanceToSquared(feet)<12**2
  if(watch!==undefined){
   if(near!==6)watch=undefined
   else if(clock-watch>9){watch=undefined;say('Rudzik','Dziewięć sekund! Ty liczysz po niemiecku? Spróbuj jeszcze raz.')}
   nextVoice=clock+2
  }
  if(floor){
   if(near!==1)landingTime+=dt
   leon.position.set(1.34*Math.sin(landingTime*.67),11.54,-1.16)
   leon.rotation.y=near===1?Math.atan2(feet.x-leon.position.x,feet.z-leon.position.z):Math.cos(landingTime*.67)>0?Math.PI/2:-Math.PI/2
   leon.userData.speed=near===1?0:Math.abs(.9*Math.cos(landingTime*.67))
  }else walkLeon(dt,near===1||waiting===leon,feet)
  walkMatan(dt,near===2||waiting===matan,feet);if(!trainerTime)walkBruno(dt,near===3||waiting===bruno||clock<tipUntil,clock<tipUntil?coach.position:feet)
  patrol(dt,near===4||waiting===king,feet)
  callWalk(dt,near===5||waiting===gigi,feet)
  const callDistance=gigi.position.distanceToSquared(feet)
  phone.visible=callDistance<14**2
  gigi.userData.lookPitch=near===5?0:.18+.1*Math.sin(clock*2)
  if(free&&canSpeak&&clock>nextVoice&&callDistance<8**2){
   say('Gigi',shout++%2?'MAMO, ROZŁĄCZ SIĘ! JA ZA TO PŁACĘ!':'HALO! SŁYCHAĆ MNIE?! BO NA OSIEDLU TAK!')
   nextVoice=clock+19
  }
  const d=bruno.position.distanceTo(feet)
  if(!trainerTime&&d<4)tucked=true
  if(d>6)tucked=false
  hide=damp(hide,tucked?1:0,5,dt)
  bruno.userData.hide=hide
  if(hide>.68&&can.parent===hand)pocket.attach(can)
  if(hide<.68&&can.parent===pocket)hand.attach(can)
  const stored=can.parent===pocket
  can.position.lerp(stored?stash:held,1-Math.exp(-11*dt))
  can.rotation.x=damp(can.rotation.x,stored?0:1.26,12,dt)
  can.rotation.y=damp(can.rotation.y,0,12,dt);can.rotation.z=damp(can.rotation.z,0,12,dt)
  const close=leon.position.distanceTo(feet)<5.4&&free&&(floor||feet.z>0)
  if(!close)wasNear=false
  if(close&&!wasNear&&clock>nextVoice&&canSpeak){
   say(names[1],leonLine);wasNear=true;nextVoice=clock+22
  }
  // The children shout, dash along the back of the pitch and slow to a walk.
  const phase=clock%28,dir=Math.floor(clock/28)%2? -1:1
  const loud=phase<4,run=phase>=4&&phase<12
  for(const [i,child] of kids.entries()){
   const t=clamp((phase-4-i*.28)/7,0,1)
   child.position.set(dir*(-13+26*t),.02,55.35+i*.84)
   child.rotation.y=dir*Math.PI/2+(loud?Math.sin(phase*4+i)*.45:0)
   child.userData.speed=t>0&&t<1?26/7:0
   child.userData.wave=loud;child.visible=child.position.distanceToSquared(feet)<2500
  }
  const t=clamp((phase-4.65)/8.45,0,1)
  maz.position.set(dir*(-10+20*t-2.85*Math.sin(Math.PI*t)),.02,56.67)
  maz.rotation.y=dir*Math.PI/2;maz.userData.speed=t>0&&t<1?(20-8.95*Math.cos(Math.PI*t))/8.45:0
  maz.userData.wave=phase>3.1&&phase<5||phase>=13&&phase<15
  if(phase<1)scolded=false
  if(free&&feet.z>43&&canSpeak&&clock>nextVoice&&!scolded){
   if(loud&&phase<2&&feet.distanceTo(kids[0].position)<14)say('Dzieci','GOOOL! Jeszcze raz, jeszcze głośniej!')
   if(run&&feet.distanceTo(maz.position)<14){say(names[0],conversations[0][0]);scolded=true}
  }
  residents.forEach((m,i)=>{
   if(recoil[i]>0){
    recoil[i]=Math.max(0,recoil[i]-dt)
    m.userData.lean=-.55*Math.sin(Math.PI*recoil[i]/.65)
    m.userData.squat=.6*Math.sin(Math.PI*recoil[i]/.65)
   }
   if(i>=10&&i<13)m.userData.sip=(clock+i*3.1)%11<1.75&&near!==i
   const dist=m.position.distanceTo(feet)
   m.visible=dist<54
   labels[i].visible=dist<8&&dist>2.25;labels[i].scale.set(1.52,.3,1).multiplyScalar(clamp(dist*.22,.43,1))
   const goal=m===pupil&&homework===1?chalk.position:m.position
   goals[i][1]=goal.x;goals[i][2]=goal.z
   const diff=Math.atan2(feet.x-m.position.x,feet.z-m.position.z)-m.rotation.y
   m.userData.lookYaw=(1-smoothstep(dist,2,6))*Math.atan2(Math.sin(diff),Math.cos(diff))
  })
 }
 const stash=new T.Vector3(.13,.104,.116)
 function capture(){
  return {event,recipient,remaining,rest,lesson,homework,won,visits,trainerTime,score,lastLine,
   walks:locals.map(l=>l.walk.capture()),positions:locals.map(({actor})=>[actor.position.x,actor.position.z])}
 }
 function restore(v:ReturnType<typeof capture>,seconds:number){
  if(!v)return
  if(v.lesson>=0&&v.lesson<=4)lesson=v.lesson
  if(v.homework>=0&&v.homework<=2){homework=v.homework;chalk.visible=homework===1}
  won=v.won===true
  visits.forEach((_,i)=>{if(Number.isSafeInteger(v.visits?.[i]))visits[i]=v.visits[i]})
  if(v.trainerTime>0&&Number.isFinite(v.trainerTime)){
   trainerTime=0;train(.001,true,v.score,true)
   trainerTime=v.trainerTime;lastLine=v.lastLine;train(0,false,v.score,false)
  }
  locals.forEach(({actor,walk},j)=>{
   const p=v.positions?.[j]
   if(p?.length===2&&p.every(Number.isFinite))actor.position.set(p[0],.023,p[1])
   walk.restore(v.walks?.[j])
   // Bound offline catch-up even after a long absence.
   for(let i=0;i<Math.floor(seconds%90);i++)walk.step(actor.position,1,period(),j,false)
  })
  finishEvent()
  if(Number.isInteger(v.event)&&errands[v.event]&&(v.recipient===v.event||v.recipient===errands[v.event][3])){
   const time=v.remaining-(v.recipient===v.event?seconds:0)
   if(time>0&&time<=100){
    event=v.event;recipient=v.recipient;remaining=time;announced=false;pointEvent();return
   }
  }
  rest=Math.max(2,Math.min(32,(v.rest||6)-seconds))
 }
 return {bindRecall(fn:typeof recall,story:typeof news,time:typeof period){recall=fn;news=story;period=time},capture,restore,train,eventGoal,goals,update,talk,encounter,
  approach:residents.slice(1),
  waitFor(actor?:T.Group){waiting=actor},
  get distance(){const i=nearest();return i<0?Infinity:residents[i].position.distanceTo(feet)},
  get socialName(){const i=nearest();return i<0||residents[i]===pupil?'':names[i].split(' · ')[0]},
  get action(){
   const i=nearest()
   if(residents[i]===coach&&lesson===1)return 'Gesty'
   if(residents[i]===pupil&&homework===1&&chalk.position.distanceTo(feet)<.95)return 'Podnieś kredę'
   return i<0?'':i===6&&watch!==undefined?'Stop':names[i].split(' · ')[0]
  },
  get state(){return {exchange,activities:locals.map((l,i)=>[routine(i,period())[3],l.walk.busy]),trainerTime,drinks,eventGoal,goals,lesson,hide,floor,stored:can.parent===pocket,phase:clock%28}}}
}
