export type Deed='help'|'hit'|'steal'|'lie'
type History={helped?:boolean,cheated?:boolean,owed?:number,last?:Deed|'repaid'}
export type Relations=Record<string,History>
type Wallet={rep:number,cash:number,relations:Relations}

export function recall(relations:Relations,name:string,rep:number):string{
 const h=relations[name]
 const debt=h?.owed
 if(debt&&Number.isSafeInteger(debt)&&debt>0){
  const reason=h.last==='hit'?'Po tej bójce trzymaj dystans.':h.last==='lie'?'Za parking dla pieszych? Dobre sobie.':h.last==='steal'?'Wciąż pamiętam tę znikającą gotówkę.':'Pamiętam nasz rachunek.'
  return reason+' Oddaj mi '+debt+' zł.'
 }
 if(h?.last==='hit')return rep>=4?'Cały blok cię chwali, a ja jeszcze pamiętam ten cios.':'Ręce przy sobie. Po ostatnim razie mam dość boksu.'
 if(h?.last==='repaid'||(!h?.last&&h?.cheated&&debt===0))return rep<0?'Dług spłacony, ale portfel dalej trzymam z przodu.':'Pieniądze wróciły. Możemy zacząć od nowa.'
 if(h?.last==='help'||h?.helped)return rep<0?'Różnie o tobie mówią, ale te siatki pamiętam. Dzięki!':'Dzięki za siatki! Sąsiad pytał, czy pomagasz też przy przeprowadzkach.'
 if(rep>=4)return 'Na ławce mówią, że można na ciebie liczyć. Masz chwilę?'
 if(rep<=-4)return 'Na ławce ostrzegali, żeby przy tobie pilnować kieszeni.'
 return ''
}

export function resolveDeed(player:Wallet,name:string,deed:Deed){
 const history=player.relations[name]??={}
 const debt=history.owed??0
 if(deed==='help'){
  if(debt){
   if(player.cash<debt)return 'Najpierw oddaj moje '+debt+' zł. Na krechę to ja mogę kupić kredę.'
   player.cash-=debt;history.owed=0;history.last='repaid';player.rep++
   return 'Pieniądze wróciły. Zaufanie jeszcze idzie po schodach.'
  }
  if(history.helped)return 'Dzięki, siatki już w domu. Mam ci je znieść jeszcze raz?'
  history.helped=true;history.last=deed;player.rep+=2;player.cash++
  return 'Dzięki za wniesienie zakupów! Złotówka na oranżadę.'
 }
 if(deed==='hit'){
  history.last=deed;player.cash=Math.max(0,player.cash-5);player.rep-=4
  return 'Co to, boks na klatce?! Sąsiedzi wzywają patrol. Płacisz do 5 zł kary.'
 }
 if(history.cheated||player.rep<=-4){
  player.rep--
  return 'Cały blok już wie. Nawet domofon przed tobą ostrzega!'
 }
 const amount=deed==='steal'?4:2
 history.cheated=true;history.owed=amount;history.last=deed
 player.cash+=amount;player.rep-=deed==='steal'?3:2
 return deed==='steal'?'Zniknęły mi cztery złote! Firanki w oknach już się ruszają.':'Dwa złote za parking? Przecież ja tu stoję pieszo!'
}
