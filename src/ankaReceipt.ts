type Counter={receiptClues:number,cash:number,rep:number}
type Options=[string,()=>void][]
type Page=(title:string,body:string,options:Options)=>void
const witnesses=[
 ['Halina','„Dwa mleka po 2 zł. Jedno do kawy, drugie dla kota. Kot ma większą emeryturę niż ja!”'],
 ['Mietek','„Stałem przy kasie. Halina wzięła jeszcze chleb za 3 zł. Pamiętam, bo ostatni był mój!”'],
 ['Zenek','„Oddała dwie butelki po złotówce. Basia zamiast odjąć kaucję, nabiła ją drugi raz na plus!”']
] as const
const all=7,settled=8
export function receiptMystery(w:Counter,page:Page,save:()=>void,back:()=>void){
 function open(note=''){
  const done=w.receiptClues===settled
  const options:Options=[]
  const notes:string[]=[]
  witnesses.forEach(([who,says],i)=>{
   const bit=1<<i
   if(done||w.receiptClues&bit)notes.push('<b>'+who+'</b> '+says)
   else options.push(['Zapytaj · '+who,()=>{
    if(w.receiptClues!==settled){w.receiptClues|=bit;save()}
    open()
   }])
  })
  if(w.receiptClues===all){
   notes.push('<b>Ile powinna zapłacić Halina?</b>')
   for(const amount of [7,9,5])options.push([amount+' zł',()=>{
    if(w.receiptClues!==all)return
    if(amount!==5)return open('Basia: „Policz jeszcze raz. Za zwrot butelek oddaję pieniądze.”')
    w.receiptClues=settled
    w.rep++
    w.cash+=2
    save()
    open()
   }])
  }
  options.push(['Wróć do kasy',back])
  const lead=done?'Halina odzyskała 4 zł. Połowę dała ci za pomoc. <b>+2 zł · Reputacja +1</b>':note||'Basia: „Na paragonie 9 zł, a Halina mówi, że ją naciągam. Zapytaj ludzi z kolejki, co kupiła.”'
  page('ANKA · Podejrzany paragon',[lead,...notes].join('<br><br>'),options)
 }
 open()
}
