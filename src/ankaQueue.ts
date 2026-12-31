type Page=(title:string,body:string,options:[string,()=>void][])=>void
type Wallet={cash:number,rep:number,queue:number,loan:number,due:number,collection:number}
const crowd=[
 ['Mietek','Trzy złote za piwo? Wczoraj za tyle kupiłem dwa!','Wczoraj kupił pan dwie puste butelki.'],
 ['Halina','Przecież na półce było 1,50!','Za musztardę, pani Halino. To jest szampon.'],
 ['Zenek','A rabat dla stałego klienta? Stoję tu od rana!','To może zacząć od zapłacenia za wczoraj?']
] as const
export function pass(place:number,correct:boolean){
 return correct?place+1:Math.max(0,place-1)
}
export function lineUp(w:Wallet,page:Page,save:()=>void,shop:()=>void){
 function turn(message=''){
  const pos=w.queue
  const [name,price,reply]=crowd[pos]!
  const left=Math.random()<.5
  const move=(ok:boolean)=>{
   w.queue=pass(pos,ok)
   if(w.queue===3){w.queue=0;save();shop();return}
   save()
   turn(ok?'Udało się!':pos?'Koszyk blokuje drogę. Cofasz się o miejsce.':'Koszyk blokuje drogę. Spróbuj jeszcze raz.')
  }
  page('ANKA · Kolejka',`<b>Przed tobą · ${3-pos}</b>  ${message}<br><br>${name}: „${price}”<br>Basia: „${reply}”<br><br>${name} odstawia koszyk ${left?'na prawo':'na lewo'}. Omiń go wolną stroną.`,[
   ['← W lewo',()=>move(left)],['W prawo →',()=>move(!left)],
   ['Poczekaj na swoją kolej',()=>page('Przy taśmie',name+' szuka drobnych. Basia: „Może być bez grosika?”',[['Idź za koszykiem',()=>move(true)]])]
  ])
 }
 turn()
}
export function borrow(w:Wallet,now:number){
 if(w.loan)return false
 w.cash+=10;w.loan=12;w.due=now+15*60*1000
 return true
}
export function repay(w:Wallet){
 const amount=Math.min(w.loan,w.cash)
 w.loan-=amount;w.cash-=amount
 if(!w.loan)w.due=0
 return amount
}
export function collect(w:Wallet){
 if(w.collection!==2)return false
 w.collection=3;w.cash+=4;w.rep++
 return true
}
export function pubDesk(w:Wallet,page:Page,save:()=>void,challenge:()=>void,dance:(name:string)=>void,slots:()=>void,neon:()=>void,dice:()=>void,first=''){
 function desk(note=''){
  const late=w.loan>0&&Date.now()>=w.due
  const items:[string,()=>void][]=[]
  if(w.loan){
   if(w.cash>0)items.push(['Spłać · '+Math.min(w.cash,w.loan)+' zł',()=>{repay(w);save();desk('Wpłata przyjęta.')}])
  }else items.push(['Pożycz 10 zł',()=>page('Zeszyt Fisza','Dostajesz 10 zł. Oddajesz 12 zł w ciągu 15 minut, także poza grą. Po terminie Gienek blokuje gry i taniec u Fisza do spłaty. Dług dalej nie rośnie.',[
   ['Biorę',()=>{borrow(w,Date.now());save();desk('Fisz odlicza dychę.')}],['Wróć',()=>desk()]
  ])])
  if(!w.collection)items.push(['Zlecenie · Mirek',()=>page('Rachunek za oranżadę','Mirek przy boisku ma u mnie zaległy rachunek. Przynieś kopertę, dostaniesz 4 zł.',[
   ['Przyjmij',()=>{w.collection=1;save();desk('Znajdź Mirka przy boisku.')}],['Wróć',()=>desk()]
  ])])
  if(w.collection===2)items.push(['Oddaj kopertę',()=>{if(collect(w))save();desk('Fisz: „Wreszcie! A już miałem wysłać Gienka na rowerze.” +4 zł · reputacja +1')}])
  if(!late)items.push(['Siódemki',slots],['Kości',dice],['Neon 96',neon],['Taniec w parze',partners],['Przepij Fisza',challenge])
  page('uFISZA · Pan Fisz',`<b>${w.cash} zł · Dług ${w.loan} zł</b><br>${late?'Gienek z ochrony: „Najpierw rachunek, potem parkiet!”':w.loan?'Do spłaty zostało '+Math.ceil((w.due-Date.now())/60000)+' min.':'„Co podać?”'}<br>${w.collection===1?'Mirek przy boisku · odbierz kopertę.<br>':''}${note}`,items)
 }
 function partners(){
  page('Parkiet · uFISZA','Profesjonalne tancerki · jedna runda za 2 zł. Rita uczy disco, Iza woli twist. W parze łatwiej trafić w rytm.',[
   ...(['Rita','Iza'] as const).map((name):[string,()=>void]=>[name+' · 2 zł',()=>{
    if(w.cash<2)return desk('Brakuje pieniędzy na taniec.')
    w.cash-=2;save();dance(name)
   }]),['Wróć',()=>desk()]
  ])
 }
 desk(first)
}
