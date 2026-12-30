export type Deed='help'|'hit'|'steal'|'lie'
type History={helped?:boolean,cheated?:boolean,owed?:number}
export type Relations=Record<string,History>
type Wallet={rep:number,cash:number,relations:Relations}

export function resolveDeed(player:Wallet,name:string,deed:Deed){
 const history=player.relations[name]??={}
 const debt=history.owed??0
 if(deed==='help'){
  if(debt){
   if(player.cash<debt)return 'Najpierw oddaj moje '+debt+' zł. Na krechę to ja mogę kupić kredę.'
   player.cash-=debt;history.owed=0;player.rep++
   return 'Pieniądze wróciły. Zaufanie jeszcze idzie po schodach.'
  }
  if(history.helped)return 'Dzięki, siatki już w domu. Mam ci je znieść jeszcze raz?'
  history.helped=true;player.rep+=2;player.cash++
  return 'Dzięki za wniesienie zakupów! Złotówka na oranżadę.'
 }
 if(deed==='hit'){
  player.cash=Math.max(0,player.cash-5);player.rep-=4
  return 'Co to, boks na klatce?! Sąsiedzi wzywają patrol. Płacisz do 5 zł kary.'
 }
 if(history.cheated||player.rep<=-4){
  player.rep--
  return 'Cały blok już wie. Nawet domofon przed tobą ostrzega!'
 }
 const amount=deed==='steal'?4:2
 history.cheated=true;history.owed=amount
 player.cash+=amount;player.rep-=deed==='steal'?3:2
 return deed==='steal'?'Zniknęły mi cztery złote! Firanki w oknach już się ruszają.':'Dwa złote za parking? Przecież ja tu stoję pieszo!'
}
