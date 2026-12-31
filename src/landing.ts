import type {Society} from './society'
import * as T from 'three'
import {person} from './people'

// Keep the doors and both stair flights clear. Each slot reuses one animated rig.
const spots = [
  [0x863353,-2.58,-.78,2.1], [0x345869,-1.43,-.86,-2.15],
  [0xf29436,.08,-.99,2.25], [0x45875a,1.31,-.82,-2.1],
  [0x794ab2,2.53,-.77,-2.3], [0x916944,-2.51,-6.95,1.94],
  [0xb25233,-1.56,-8.02,-.92]
] as const
type Neighbor = [slot:number,name:string,first:string,second:string]
const groups:Record<number,Neighbor[]> = {
  1:[
    [0,'Pani Jadzia','Kto znowu woła windę na pierwsze?','Jak mam siatki, to co innego.'],
    [1,'Pan Heniek','Naprawiłem domofon. Teraz dzwoni u wszystkich.','Przynajmniej ktoś otworzy!'],
    [4,'Irena','Szukam właściciela garnka z gołąbkami.','Sam garnek już do odbioru.'],
    [5,'Stefan','Liczyłem schody, ale mi przerwałeś.','Raz, dwa… No i znowu!']
  ],
  2:[
    [1,'Pan Marian','Zamówiłem rozmowę międzymiastową.','Do Polic. Tanio, bo z korytarza.'],
    [3,'Ewa','Marian szuka dwóch złotych na telefon.','Nie mów Fiszowi, że znalazł.']
  ],
  3:[
    [0,'Pani Zofia','Na dzisiaj mam pranie, na jutro deszcz.','A prognozę sprawdzam po kolanach.'],
    [2,'Paweł','Niosę spinacze do suszarni.','Połowę zgubiłem w windzie.']
  ],
  5:[
    [3,'Marek','Na kasetę nagrałem całą listę przebojów!','I mamę, jak woła na obiad.'],
    [4,'Ola','Znalazłam ołówek do przewijania.','Gumka starta, ale napęd działa.']
  ],
  6:[
    [1,'Pan Roman','Zgubiłem garnek. Ostatni raz był w nim obiad.','Jak znajdziesz, zapytaj Irenę na pierwszym.'],
    [4,'Lidka','Znowu ktoś zostawił światło w piwnicy!','A nie, to Roman szuka garnka.']
  ],
  8:[
    [0,'Pani Celina','Wysłałam syna po mleko.','Już trzeci raz doliczają mu dogrywkę.'],
    [3,'Tomek','Zbieram naklejki piłkarzy.','Mam trzech bramkarzy i ani jednego napastnika.']
  ],
  10:[
    [1,'Pan Władek','Pracuję nad anteną satelitarną.','Żona chce z powrotem pokrywkę.'],
    [3,'Ula','Słyszysz? Tato odbiera już Niemcy.','Na razie tylko ciężarówki.']
  ],
  11:[
    [0,'Pani Maria','Na dachu znowu tańczą!','Trzymam im rytm szczotką od spodu.'],
    [4,'Jurek','Na dach? Winda, ostatni przycisk.','Jak nie działa, to po prostu zostań na imprezie.']
  ],
  7:[
    [0,'Pani Halina','To zebranie w sprawie hałasu. CISZEJ TAM!','Głosujemy przez tupanie.'],
    [1,'Rysiek','Wszyscy przyszli pożyczyć wiertarkę.','A ja tylko chciałem powiesić kalendarz.'],
    [2,'Witek','Ktoś nagrał imieniny na moim meczu!','Do przerwy dwa zero, potem ciocia z tortem.'],
    [3,'Darek','Mam kasetę, tylko trzeba przewinąć.','Pożyczysz ołówek?'],
    [4,'Anka','Winda pełna? To idziemy po schodach.','Dobra, poczekamy.'],
    [5,'Zbyszek','Trzymam tu miejsce w kolejce.','Jeszcze nie wiem po co.'],
    [6,'Pani Ela','Stąd najlepiej słychać, kto fałszuje na imieninach.','Zbyszek, już nie śpiewaj!']
  ],
  9:[
    [0,'Pani Krysia','Z dziewiątego widzę, czy kiosk otwarty.','Okulary tylko zostały w kiosku.'],
    [1,'Pan Janek','Kręcę anteną. Krzyknij, jak będzie obraz!','A teraz?'],
    [3,'Mirek','Zniosłem rower na dół. Zgadnij, gdzie kluczyk.','W drugiej kurtce. Na górze.'],
    [6,'Basia','Echo tu takie, że sama sobie mówię dzień dobry.','I zawsze miło odpowiada!']
  ]
}

