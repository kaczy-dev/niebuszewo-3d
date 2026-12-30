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

export function landing(scene:T.Scene,feet:T.Vector3,say:(name:string,line:string)=>void){
  const pool = spots.map(()=>({model:null as ReturnType<typeof person>|null,waveUntil:0}))
  let floor=0, time=0, nearest:Neighbor|undefined, greeted=false
  const replies=new Set<Neighbor>()
  function speak(n:Neighbor){
    const [slot,name,first,second]=n
    pool[slot].waveUntil=time+.95
    if(replies.delete(n)) say(name,second)
    else {replies.add(n);say(name,first)}
    greeted=true
  }
  function update(dt:number,active:boolean,canSpeak:boolean){
    time+=dt
    nearest=undefined
    const next=active && Math.abs(feet.x)<3.4 && feet.z<0 && feet.z>-8.8
      ? Math.floor((feet.y+1)/2.88) : 0
    if(next!==floor){
      for(const {model} of pool) if(model) model.visible=false
      floor=next
      greeted=false
      for(const [i,name] of groups[floor]??[]){
        const [color,x,z,yaw]=spots[i]
        const actor=pool[i]
        if(!actor.model){
          actor.model=person(color)
          scene.add(actor.model)
        }
        actor.waveUntil=0
        actor.model.name=name
        actor.model.position.set(x,floor*2.88+(z<-6?1.44:0),z)
        actor.model.rotation.y=yaw
        actor.model.visible=true
      }
    }
    if(!groups[floor]) return
    let best=1.6
    for(const n of groups[floor]){
      const i=n[0],actor=pool[i],model=actor.model!
      const dx=feet.x-model.position.x,dz=feet.z-model.position.z
      const distance=Math.hypot(dx,dz)
      const same=Math.abs(feet.y-model.position.y)<.48
      if(same && distance<best){nearest=n;best=distance}
      const attentive=same && distance<1.85
      const yaw=attentive?Math.atan2(dx,dz):spots[i][3]
      const delta=yaw-model.rotation.y
      model.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-5*dt))
      model.userData.lookYaw=attentive?0:.32*Math.sin(time*1.6+i*2)
      model.userData.wave=time<actor.waveUntil || (!attentive && (time+i*3)%14<.8)
    }
    if(nearest && !greeted && canSpeak) speak(nearest)
  }
  return {
    update,
    get action(){return nearest?.[1]??''},
    talk(){if(!nearest) return false;speak(nearest);return true}
  }
}
