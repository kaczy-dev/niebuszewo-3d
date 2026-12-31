// Both cabinets use only local, non-transferable play counters.
export const symbols=['★','7','◆','♠','☀']
export function spin(credits:number,random=Math.random){
 if(!Number.isInteger(credits)||credits<1)return null
 const reels=Array.from({length:3},()=>symbols[Math.floor(random()*symbols.length)]!)
 const unique=new Set(reels).size
 const prize=unique===1?6:unique===2?1:0
 return {reels,prize,credits:credits-1+prize}
}
export function venue(x:number,y:number,z:number){
 if(Math.abs(x+100)>=6.9||y>1.8||z<42||z>50)return ''
 if(z<46.5&&x< -102)return 'SALA GIER'
 if(z<46.5&&x> -98)return 'AUTOMATY'
 return 'U FISZA'
}
export function station(x:number,y:number,z:number){
 if(!venue(x,y,z))return ''
 if(z>=44.5&&Math.hypot(x+100,z-43.8)<2.2)return 'Irena'
 if(z>=43&&Math.hypot(x+104,z-43)<2.2)return 'Neon'
 if(z>=43&&Math.hypot(x+96,z-43)<2.2)return 'Siódemki'
 return ''
}

type Page=(title:string,body:string,buttons:[string,()=>void][])=>void
export function cabinets(box:HTMLDialogElement,page:Page,close:()=>void){
 let credits=5
 let timer=0
 const cancel=()=>{clearTimeout(timer);timer=0}
 function slots(){
  page('Siódemki','<div class="reels" aria-hidden="true"><i>★</i><i>7</i><i>◆</i></div><b id="payout" role="status"></b><br>Trzy takie same dają 6 żetonów, para zwraca 1. Żetony są darmowe i bez wartości pieniężnej.',[['Zakręć · 1',play],['Odejdź',close]])
  const cells=Array.from(box.querySelectorAll<HTMLElement>('.reels i'))
  const status=box.querySelector<HTMLElement>('#payout')!
  const start=box.querySelector<HTMLButtonElement>('nav button')!
  status.textContent='Żetony · '+credits
  function play(){
   if(timer)return
   if(!credits){credits=5;status.textContent='Żetony · 5';start.textContent='Zakręć · 1';return}
   const result=spin(credits)!
   credits=result.credits;start.disabled=true
   let step=0
   function roll(){
    cells.forEach((c,i)=>{
     const stopped=step>=6+i*3
     c.textContent=stopped?result.reels[i]!:symbols[(step+2*i)%5]!
     c.classList.toggle('rolling',!stopped)
    })
    if(++step<=12){timer=window.setTimeout(roll,75);return}
    timer=0;start.disabled=false
    status.textContent=result.reels.join(' ')+' · '+(result.prize===6?'Trójka!':result.prize?'Para!':'Pudło.')+' Żetony · '+credits
    if(!credits)start.textContent='Nowa pula · 5'
   }
   roll()
  }
  if(!credits)start.textContent='Nowa pula · 5'
 }
 function neon(win:()=>void){
  page('Neon 96','<b id="round" role="status">Zapamiętaj kolejność błysków.</b><div class="pads"></div>',[['Start',start],['Odejdź',close]])
  const status=box.querySelector<HTMLElement>('#round')!
  const play=box.querySelector<HTMLButtonElement>('nav button')!
  const seq:number[]=[]
  let pos=0,active=false
  const pads=['▲','●','◆','■'].map((shape,n)=>{
   const pad=document.createElement('button')
   pad.textContent=shape;pad.setAttribute('aria-label','Pole '+(n+1))
   pad.onclick=()=>{
    if(!active)return
    if(seq[pos++]!==n){
     active=false;play.disabled=false;play.textContent='Od nowa'
     status.textContent='Pomyłka. Runda '+(seq.length-1)+' z 3.'
    }else if(pos===seq.length){
     active=false
     if(seq.length===4){win();return}
     status.textContent='Dobrze! Teraz o jeden więcej.'
     timer=window.setTimeout(next,700)
    }else status.textContent='Dobrze · '+pos+' / '+seq.length
   }
   box.querySelector('.pads')!.append(pad)
   return pad
  })
  function start(){
   seq.length=0;seq.push(Math.floor(Math.random()*4));play.disabled=true;next()
  }
  function next(){
   pos=0
   seq.push((seq[seq.length-1]!+1+Math.floor(Math.random()*3))%4)
   status.textContent='Runda '+(seq.length-1)+' / 3 · Patrz'
   let i=0
   function blink(){
    const pad=pads[seq[i++]!]!
    pad.classList.add('flash')
    timer=window.setTimeout(()=>{
     pad.classList.remove('flash')
     if(i<seq.length)timer=window.setTimeout(blink,210)
     else{timer=0;active=true;status.textContent='Powtórz · 0 / '+seq.length}
    },480)
   }
   timer=window.setTimeout(blink,400)
  }
 }
 function dice(result=''){
  const roll=(even:boolean)=>{
   if(!credits)return
   const value=1+Math.floor(Math.random()*6)
   const won=(value%2===0)===even
   credits+=won?1:-1
   dice('Wypadło '+value+' · '+(won?'Wygrana +1':'Strata −1'))
  }
  page('Kości · uFISZA','Obstaw wynik rzutu za jeden darmowy żeton. Żetonów nie można wymienić na pieniądze.<br><b>Żetony · '+credits+'</b><br>'+result,credits?[
   ['Parzyste',()=>roll(true)],['Nieparzyste',()=>roll(false)],['Odejdź',close]
  ]:[['Weź 5 żetonów',()=>{credits=5;dice()}],['Odejdź',close]])
 }
 return {slots,neon,dice,cancel}
}
