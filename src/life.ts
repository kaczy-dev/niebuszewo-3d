import {goalSeat} from './goalSeat'
import {favours} from './favours'
import {readParcel,available,accept,deliver} from './parcel'
import {rumour} from './rumours'
import {receiptMystery} from './ankaReceipt'
import {creditLimit,products,payTab,purchase,readAnka,type Product} from './ankaCredit'
import {collectFee} from './entrance43'
import {onRoof} from './roofSpace'
import {field} from './pitchFrame'
import {backgroundAudio,connectMusic} from './sound'
import {broadcast} from './television'
import type {street,Goal} from './street'
import type {Vector3} from 'three'
import {cabinets,station} from './arcade'
import {guardPatrol} from './guardPatrol'
import {repay,lineUp,pubDesk} from './ankaQueue'
import {locals,spots,pubGuests} from './pub'
import {encounters} from './encounters'
import {readStories,offer as offerStory,decide,memory} from './stories'
import {recall,resolveDeed,type Relations,type Deed} from './social'
import {gameStorage} from './save'
import {createSociety,society} from './society'

export function life(feet:Vector3, pause:()=>void,resume:()=>void,toast:(s:string)=>void,streetData:ReturnType<typeof street>,vehicles:Goal[],sharedBike?:Goal){
 const box=document.createElement('dialog');box.id='quest';document.body.append(box)
 const song=new Audio('/parkiet.wav');song.loop=true;song.volume=0
 let mix:ReturnType<typeof connectMusic>,nextMix=0,roofLevel=0,windowLevel=0
 let musicRequested=false
 function requestMusic(wanted:boolean){
  if(wanted===musicRequested)return
  musicRequested=wanted
  if(wanted)void song.play().catch(()=>{})
  else song.pause()
 }
 function updateMusic(yaw=0){
  if(!active)return
  const now=performance.now()
  if(now<nextMix)return
  nextMix=now+45
  const dx=8.5-feet.x,dz=.36-feet.z
  const range=Math.hypot(dx,dz,21.23-feet.y-1.6)
  const roof=onRoof(feet)
  roofLevel=roof?.82/(1+.012*Math.hypot(feet.x-13,feet.z+3.8)**2):0
  const inPub=feet.y<3&&feet.z>12&&feet.z<22&&feet.x< -21&&feet.x> -33
  const danceFloor=feet.y< -4||Math.abs(feet.y-20.16)<1.55&&feet.x< -3.4&&feet.x> -16&&feet.z<0&&feet.z> -10
  const club=danceFloor&&backgroundAudio?.54:roof?roofLevel:!backgroundAudio&&!inPub?0:Math.min(.48,Math.max(0,(22-dist(-24,17))*.028))
  const wall=feet.z<.3
  windowLevel=roof||!backgroundAudio?0:Math.max(0,Math.min(1,(54-range)/40))**2*(wall?.24:1)
  requestMusic(!muted&&(roof||inPub||backgroundAudio))
  if(mix)mix(club,windowLevel,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(5,Math.hypot(dx,dz)),
   wall?580:Math.max(1500,12500-range*245))
  else song.volume=muted?0:Math.max(club,windowLevel*.5)
 }
 let muted=false,active=false,hidden=-1,job=-1,timer=0,ride=false,seat=false
 let target=0
 const titles=['Sprint','Celność','Rytm']
 const fresh=()=>({parcel:readParcel(readStories()),stories:readStories(),loan:0,due:0,collection:0,queue:0,anka:readAnka(),receiptClues:0,goods43:0,galazka:false,antenna:0,letter:0,tape:0,neon:false,cash:20,goods:0,debt:false,rep:0,relations:{} as Relations,xp:[0,0,0],done:[] as number[],society:createSociety()})
 const guard=guardPatrol()
 let storyDelay=16
 let progress=fresh()
 function refresh(){
  storyDelay=16
  guard.reset()
  progress=fresh()
  hidden=job=-1;target=0
  try{
   const data=JSON.parse(gameStorage.getItem('osiedle96')||'{}')
   progress={...progress,...data,stories:readStories(data?.stories),anka:readAnka(data?.anka)}
   progress.parcel=readParcel(progress.stories,data?.parcel)
   // Older visits tracked only the shop debt and Darek's favour.
   // The old antenna value belongs to the TV in flat 37, not the landing.
   progress.society={...createSociety(),darek:progress.galazka,debt:progress.debt,...data?.society}
  }catch{progress=fresh()}
 }
 refresh()
 const goals:[string,number,number][]=[['Pub uFISZA',-27,14],['Klatka 43',0,1.7],['Boisko',field.x,field.z],['Plac zabaw',25,20],sharedBike??['Rower',1.96,1.45],...locals.map(([name,x,z])=>[name,x,z] as [string,number,number])]
 const djGoal=goals.length
 goals.push(['Oddaj kasetę DJ-owi',-24,18.75],['U Fisza · Irena',-100,45.45],['Neon 96',-104,44.5],['Siódemki',-96,44.5],...vehicles,['Tarczowa',57.1,59.5],['Sosnowa',93.8,194.9],['Graffiti',-9,1.3],['Górka',56,-9],...streetData.doors)
 const intro=[
 'Postawiłem na stole dwa zera. To mój wynik i zawartość alkoholu. Trafiaj w złote pole szybciej ode mnie!',
 'Mam dwie kasety. Na jednej same hity, na drugiej komunia kuzyna. Sprawdźmy, co się wylosowało. Trafiaj w złote pole!',
 'Licz do dziesięciu! Tylko bez „raz, dwa, dziesięć”, bo tym razem sprawdzam. Poszukaj mnie za boiskiem albo obok placu zabaw.',
 'Ktoś zmył połowę kredy. Pokaż, jak skaczesz w klasy. Wybierz pola od 1 do 8 po kolei.',
 'Papier, kamień, nożyce. Jak wygram, niesiesz mi siatkę z ziemniakami. Do dwóch zwycięstw!',
 'Mam tu automat z przyszłości. Podobno w telefonach nie będzie klawiszy! Kliknij dopiero, gdy zobaczysz zielone pole.',
 'Co na osiedlu ma cztery nogi, stoi pod blokiem, a w sobotę dostaje dywanem po głowie?',
 'Z balkonu widzę cały świat. Co tu rośnie przez cały rok, nawet zimą?',
 'Dzwonek zginął. W której szkole mam go szukać?'
 ]
 const dist=(x:number,z:number)=>Math.hypot(feet.x-x,feet.z-z,feet.y)
 function nearby(){return locals.findIndex(([,x,z],i)=>i===2&&hidden>=0?dist(spots[hidden]![0],spots[hidden]![1])<2.6:dist(x,z)<2.45)}
 function bench(){return dist(goalSeat.x,goalSeat.z)<1.65?goalSeat.z:[14,27,37,48].find(z=>dist(Math.sign(feet.x)*20,z)<1.9)}
 const save=()=>{try{gameStorage.setItem('osiedle96',JSON.stringify(progress))}catch{toast('Nie udało się zapisać postępu.')}}
 const community=society(()=>progress.society,save)
 const machines=cabinets(box,page,close)
 function close(){machines.cancel();clearInterval(timer);box.close();resume()}
 function page(title:string,body:string,buttons:[string,()=>void][]){
  machines.cancel();clearInterval(timer)
  if(!box.open){pause();box.showModal()}
  song.pause()
  box.scrollTop=0
  box.innerHTML='<small>NIEBUSZEWO  /  ROK 96</small><h2>'+title+'</h2><div class="copy">'+body+'</div><nav></nav>'
  const nav=box.querySelector('nav')!
  for(const [text,fn] of buttons){const b=document.createElement('button');b.textContent=text;b.onclick=fn;nav.append(b)}
  const b=document.createElement('button');b.className='close';b.textContent='×';b.setAttribute('aria-label','Zamknij');b.onclick=close;box.append(b)
 }
 box.oncancel=e=>{e.preventDefault();close()}
 const offers=[
  ['Bolo','Kaseta z bazaru','Strona A gra, na stronie B słychać jak tata mówi, żeby ściszyć.',4,2],
  ['Kosa','Rękawice bramkarskie','Prawie nowe. Puściły tylko jedną bramkę. Za to przez dziurę.',6,1],
  ['Baryła','Adidasy z trzema paskami','Czwarty pasek odprułem, żeby były oryginalne.',8,0]
 ] as const
 function trader(index:number){
  const [name,item,pitch,price,skill]=offers[index]
  const owned=()=>!!(progress.goods43&(1<<index))
  const show=(note:string)=>{
   const actions:[string,()=>void][]=[]
   if(!owned()&&progress.cash>=price)actions.push(['Kup za '+price+' zł',()=>{
    if(owned()||progress.cash<price)return
    progress.cash-=price
    progress.goods43|=1<<index
    progress.xp[skill]=Math.min(5,progress.xp[skill]+1)
    save()
    show('Dobity interes! '+titles[skill]+' · '+progress.xp[skill]+'/5')
   }])
   actions.push(['Odejdź',close])
   page(name+' · Fanty',note+'<br><br><b>'+item+' · '+price+' zł</b><br>'+titles[skill]+(progress.xp[skill]<5?' +1':' · maksimum')+'<br>Portfel · '+progress.cash+' zł'+(owned()?'<br>Już kupione':progress.cash<price?'<br>Brakuje '+(price-progress.cash)+' zł':''),actions)
  }
  show(owned()?'Drugi raz tego samego ci nie wcisnę. Mam zasady!':pitch)
 }
 function galazka(){
  const title='Darek Gałązka'
  const reply=(text:string)=>page(title,text+'<br><b>Portfel '+progress.cash+' zł</b>',[['Na razie, Darek!',close]])
  if(progress.galazka){
   reply(community.line(title)??'Pamiętam, kto postawił! Masz u mnie miejsce pod daszkiem. Jak pada, to nawet dwa.')
   return
  }
  const offer=(price:number,line:string)=>{
   if(progress.galazka)return
   if(progress.cash<price){reply('Ty też bez grosza? Przesuń się, będziemy zbierać na zmianę.');return}
   progress.cash-=price;progress.rep++;progress.galazka=true;community.record('darek');save()
   reply(line+'<br>Reputacja +1')
  }
  page(title,'Sąsiedzie, poratujesz piwem albo złotówką? Zbieram na otwarcie własnego lokalu. Na razie mam próg.<br><b>Portfel '+progress.cash+' zł</b>',[
   ['Daj złotówkę · 1 zł',()=>offer(1,'Pierwszy inwestor! Masz udział w progu. Lewa połowa twoja.')],
   ...(progress.anka.beer>0?[[ 'Daj piwo z ANKI',()=>{
    if(progress.galazka||!progress.anka.beer)return
    progress.anka.beer--;offer(0,'O, z ANKI! Jak na zeszyt, to wpisz mnie w podziękowaniach.')
   }] as [string,()=>void]]:[]),
   ['Postaw piwo · 3 zł',()=>offer(3,'Za zdrowie wspólnoty! Tylko cicho, bo zaraz doliczą do czynszu.')],
   ['A ty masz złotówkę?',()=>reply('Miałem. Pożyczyłem sobie wczoraj i teraz unikam kontaktu.')],
   ['Dziś pas',()=>reply('Rozumiem. Wróć po wypłacie, ja tu mam stałe godziny otwarcia.')]
  ])
 }
 function social(npc:{name:string,talk:()=>boolean,react:(deed:Deed)=>void}){
  const {name}=npc
  const debt=progress.relations[name]?.owed
  const status=()=>'<br><b>Portfel '+progress.cash+' zł · Reputacja '+progress.rep+'</b>'
  const act=(deed:Deed)=>{
   const line=resolveDeed(progress,name,deed)
   save();npc.react(deed)
   page(name,line+status(),[['Wróć na osiedle',close]])
  }
  page(name,(remember(name)||'Jak się zachowasz?')+status(),[
   ['Porozmawiaj',()=>{close();npc.talk()}],
   [debt?'Oddaj '+debt+' zł':'Pomóż z zakupami',()=>act('help')],
   ['Okradnij',()=>act('steal')],['Oszukaj',()=>act('lie')],
   ['Zaatakuj',()=>act('hit')],['Odejdź',close]
  ])
 }
 function finish(win:boolean,line:string){
  const skill=[1,2,0,0,1,1,2,2,1][job]!
  if(win){progress.xp[skill]=Math.min(5,progress.xp[skill]!+1);if(!progress.done.includes(job))progress.done.push(job);save()}
  page(win?'Brawo!':'Jeszcze raz?',line+(win?'<br><b>'+titles[skill]+' · '+progress.xp[skill]+'/5</b>':''),[[win?'Dalej':'Spróbuj ponownie',win?close:begin],['Zadania',journal]])
 }
 let partner=''
 function fisz(note=''){
  pubDesk(progress,page,save,()=>{job=0;begin()},name=>{job=1;partner=name;begin();partner=''},machines.slots,()=>machines.neon(()=>fisz('Neon zaliczony!')),()=>machines.dice(),note)
 }
 function begin(){
  if((job===1||job===0)&&progress.loan&&Date.now()>=progress.due)return fisz()
  if(job===7||job===8){
   const answers=job===7?['Palma','Czynsz','Trawa']:['SP 53','SP 35','W szkole tańca']
   page(job===7?'Radio Balkon':'Długa przerwa',intro[job]!,answers.map((a,i)=>[a,()=>finish(i===1,i===1?(job===7?'Dokładnie. Nawet podlewać nie trzeba!':'Dzięki! Dzieciaki proszą, żebyś jutro zapomniał.'): 'Prawie!')]))
   return
  }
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
  const hitWidth=(partner ? .22 : .16)+.016*progress.xp[dance?2:1]!
  const pos=()=>.5+.47*Math.sin((performance.now()-start)*Math.PI/500-Math.PI/2)
  page(dance?(partner?'Taniec · '+partner:'Król parkietu'):'Przepij Pana Fisza · 0,0%','<b id="time"></b><div class="meter"><div></div><i></i></div><span id="feedback">Traf 6 razy w złote pole.</span>',[[dance?'Krok!':'Łyk 0,0%',()=>{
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
 function receipt(){
  const {beer,packs,balance}=progress.anka
  return 'Piwo × '+beer+' · Paczki × '+packs+'<br>Zeszyt Basi · '+balance+' / '+creditLimit+' zł'
 }
 function choosePayment(item:Product){
  const {name,price}=products[item]
  const options:[string,()=>void][]=[]
  const buy=(credit:boolean)=>{
   if(!purchase(progress,item,credit))return shop('Zerknij jeszcze raz na rachunek.')
   save()
   shop(name+' · '+price+' zł '+(credit?'na zeszyt. Mam twoje nazwisko długopisem, gumka nic nie da!':'gotówką. Paragon do siatki?'))
  }
  const available=Math.max(0,creditLimit-progress.anka.balance)
  if(progress.cash>=price)options.push(['Zapłać · '+price+' zł',()=>buy(false)])
  if(available>=price)options.push(['Na zeszyt · '+price+' zł',()=>buy(true)])
  options.push(['Wróć do kasy',()=>shop()])
  page('ANKA · '+name+' · '+price+' zł','Portfel · '+progress.cash+' zł<br>'+receipt()+'<br>Do wykorzystania · '+available+' zł'+(available<price?'<br>Limit nie wystarczy. Spłać część zeszytu.':''),options)
 }
 function shop(line=community.line('Pani Basia')??'Batonik kosztuje 2 zł.'){
  const options:[string,()=>void][]=[]
  if(progress.debt){
   if(progress.goods>0)options.push(['Oddaj batonik',()=>{progress.goods--;progress.rep++;progress.debt=false;community.record('shop-repaid');save();shop('Towar wrócił na półkę. Zaufanie powoli wraca.')}])
   if(progress.cash>=2)options.push(['Spłać dług',()=>{progress.cash-=2;progress.rep+=2;progress.debt=false;community.record('shop-repaid');save();shop('Rachunek wyrównany.')}])
  }else{
   for(const item of ['beer','packs'] as const){
    const {name,price}=products[item]
    options.push([name+' · '+price+' zł',()=>choosePayment(item)])
   }
   if(progress.cash>=2)options.push(['Kup · 2 zł',()=>{progress.cash-=2;progress.goods++;save();shop('Smacznego!')}])
   options.push(['Ukradnij',()=>{progress.goods++;progress.rep-=2;progress.debt=true;community.record('shop-theft');save();shop('Basia zauważyła kradzież. Reputacja −2. Oddaj towar lub zapłać.')}])
   if(progress.goods)options.push(['Zjedz batonik',()=>{progress.goods--;save();shop('Został tylko papierek.')}])
  }
  const repay=(amount:number)=>{
   if(!payTab(progress,amount))return shop('Sprawdź kwotę.')
   save()
   shop(progress.anka.balance?'Skreślam '+amount+' zł. Reszta czeka do wypłaty.':'Czyste konto! Aż kartkę przewrócę.')
  }
  const payment=Math.min(progress.cash,progress.anka.balance)
  if(payment>1)options.push(['Spłać 1 zł',()=>repay(1)])
  if(payment>0)options.push([(payment===progress.anka.balance?'Spłać całość · ':'Spłać · ')+payment+' zł',()=>repay(payment)])
  options.push([progress.receiptClues===8?'✓ Paragon Haliny':'Podejrzany paragon',()=>receiptMystery(progress,page,save,()=>shop())])
  page('ANKA · Pani Basia',line+'<br><b>'+progress.cash+' zł · Batoniki '+progress.goods+' · Reputacja '+progress.rep+'</b><br>'+receipt()+(progress.debt?'<br>Do uregulowania · 2 zł':''),options)
 }
 function paint(){
  const {p,canvas,map}=streetData.mural
  page('Graffiti','Przeciągnij palcem lub myszą. Możesz też wpisać podpis.<canvas id="spray" width="512" height="192"></canvas><input id="tag" placeholder="Twój napis" maxlength="24"><input type="color" aria-label="Kolor" id="ink" value="#ffbf3e">',[
   ['Napisz',()=>{
    const text=box.querySelector<HTMLInputElement>('#tag')!.value.trim()
    if(!text)return
    remember();ctx.save()
    ctx.font='italic 900 78px Arial';ctx.textAlign='center';ctx.lineJoin='round'
    ctx.lineWidth=9;ctx.strokeStyle='#20262b';ctx.strokeText(text,256,122,485)
    ctx.fillStyle=color.value;ctx.fillText(text,256,122,485);ctx.restore()
   }],
   ['Cofnij',()=>{const image=undo.pop();if(image)ctx.putImageData(image,0,0);back.disabled=!undo.length}],
   ['Wyczyść',()=>{remember();clear()}],
   ['Zapisz na ścianie',()=>{p.drawImage(c,0,0);map.needsUpdate=true;close();try{gameStorage.setItem('mural96',canvas.toDataURL())}catch{toast('Napis pozostanie tylko w tej sesji.')}}]
  ])
  const c=box.querySelector<HTMLCanvasElement>('#spray')!,ctx=c.getContext('2d')!,color=box.querySelector<HTMLInputElement>('#ink')!
  function clear(){ctx.fillStyle='#414751';ctx.fillRect(0,0,512,192)}
  ctx.drawImage(canvas,0,0)
  const undo:ImageData[]=[]
  const back=box.querySelectorAll<HTMLButtonElement>('nav button')[1]
  back.disabled=true
  function remember(){
   if(undo.length>=6)undo.shift()
   undo.push(ctx.getImageData(0,0,c.width,c.height));back.disabled=false
  }
  const tip=document.createElement('canvas');tip.width=tip.height=30
  const pen=tip.getContext('2d')!
  let lastX=0,lastY=0
  function spray(e:PointerEvent){
   const r=c.getBoundingClientRect()
   const x=Math.min(512,Math.max(0,(e.clientX-r.left)*512/r.width))
   const y=Math.min(192,Math.max(0,(e.clientY-r.top)*192/r.height))
   if(e.type==='pointerdown'){
    remember();lastX=x;lastY=y
    const mist=pen.createRadialGradient(15,15,0,15,15,15)
    mist.addColorStop(0,color.value);mist.addColorStop(1,color.value+'00')
    pen.clearRect(0,0,30,30);pen.fillStyle=mist;pen.fillRect(0,0,30,30)
   }
   const dx=x-lastX,dy=y-lastY,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4))
   for(let i=1;i<=n;i++)ctx.drawImage(tip,lastX+dx*i/n-15,lastY+dy*i/n-15)
   lastX=x;lastY=y
  }
  c.onpointerdown=e=>{if(e.isPrimary&&e.button===0){c.setPointerCapture(e.pointerId);spray(e)}}
  c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))spray(e)}
 }
 function janek(){
  page('Pan Janek · piętro 9','Mecz leci, a u mnie śnieg. Zajdź pod 37 i dostrój telewizor w salonie. Tylko nie kręć głośnością, bo Halina z siódmego już tu idzie!',[
   ['Pomogę',()=>{progress.antenna=1;save();close();toast('Mieszkanie 37 · Podejdź do telewizora')}],
   ['Innym razem',close]
  ])
 }
 function tune(){
  const target=55+Math.floor(Math.random()*35)
  page('Strojenie · TV 37','<canvas id="signal" width="320" height="220"></canvas><label>Antena <output id="quality37"></output><input type="range" min="0" max="100" value="15" id="dial37"></label>',[
   ['Zapisz kanał',()=>{
    if(strength()<1||progress.antenna!==1)return
    progress.antenna=2;progress.cash+=5;progress.rep++;save()
    close();toast('Janek: Jest obraz! · +5 zł · Reputacja +1')
   }],['Później',close]
  ])
  const dial=box.querySelector<HTMLInputElement>('#dial37')!
  const confirm=box.querySelector<HTMLButtonElement>('nav button')!
  const level=box.querySelector('#quality37')!
  const ctx=box.querySelector<HTMLCanvasElement>('#signal')!.getContext('2d')!
  const strength=()=>Math.max(.05,1-Math.max(0,Math.abs(Number(dial.value)-target)-3)/50)
  function draw(){
   const value=strength()
   confirm.disabled=value<1
   level.textContent=value===1?'· Jest obraz!':'· Sygnał '+Math.round(value*100)+'%'
   broadcast(ctx,performance.now()/1000,value)
  }
  dial.oninput=draw;draw();dial.focus();timer=window.setInterval(draw,120)
 }
 let streetEvent:Goal|undefined
 let tracking=false
 function remember(name:string){return recall(progress.relations,name,progress.rep)}
 function streetStory(dt:number){
  const s=progress.stories
  if(s.active!==-1||storyDelay===Infinity)return
  storyDelay-=dt
  if(storyDelay>0)return
  if(!offerStory(s)){storyDelay=Infinity;return}
  save()
  toast(locals[Number(s.active)]![0]+' ma sprawę · Cele → Prowadź')
 }
 function guideParcel(){
  const item=favours[progress.parcel.from]
  if(!item)return
  tracking=false;target=5+item.to;close()
  toast('Zanieś '+item.delivery+' · '+locals[item.to]![0])
 }
 function visit(id:number,note=''){
  const e=encounters.find(e=>e.npc===id)
  const name=locals[id]![0]
  const choices:[string,()=>void][]=[]
  const s=progress.stories
  const settle=(kind:'help'|'exploit'|'repair')=>{
   const cash=progress.cash,rep=progress.rep
   if(!decide(progress,id,kind))return
   if(kind!=='repair')storyDelay=30+Math.random()*45
   save()
   const change=(n:number)=>n>0?'+'+n:String(n)
   visit(id,'<b>'+change(progress.cash-cash)+' zł · Reputacja '+change(progress.rep-rep)+'</b><br>')
  }
  let text=memory(progress,id)
  if(e&&s.active===id){
   text='<b>'+e.title+'</b><br>'+e.story+'<br>'+(progress.rep>=3?e.trusted:progress.rep<=-3?e.wary:'')
   choices.push([e.help,()=>settle('help')])
   if(progress.rep> -3)choices.push([e.exploit,()=>settle('exploit')])
   else text+='<br>Brak zaufania · sąsiad pilnuje pieniędzy.'
  }else if(s.results[id]==='exploit'){
   if(progress.cash>=3)choices.push(['Oddaj 3 zł i przeproś',()=>settle('repair')])
   else text+='<br>Wróć z 3 zł, żeby wyrównać rachunek.'
  }
  const parcel=progress.parcel
  const carrying=favours[parcel.from]
  if(carrying?.to===id){
   choices.unshift(['Przekaż '+carrying.delivery,()=>{
    if(!deliver(progress,id))return
    save()
    page(name,carrying.thanks+'<br><b>+4 zł · Reputacja +1</b>',[['Porozmawiaj',()=>visit(id)],['Dalej',close]])
   }])
  }
  if(available(progress,id)){
   const task=favours[id]!
   choices.push(['Przysługa · '+task.title,()=>{
    page(task.title,(s.results[id]==='repair'?task.repair:task.help)+'<br><br>Zanieś '+task.delivery+' · '+locals[task.to]![0]+'<br><b>4 zł · Reputacja +1</b>',[
     ['Biorę przesyłkę',()=>{if(accept(progress,id)){save();guideParcel()}}],
     ['Wróć',()=>visit(id)]
    ])
   }])
  }else if(parcel.from===id)choices.push(['Prowadź do odbiorcy',guideParcel])
  else if(parcel.done.includes(id))text+='<br>„Dzięki za dostarczenie przesyłki!”'
  choices.push([locals[id]![4],begin],['Może później',close])
  page(name,note+(text?text+'<br><br>':'')+(s.active===id?'Możesz też wrócić do tej sprawy później.':intro[id]!),choices)
 }
 function storyLog(){
  const entries:[string,()=>void][]=[]
  for(const {npc,title} of encounters){
   const outcome=progress.stories.results[npc]
   if(!outcome)continue
   const label=available(progress,npc)?'Nowa przysługa':progress.parcel.done.includes(npc)?'Doręczono':outcome==='help'?'Pomoc':outcome==='repair'?'Pogodzeni':'Do oddania 3 zł'
   entries.push([locals[npc]![0]+' · '+label,()=>{
    tracking=false;target=5+npc;close();toast(title+' · '+locals[npc]![0])
   }])
  }
  entries.push(['Wróć do celów',journal])
  page('Sąsiedzkie sprawy','Reputacja · '+progress.rep+'<br>Wybierz osobę, żeby wyznaczyć trasę. Jeśli chcesz przeprosić, zabierz ze sobą 3 zł.',entries)
 }
 function journal(){
  const quick:[string,()=>void][]=[]
  if(streetEvent?.[0])quick.push([streetEvent[0]+' · Prowadź',()=>{tracking=true;close();toast('Śledzisz wydarzenie') }])
  if(progress.stories.active<0&&offerStory(progress.stories))save()
  const e=encounters.find(e=>e.npc===progress.stories.active)
  if(e)quick.push([locals[e.npc]![0]+' · '+e.title+' · Prowadź',()=>{
   tracking=false;target=5+e.npc;close();toast(e.title+' · '+locals[e.npc]![0])
  }])
  const parcel=favours[progress.parcel.from]
  if(parcel)quick.unshift(['Zanieś '+parcel.delivery+' · '+locals[parcel.to]![0]+' · Prowadź',guideParcel])
  if(progress.stories.last!==-1)quick.push(['Sąsiedzkie sprawy',storyLog])
  if(tracking)quick.push(['Wróć do poprzedniego celu',()=>{tracking=false;close()}])

  page('Osiedlowe sprawy','<div class="skills">'+titles.map((s,i)=>s+' '+progress.xp[i]+'/5').join(' · ')+'</div>Sprint zwiększa prędkość biegu. Celność i rytm poszerzają pola trafień w pubie. Portfel '+progress.cash+' zł · Reputacja '+progress.rep+' · Batoniki '+progress.goods+'<br>'+receipt()+'<br>'+(progress.antenna===1?'Dostrój TV w mieszkaniu 37 na 9. piętrze. ':'')+(progress.letter===1?'Oddaj list Leonowi na 4. piętrze. ':'')+'Wybierz cel na mapie.',
  quick.concat(goals.map(([name],i)=>[(i>=5&&i<5+locals.length?(progress.done.includes(i-5)?'✓ ':'')+name+' · '+locals[i-5]![4]:name),()=>{tracking=false;target=i;close();toast('Cel: '+name)}] as [string,()=>void]).filter((_,i)=>i!==djGoal||progress.tape===1)))
 }
 function action(closer=Infinity){
  if(ride)return 'Zsiądź'
  if(seat)return 'Wstań'
  if(!sharedBike&&dist(goals[4]![1],goals[4]![2])<1.6)return 'Wsiądź na rower'
  if(dist(-9,.4)<2.05)return 'Graffiti'
  const machine=station(feet.x,feet.y,feet.z)
  if(machine)return machine
  if(dist(guard.state.x,guard.state.z)<1.95)return 'uFISZA · Gienek'
  for(const [name,x,z] of pubGuests)if(name!=='Gienek'&&dist(x,z)<1.55)return 'uFISZA · '+name
  const n=nearby()
  if(n===1&&progress.tape===1)return 'Oddaj kasetę'
  if(n>=0&&!(n===2&&hidden>=0)&&closer<dist(locals[n][1],locals[n][2]))return ''
  if(n>=0)return n===2&&hidden>=0?'Złap Darka':'Rozmawiaj · '+locals[n]![0]
  if(bench()||Math.hypot(feet.x+13,feet.z+4.35,feet.y-25.92)<1.17)return 'Usiądź'
  return ''
 }
 function interact(){
  const s=action()
  if(!s)return false
  if(ride){ride=false;if(!sharedBike){goals[4]![1]=feet.x;goals[4]![2]=feet.z}}
  else if(seat)seat=false
  else if(s.startsWith('Wsiądź'))ride=true
  else if(s==='uFISZA · Gienek'&&!(feet.x>-33&&feet.x< -21&&feet.z>12&&feet.z<22)){
   const choices:[string,()=>void][]=[]
   if(progress.loan&&progress.cash>0)choices.push(['Oddaj · '+Math.min(progress.loan,progress.cash)+' zł',()=>{
    const paid=repay(progress);save();close()
    toast(progress.loan?'Gienek: Zostało '+progress.loan+' zł.':'Gienek: '+paid+' zł, kwita! Wracam do pubu.')
   }])
   choices.push(['Do zobaczenia',close])
   page('Gienek · Ochrona',progress.loan?'„Fisz wysłał mnie po '+progress.loan+' zł. Wolałbym po pączki.”<br>Masz '+progress.cash+' zł.':'„Spokojnie, tylko obchodzę teren. Ktoś musi pilnować trzepaka.”',choices)
  }
  else if(s.startsWith('uFISZA · '))fisz(s.endsWith('Gienek')?'Gienek: „Pilnuję drzwi i rachunków. W tej kolejności.”':'Wybierz taniec w parze.')
  else if(s==='Irena'){
   const choices:[string,()=>void][]=[]
   if(!progress.tape)choices.push(['Weź kasetę',()=>{
    progress.tape=1;target=djGoal;save();close();toast('Zanieś kasetę DJ-owi w pubie')
   }])
   if(progress.tape===1)choices.push(['Prowadź do DJ-a',()=>{target=djGoal;close()}])
   if(progress.cash>=2)choices.push(['Oranżada · 2 zł',()=>{
    progress.cash-=2;save()
    page('Irena','„Na zdrowie! Butelkę zostaw, bo znowu będą liczyć.”<br>Portfel · '+progress.cash+' zł',[['Dzięki',close]])
   }])
   choices.push(['Gdzie są gry?',()=>page('Za ladą','„Po lewej Neon, po prawej Siódemki. Jak ci pożre żeton, to stuknij w przycisk, nie w szybę.”',[['Neon 96',()=>{target=djGoal+2;close()}],['Siódemki',()=>{target=djGoal+3;close()}]])])
   page('Irena · U Fisza',progress.tape===2?'„DJ już gra? Oby tym razem stronę A.”':progress.tape===1?'„Masz jeszcze tę kasetę? W pubie już trzeci raz puszczają prognozę pogody.”':'„DJ zapomniał składanki. Zaniesiesz mu ją do pubu? Na stronie B mam nagrany ostatni odcinek serialu!”',choices)
  }
  else if(s==='Oddaj kasetę'){
   progress.tape=2;progress.cash+=5;progress.rep++;target=0;save()
   page('DJ Kaseta','„Uratowałeś dyskotekę! Jeszcze chwila i musiałbym sam śpiewać.”<br><b>+5 zł · Reputacja +1</b>',[['Na parkiet',()=>{job=1;begin()}],['Dalej',close]])
  }
  else if(s==='Neon')machines.neon(()=>{
   if(!progress.neon){progress.xp[2]=Math.min(5,progress.xp[2]!+1);progress.neon=true;save()}
   page('Neon 96','Trzy rundy bez pomyłki!<br><b>Rytm · '+progress.xp[2]+'/5</b>',[['Dalej',close]])
  })
  else if(s==='Siódemki')machines.slots()
  else if(s==='Graffiti')paint()
  else if(s==='Usiądź')seat=true
  else{
   job=nearby()
   if(job===9)lineUp(progress,page,save,shop)
   else if(job===0)fisz()
   else if(job===4&&progress.collection===1)page('Mirek · Rachunek','„To nie ja piłem! To była drużyna! Dobra, mam kopertę dla Fisza.”',[
    ['Weź kopertę',()=>{progress.collection=2;save();close();toast('Zanieś kopertę Fiszowi do pubu.')}],['Zagraj z Mirkiem',begin]
   ])
   else if(job===2&&hidden>=0){hidden=-1;target=0;finish(true,'Darek: „Widziałeś mnie? To przez te odblaski od mamy!”')}
   else visit(job)
  }return true
 }
 function play(value:boolean){
  active=value
  if(value&&!mix)mix=connectMusic(song)
  nextMix=0
  if(value)updateMusic()
  else{musicRequested=false;song.pause()}
 }
 function caps(){
  page('Kapsle · Wyścig Pokoju','Dotknij toru, żeby pstryknąć kapsel w to miejsce. Masz 6 prób. Za kredą wracasz na poprzednie pole.<canvas id="caps" width="640" height="420" aria-label="Tor kapsli z metą po prawej"></canvas><b id="capStatus" aria-live="polite">Start · 6 prób</b>',[
   ['Od początku',caps],['Wróć na osiedle',close]
  ])
  const canvas=box.querySelector<HTMLCanvasElement>('#caps')!,c=canvas.getContext('2d')!
  const status=box.querySelector<HTMLElement>('#capStatus')!
  const track=(x:number)=>105+43*Math.cos((x-30)*Math.PI/130)
  let x=30,y=track(30),shots=0,moving=false
  c.scale(2,2)
  function draw(){
   c.fillStyle='#787469';c.fillRect(0,0,320,210)
   c.beginPath()
   for(let i=0;i<=320;i++)c.lineTo(i,track(i))
   c.lineWidth=72;c.strokeStyle='#fff7da';c.stroke()
   c.lineWidth=66;c.strokeStyle='#b38d62';c.stroke()
   for(let i=0;i<620;i++){
    c.fillStyle=i%2?'#ffffff24':'#24170836'
    c.fillRect(i*73%320,i*i*7%211,1.3,1)
   }
   c.font='bold 12px Arial';c.fillStyle='#fff';c.fillText('START',9,98);c.fillText('META',266,94)
   for(let i=0;i<8;i++)for(let j=0;j<2;j++){
    c.fillStyle=(i+j)%2?'#fff':'#202928';c.fillRect(282+j*8,115+i*8,8,8)
   }
   for(const [radius,color] of [[11,'#483429'],[10,'#fff2c2'],[8,'#be3d26']] as const){
    c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fillStyle=color;c.fill()
   }
   c.fillStyle='#fff';c.fillText('1',x-3,y+4)
  }
  draw()
  canvas.onpointerdown=e=>{
   if(moving||shots>=6||x>=282||e.button!==0)return
   const r=canvas.getBoundingClientRect()
   const dx=(e.clientX-r.left)*320/r.width-x,dy=(e.clientY-r.top)*210/r.height-y
   if(Math.hypot(dx,dy)<4)return
   const force=Math.min(1,85/Math.hypot(dx,dy)),sx=x,sy=y
   const start=performance.now()
   shots++;moving=true
   timer=window.setInterval(()=>{
    const t=Math.min(1,(performance.now()-start)/340),s=force*t*(2-t)
    x=sx+dx*s;y=sy+dy*s
    const foul=x<10||Math.abs(y-track(x))>28
    if(foul){x=sx;y=sy}
    draw()
    if(!foul&&x<282&&t<1)return
    clearInterval(timer);moving=false
    if(x>=282){
     status.textContent='Meta! Pstryknięcia: '+shots+'. Peleton jeszcze szuka kapsli.'
    }else if(shots===6){
     status.textContent='Koniec prób. Sąsiad wygrał kapslem po oranżadzie!'
    }else status.textContent=(foul?'Poza torem! ':'')+'Pozostało prób: '+(6-shots)
   },16)
  }
 }
 function gestures(select:(id:number)=>void,signals:readonly string[]=[]){
  const calls=signals.map((text,i):[string,()=>void]=>[text,()=>{close();select(5+i)}])
  page('Na osiedlu','Wybierz gest lub zmień sposób wyświetlania gry. W sprincie przytrzymaj kucanie, żeby zrobić wślizg.',
   [...['Pomachaj','Tańcz','Zakończ gest','Tryb filmowy'].map((name,i):[string,()=>void]=>[name,()=>{close();select(i+1)}]),['Kapsle',caps],...calls])
 }
 function invitation(begin:()=>void){
  page('Sylwek · Przy boisku','Całe osiedle już czeka! Odliczamy do północy, a potem odpalamy rakiety. Dołączysz?',[
   ['NOWY ROK',()=>{close();begin()}],['Może później',close]
  ])
 }
 function capture(){return {target,tracking,hidden,seat,guard:[guard.state.x,guard.state.z]}}
 function restore(v:ReturnType<typeof capture>){
  if(!v)return
  if(Array.isArray(v.guard)&&v.guard.length===2&&v.guard.every(n=>Number.isFinite(n)&&Math.abs(n)<151))guard.reset(v.guard[0],v.guard[1])
  seat=v.seat===true
  tracking=v.tracking===true
  if(Number.isInteger(v.target)&&goals[v.target])target=v.target
  if(Number.isInteger(v.hidden)&&spots[v.hidden]){hidden=v.hidden;job=2}
 }
 return {rumours:()=>rumour(progress.stories,progress.rep),streetStory,remember,guard,get late(){return progress.loan>0&&Date.now()>=progress.due},capture,restore,setEvent(goal:Goal){streetEvent=goal},refresh,trader,community,social,galazka,fee:()=>collectFee(progress,save),get reputation(){return progress.rep},invitation,janek,tune,get antenna(){return progress.antenna},action,interact,journal,gestures,play,addGoals(people:Goal[]){goals.splice(djGoal+4,0,...people)},
  get mail(){return progress.letter},
  letter(){
   if(progress.letter===0){progress.letter=1;toast('Zanieś list Leonowi na 4. piętro')}
   else if(progress.letter===1){progress.letter=2;progress.cash+=5;progress.rep++;toast('Leon: Rachunek za telefon?! · +5 zł · Reputacja +1')}
   save()
  },
  reward(){progress.cash+=5;progress.xp[0]=Math.min(5,progress.xp[0]!+1);save()},
  rideBike(){ride=true},release(){if(ride&&!sharedBike){goals[4]![1]=feet.x;goals[4]![2]=feet.z}ride=seat=false},toggle:()=>{muted=!muted;play(active)},
  get riding(){return ride},get sitting(){return seat},get bench(){return bench()},get hidden(){return hidden},
  get boost(){return progress.xp[0]!* .25},get goal():[string,number,number]{if(tracking&&streetEvent?.[0])return streetEvent;tracking=false;return hidden>=0&&target===7?[dist(spots[hidden]![0],spots[hidden]![1])<7?'Gorąco!':dist(spots[hidden]![0],spots[hidden]![1])<16?'Ciepło…':'Szukaj Darka',Math.round(spots[hidden]![0]/20)*20,Math.round(spots[hidden]![1]/20)*20]:goals[target]!},get bike(){return goals[4]!},
  get musicTime(){return song.paused?undefined:song.currentTime},
  get musicState(){return {roofLevel,windowLevel,paused:song.paused,spatial:!!mix,time:song.currentTime}},
  update:updateMusic}
}