const chatter:Record<number,[string,string]> = {
  1:['Heniek, kto tak dzwoni?', 'Ja! Sprawdzam, czy już nie dzwoni.'],
  2:['Masz drobne do automatu?', 'Mam. Ale automat zjadł słuchawkę.'],
  3:['Paweł, policzyłeś spinacze?', 'Tak, sześć. W trzech miejscach.'],
  5:['Ola, co to za utwór?', 'To mama. Druga strona kasety.'],
  6:['Lidka, zagotujesz mi wodę?', 'W czym, Romek?'],
  7:['Rysiek, ta wiertarka to jeszcze długo?', 'Do niedzieli. Potem oddaję sąsiadowi.'],
  8:['Tomek, która godzina?', 'Czterdziesta piąta. Zaraz przerwa!'],
  9:['Janku, masz już obraz?', 'Mam. Tylko bramki poziomo uciekają.'],
  10:['Ula, pokręć trochę w lewo!', 'Tato, teraz odbieram radio z taksówki.'],
  11:['Jurek, a kto zmywa po imprezie?', 'Pani Mario, podobno ma padać.']
}

// Apartment numbers match the enamel plates in block.ts. The lift and
// flat 37 have their own actions, so keep their thresholds clear.
function threshold({x,y,z}:T.Vector3){
  if(Math.abs(x)<2.46||Math.abs(x)>3.31)return 0
  const level=Math.round(y/1.44)
  if(level<1||level>22||Math.abs(y-level*1.44)>.24)return 0
  if(level%2)return Math.abs(z+7.52)<.56?2*level+(x<0?1:2):0
  return x<0&&level!==18&&Math.abs(z+1.85)<.5?2*level+1:0
}
const answers=[
  'Jeśli to listonosz, proszę zostawić emeryturę i zabrać rachunki!',
  'Cichutko, właśnie nagrywam piosenkę z radia na kasetę.',
  'Kto tam? Jak po wiertarkę, to poszła piętro wyżej.',
  'Mecz jeszcze trwa! Po cukier w przerwie!',
  'Proszę chwilkę, zdejmuję łańcuch… z roweru. Drzwi się zacięły.',
  'Wszystkie słoiki już oddałam. Te po ogórkach też!',
  'Nie otworzę, bo kot ucieknie. Ostatnio wrócił windą.',
]
export function landing(scene:T.Scene,feet:T.Vector3,say:(name:string,line:string)=>void,reward?:()=>void){
  const approach:T.Group[]=[]
  let selected:T.Group|undefined
  const pool=spots.map(()=>({model:null as ReturnType<typeof person>|null,waveFrom:0,waveUntil:0,explainUntil:0}))
  const greetedByHand=new Set<Neighbor>()
  let waving=false,low=false,nextReaction=0
  let floor=0,time=0,nearest:Neighbor|undefined,greeted=false
  let nextChat=0,reply=false,focusUntil=0,delivery=0
  let tape:'idle'|'borrow'|'rewind'|'return'|'done'='idle'
  let readyAt=0
  let call:'idle'|'find'|'report'|'done'='idle'
  let laundry:'waiting'|'dropped'|'found'|'done'='waiting'
  let community:Society|undefined
  let dish:'idle'|'signal'|'report'|'done'='idle'
  function dishLine(name:string,manual:boolean){
    if(name==='Ula'){
      if(dish==='idle'&&manual)dish='signal'
      if(dish==='signal')return 'Tata łapie satelitę na pokrywkę. Podejdź do pana Władka i wybierz „Pomachaj”. Sprawdzę obraz!'
      if(dish==='report'){
        if(!manual)return 'No i co odebrał tata?'
        dish='done'
        reward?.()
        return 'Wreszcie obraz! '+(reward?'Masz piątaka. ':'')+'Tylko czemu na każdym kanale ty machasz?'
      }
      if(dish==='done')return 'Tata czeka na powtórkę. Mama czeka na pokrywkę.'
    }
    if(name==='Pan Władek'){
      if(dish==='signal')return 'Stań tu i pomachaj ręką. Jak złapię obraz, przestanę kręcić pokrywką.'
      if(dish==='report')return 'Odbiera! Powiedz Uli, że mamy pierwszy kanał. Drugi wymaga patelni.'
      if(dish==='done')return 'Program lokalny. Bardzo lokalny. Zasięg do windy.'
    }
  }
  let aerial:'idle'|'tuning'|'clear'|'done'='idle',steady=0
  function aerialLine(name:string,manual:boolean){
    if(name!=='Pan Janek')return
    if(aerial==='idle'&&manual){aerial='tuning';community?.beginAntenna()}
    if(aerial==='tuning')return 'Telewizor już działa, ale zasłaniasz sygnał! Kucnij przy mnie na dwie sekundy. Nie wstawaj, aż będzie 100%.'
    if(aerial==='clear'){
      aerial='done'
      if(!community||community.record('antenna'))reward?.()
      return 'Jest obraz! '+(reward?'Masz piątaka. ':'')+'Tylko czemu bramkarz sprzedaje proszek do prania?'
    }
    if(aerial==='done')return community?.line(name)??'To była reklama. Teraz mam mecz, ale sąsiad z góry komentuje szybciej niż telewizor.'
  }
  let pegs:T.InstancedMesh|undefined
  function laundryLine(name:string,manual:boolean){
    if(name==='Paweł'){
      if(manual&&laundry==='waiting'){
        laundry='dropped'
        pegs=new T.InstancedMesh(new T.BoxGeometry(.032,.026,.12),new T.MeshLambertMaterial(),3)
        const transform=new T.Matrix4()
        for(let i=0;i<3;i++){
          pegs.setMatrixAt(i,transform.makeRotationY(i*1.1).setPosition(-.28+i*.27,3*2.88+.015,-1.7-i*.09))
          pegs.setColorAt(i,new T.Color([0xff5933,0xffd91c,0x55caff][i]))
        }
        scene.add(pegs)
      }
      if(laundry==='dropped')return 'Rozsypałem spinacze! Kucnij przy kolorowych spinaczach przed moimi butami.'
      if(laundry==='found')return 'Oddaj je pani Zofii obok, zawiesi pranie.'
      if(laundry==='done')return 'Teraz mama przypięła mi koszyk do rękawa.'
    }
    if(name==='Pani Zofia'){
      if(laundry==='dropped')return 'Paweł szuka spinaczy. Kucnij przy nich, zanim wpadną do windy!'
      if(laundry==='found'){
        if(!manual)return 'Masz moje spinacze? Podaj, proszę!'
        laundry='done'
        reward?.()
        return 'Wreszcie! '+(reward?'Masz piątaka. ':'')+'Ostatnio po skarpetki szłam aż na Tarczową.'
      }
      if(laundry==='done')return 'Skarpetki wiszą parami. Nareszcie!'
    }
  }
  let door=0
  const lastKnock=new Map<number,number>()
  let secretBeat=0,secretKnown=false
  function knock(){
    const elapsed=time-(lastKnock.get(door)??-Infinity)
    if(door===13){
      if(elapsed<.2)return
      lastKnock.set(door,time)
      nextChat=time+10
      if(secretKnown){
        say('Mieszkanie 13','Swój! Zebranie klubu odwołane. Mama zabrała magnetowid.')
        return
      }
      if(!secretBeat||elapsed>4){
        secretBeat=1
        say('Mieszkanie 13','Klub VHS. Zapukaj dwa razy szybko, potem odczekaj sekundę i jeszcze raz.')
      }else if(secretBeat===1||elapsed>=1&&secretBeat===2){
        secretBeat=2
        say('Mieszkanie 13','Puk! Jeszcze raz, szybko!')
      }else if(secretBeat===2){
        secretBeat=3
        say('Mieszkanie 13','Puk, puk… Teraz sekunda przerwy i ostatni raz.')
      }else if(elapsed>=1){
        secretKnown=true
        reward?.()
        say('Mieszkanie 13','Hasło przyjęte! '+(reward?'Masz 5 zł za przewinięcie kasety. ':'')+'Tylko nie nagrywaj na weselu wujka!')
      }else{
        secretBeat=1
        say('Mieszkanie 13','Za szybko! Od nowa. Dwa szybkie, sekunda przerwy, jeden.')
      }
      return
    }
    if(elapsed<1)return
    lastKnock.set(door,time)
    focusUntil=time+3.8
    nextChat=time+12;reply=false;greeted=true
    let line=answers[door%answers.length]
    if(door===29)line=tape==='done'?'Słychać cały blok! Kto mu dał ten ołówek?!':'Magnetofon zjadł taśmę. Zapytaj Darka, czy nie trzeba pomóc.'
    if(door===25&&delivery===1)line='Romek jest na korytarzu. Powiedz mu, że Irena czeka na garnek!'
    if(door===9&&call==='report'){
      call='done'
      reward?.()
      line='Ciotka mówi, że ma dla niego naklejkę napastnika. '+(reward?'Masz piątaka za fatygę!':'Dzięki!')
    }else if(elapsed<8)line='Już słyszę! Teraz proszę zapukać od środka, bo klamka odpadła.'
    else if(door===9){
      if(call==='idle')call='find'
      line=call==='done'?'Tomek już dzwonił. Chciał dwóch napastników i trenera.':'Ciotka z Polic czeka przy telefonie! Znajdź Tomka na ósmym i wróć pod dziewiątkę.'
    }
    say('Mieszkanie '+door,line)
  }
  function phone(name:string,manual:boolean){
    if(name==='Pan Marian'&&call==='idle'&&!manual)return 'Słyszysz ten telefon? Zapukaj pod dziewiątkę, tu obok. Zaraz całe Police się rozłączą!'
    if(name==='Pani Celina'&&call==='find')return 'Tomek stoi obok. Powiedz, że do telefonu, bo na mleko już nie reaguje.'
    if(name==='Tomek'){
      if(call==='find'&&manual)call='report'
      if(call==='report')return 'Ciotka? Już lecę! Zapukaj pod 9 na drugim i powiedz, żeby nie odkładała słuchawki.'
      if(call==='done')return 'Ciotka przysłała napastnika! Teraz tylko muszę go odkleić z koperty.'
    }
  }
  function cassette(name:string,manual:boolean){
    if(name==='Darek'){
      if(tape==='idle'&&manual)tape='borrow'
      if(tape==='borrow')return 'Ola na piątym ma ołówek. Pożycz go, bo magnetofon zjadł mi taśmę!'
      if(tape==='rewind'){
        if(!manual)return 'Masz ołówek? Chodź, ratujemy kasetę!'
        readyAt=time+3
        tape='return'
        return 'Kręcę, kręcę… Jeszcze trzy sekundy i oddam ołówek!'
      }
      if(tape==='return')return time<readyAt?'Jeszcze obrót… Nie ciągnij, bo pęknie!':'Gra! Zanieś ołówek Oli na piąte, zanim zacznie się matematyka.'
      if(tape==='done')return 'Cała strona B to mama Marka, jak woła go na obiad!'
    }
    if(name==='Ola'){
      if(tape==='borrow'&&manual){
        tape='rewind'
        return 'Proszę, mój jedyny HB. Zanieś Darkowi na siódme i koniecznie oddaj!'
      }
      if(tape==='rewind')return 'Darek czeka na siódmym. Tylko bez ostrzenia!'
      if(tape==='return'){
        if(time<readyAt)return 'Poczekaj chwilę, Darek jeszcze przewija.'
        if(!manual)return 'Udało się? Oddasz mi ołówek?'
        tape='done'
        reward?.()
        return 'Dzięki! '+(reward?'Masz piątaka. ':'')+'Teraz mogę odrobić matmę. Chyba że ktoś ma jeszcze kasetę?'
      }
      if(tape==='done')return 'Ołówek działa. Gorzej z ułamkami.'
    }
    if(name==='Marek'&&tape==='borrow')return 'Ola stoi obok. Ma napęd do kaset z gumką na końcu.'
    if(name==='Pani Halina'&&(tape==='done'||tape==='return'&&time>=readyAt))return 'Kto naprawił Darkowi magnetofon?! Już było tak cicho!'
  }
  const replies=new Set<Neighbor>()
  function speak(n:Neighbor,manual=false){
    const [slot,name,first,second]=n
    const actor=pool[slot]
    actor.waveFrom=time;actor.waveUntil=time+.95
    focusUntil=time+3.8
    nextChat=time+12;reply=false
    greeted=true
    const line=dishLine(name,manual)??aerialLine(name,manual)??laundryLine(name,manual)??cassette(name,manual)??phone(name,manual)??community?.line(name)
    if(line)say(name,line)
    else if(manual&&name==='Irena'&&delivery<3){
      if(delivery===2){
        delivery=3;reward?.()
        say(name,'Garnek wrócił! '+(reward?'Masz piątaka. ':'')+'A pokrywka pewnie odbiera satelitę na dziesiątym.')
      }else{
        delivery=1
        say(name,'Powiedz panu Romanowi na szóstym, że jego garnek czeka na pierwszym. Niech odda mój!')
      }
    }else if(manual&&name==='Pan Roman'&&(delivery===1||delivery===2)){
      delivery=2
      say(name,'A to ten z gołąbkami! Masz garnek Ireny. Zanieś go na pierwsze, tylko nie zaglądaj pod pokrywkę.')
    }else if(replies.delete(n)) say(name,second)
    else {replies.add(n);say(name,first)}
  }
  let heavy=false,lastThump=-Infinity
  let danceTime=0,danceComment=false
  function update(dt:number,active:boolean,canSpeak:boolean,wave=false,crouched=false,landingWeight=0,dancing=false){
    time+=dt
    const thump=!heavy&&landingWeight>.52
    heavy=landingWeight>.52
    const hello=wave&&!waving,duck=crouched&&!low
    waving=wave;low=crouched
    door=active?threshold(feet):0
    nearest=undefined
    const next=active && Math.abs(feet.x)<3.4 && feet.z<0 && feet.z>-8.8
      ? Math.floor((feet.y+1)/2.88) : 0
    const changed=next!==floor
    if(changed)steady=0
    danceTime=dancing&&next===7&&Math.abs(feet.y-20.16)<.3&&feet.z> -3.4?danceTime+dt:0
    if(!danceTime)danceComment=false
    if(pegs)pegs.visible=next===3&&laundry==='dropped'
    if(changed){
      approach.length=0
      selected=undefined
      for(const {model} of pool)if(model)model.visible=false
      floor=next;greeted=reply=false;focusUntil=0;nextChat=time+4.5
    }
    const group=groups[floor]
    if(!group)return
    // Build at most one new rig per frame, prioritising the closest resident.
    let pending=-1,min=Infinity
    for(const [i] of group){
      if(pool[i].model)continue
      const [,x,z]=spots[i],d=(x-feet.x)**2+(z-feet.z)**2
      if(d<min){pending=i;min=d}
    }
    if(pending>=0){
      const model=person(spots[pending][0])
      pool[pending].model=model
      scene.add(model)
    }
    let best=1.6
    for(const n of group){
      const [i,name]=n,actor=pool[i],model=actor.model
      if(!model)continue
      const [,x,z,rest]=spots[i]
      if(changed||pending===i){
        actor.waveFrom=actor.waveUntil=actor.explainUntil=0
        model.name=name
        model.userData.hallResident=floor+'/'+i
        approach.push(model)
        model.position.set(x,floor*2.88+(z<-6?1.44:0),z)
        model.rotation.y=rest
        model.visible=true
        model.userData.speed=0
        model.userData.squat=0
      }
      const dx=feet.x-model.position.x,dz=feet.z-model.position.z
      const distance=Math.hypot(dx,dz)
      const same=Math.abs(feet.y-model.position.y)<.48
      if(same&&distance<best&&(!selected||selected===model)){nearest=n;best=distance}
      const attentive=same&&distance<1.85
      const joining=danceTime>.45+i*.23&&i>=1&&i<=4&&distance<3.6
      model.userData.dance=joining
      const searching=name==='Paweł'&&laundry==='dropped'
      if(name==='Paweł')model.userData.squat=T.MathUtils.damp(model.userData.squat,searching?1:0,9,dt)
      // Visit the window or look towards the lift, staying in a personal lane.
      const period=13+(i+floor)%6,phase=(time+i*4+floor*3)%period
      const pace=phase<4?1:0
      const targetZ=z-(i<5?.65:.28)*pace
      const yielding=same&&distance<.92
      const targetX=yielding?x+(dx>0?-.31:.31):x
      const step=Math.min(.09,dt)*.76
      const mx=T.MathUtils.clamp(targetX-model.position.x,-step,step)
      const mz=selected===model||attentive||searching||joining?0:T.MathUtils.clamp(targetZ-model.position.z,-step,step)
      model.position.x+=mx;model.position.z+=mz
      model.userData.speed=T.MathUtils.damp(model.userData.speed,dt>0?Math.hypot(mx,mz)/dt:0,10,dt)
      const partner=n===group[0]?group[1]:group[0]
      const chatting=i<5&&time<nextChat&&(reply||actor.explainUntil>time)&&time>=focusUntil
      const yaw=attentive?Math.atan2(dx,dz):Math.abs(mz)>.001?Math.atan2(mx,mz):
        chatting?Math.atan2(spots[partner[0]][1]-x,spots[partner[0]][2]-z):rest
      const delta=yaw-model.rotation.y
      model.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-5*dt))
      model.userData.lookYaw=attentive?0:.32*Math.sin(time*1.6+i*2)
      model.userData.lookPitch=searching?.55:attentive&&crouched?.4:yielding?.16:0
      model.userData.wave=time>=actor.waveFrom&&time<actor.waveUntil
      model.userData.teach=name==='Darek'&&time<readyAt||!attentive&&time<actor.explainUntil||
        name==='Pan Janek'&&aerial==='tuning'&&attentive&&crouched
    }
    if(selected)door=0
    if(aerial==='tuning'||aerial==='clear'){
      const janek=nearest?.[1]==='Pan Janek'&&!door?nearest:undefined
      steady=janek&&crouched?steady+dt:0
      if(steady>=2)aerial='clear'
      if(janek&&aerial==='clear'&&canSpeak){speak(janek);return}
      if(janek&&crouched)return
    }
    if(pegs?.visible&&crouched&&Math.abs(feet.y-8.64)<.3&&Math.hypot(feet.x,feet.z+1.79)<1.05){
      pegs.visible=false
      laundry='found'
      greeted=true;reply=false;focusUntil=time+3.8;nextChat=time+12
      say('Paweł','Wszystkie trzy! Daj je pani Zofii po lewej.')
      return
    }
    if(!danceComment&&danceTime>=2&&canSpeak&&pool[0].model?.visible){
      danceComment=true
      pool[0].explainUntil=time+2.5
      say('Pani Halina','Miała być cisza nocna! Dobra, jeszcze jeden kawałek i zbieramy podpisy.')
      greeted=true;nextChat=time+12
      return
    }
    if(thump&&nearest&&!door&&canSpeak&&time>=nextReaction){
      const [slot,name]=nearest
      pool[slot].explainUntil=time+1.6
      say(name,time-lastThump<18?'Jeszcze jeden skok i wystawiam ci notę za lądowanie!':
        floor===7?'Pierzyna, ścisz bas! A, to ty tak skaczesz.':'Ciszej z tym tupaniem! U sąsiada piętro niżej żyrandol tańczy.')
      lastThump=time;nextReaction=time+4;focusUntil=time+3;nextChat=time+12;greeted=true
      return
    }
    // A deliberate wave counts even while another subtitle owns the screen.
    if(hello&&!door&&dish==='signal'&&nearest?.[1]==='Pan Władek'){
      dish='report'
      const actor=pool[nearest[0]]
      actor.waveFrom=time+.2;actor.waveUntil=time+1.65
      nextReaction=time+4;greeted=true;reply=false;focusUntil=time+3;nextChat=time+12
      if(canSpeak)say(nearest[1],dishLine(nearest[1],false)!)
      return
    }
    if(nearest&&!door&&time>=nextReaction&&(hello||duck)){
      const [slot,name]=nearest
      const actor=pool[slot]
      nextReaction=time+4
      if(hello){
        // Nearby bystanders follow the first wave, without calling down the stairs.
        for(const [i] of group){
          const other=pool[i],p=other.model?.position
          if(!p||Math.abs(p.y-feet.y)>.48||p.distanceToSquared(feet)>3.2**2)continue
          other.waveFrom=time+(i===slot?.12:.35+i*.09)
          other.waveUntil=other.waveFrom+1.25
        }
      }else actor.explainUntil=time+1.8
      if(canSpeak){
        greeted=true;reply=false;focusUntil=time+3.8;nextChat=time+12
        if(hello){
          const again=greetedByHand.has(nearest)
          greetedByHand.add(nearest)
          say(name,again?'Znowu się widzimy! Ty tu mieszkasz czy robisz obchód?':
            floor===7?'Dzień dobry! Ręka w górze, zapisuję głos za ciszą nocną.':'Dzień dobry! Wreszcie ktoś, kto się na klatce wita.')
        }else say(name,floor===1?'Szukasz drobnych? Fiszu już tu zamiatał.':
          'Sznurówka? Zawiąż na dwa supełki, bo do windy jeszcze kawałek.')
      }
    }
    if(!canSpeak||door||selected)return
    if(nearest&&!greeted){speak(nearest);return}
    if(time>=nextChat&&Math.abs(feet.y-floor*2.88)<.48&&feet.z> -3.4){
      const [slot,name]=group[Number(reply)]
      if(!pool[slot].model)return
      say(name,chatter[floor][Number(reply)])
      pool[slot].explainUntil=time+2.6
      nextChat=time+(reply?46:4.2)
      reply=!reply
    }
  }
  function capture(){
    return {dish,delivery,tape,delay:Math.max(0,readyAt-time),call,laundry,secretKnown,secretBeat,
     knockAge:time-(lastKnock.get(13)??time-5)}
  }
  function restore(v:ReturnType<typeof capture>){
    if(!v)return
    dish=['signal','report','done'].includes(v.dish)?v.dish:'idle'
    if(Number.isInteger(v.delivery)&&v.delivery>=0&&v.delivery<=3)delivery=v.delivery
    if(['idle','borrow','rewind','return','done'].includes(v.tape))tape=v.tape
    if(Number.isFinite(v.delay))readyAt=time+Math.min(3,Math.max(0,v.delay))
    if(['idle','find','report','done'].includes(v.call))call=v.call
    if(v.laundry==='dropped'&&!pegs){laundry='waiting';laundryLine('Paweł',true)}
    if(['waiting','dropped','found','done'].includes(v.laundry))laundry=v.laundry
    secretKnown=v.secretKnown===true
    if(Number.isInteger(v.secretBeat)&&Number.isFinite(v.knockAge)){
     secretBeat=v.secretBeat;lastKnock.set(13,time-v.knockAge)
    }
  }
  return {
    capture,restore,update,
    bindSociety(value:Society){
      community=value
      aerial=value.antennaStage;steady=0
    },
    approach,
    waitFor(actor?:T.Group){selected=actor&&approach.includes(actor)?actor:undefined},
    get action(){
      if(door)return 'Zapukaj · '+door
      if(nearest?.[1]==='Pan Władek'&&dish==='signal')return 'Pomachaj'
      if(nearest?.[1]==='Pan Władek'&&dish==='report')return 'Wróć do Uli'
      if(nearest?.[1]==='Ula'&&dish==='report')return 'Zdaj relację'
      if(nearest?.[1]==='Pan Janek'){
        if(aerial==='clear')return 'Obraz 100%'
        if(aerial==='tuning')return steady>0?'Sygnał '+Math.floor(steady*10)*5+'%':'Kucnij · 2 s'
      }
      return nearest?.[1]??''
    },
    talk(){
      if(door){knock();return true}
      if(!nearest)return false
      // The action button doubles as a progress label. An accidental tap
      // during tuning must not replay the hint or interrupt another line.
      if(nearest[1]==='Pan Janek'&&(aerial==='clear'||aerial==='tuning'&&steady>0))return true
      speak(nearest,true);return true
    }
  }
}
