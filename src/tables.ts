import {Chess,type Square} from 'chess.js'
import {Match,shoot,holes,fits,type Kind,type Move,type View} from './tableRules'
import type {Reply,TableRequest} from './tableHost'
import {sound} from './sound'
import './tables.css'
import {decodeTable,encodeTable,type TableClock} from './tableResume'
import {gameStorage} from './save'

const saveKey='table96'
export function pendingTable():Kind|undefined{
 return decodeTable(gameStorage.getItem(saveKey))?.game.kind
}

type Link={active:boolean,listenTables:(f?: (r:Reply)=>void)=>void,table:(r:TableRequest)=>void}
const npc={Karty:'Ela',Szachy:'Hanka',Bilard:'Iza'}
const rules={
 Karty:'Ósemki · dopasuj kolor lub wartość. Ósemka pasuje zawsze i zostawia swój kolor. Gdy nie masz ruchu, dobierz. Wygraj, pozbywając się kart.',
 Szachy:'Dotknij figury, potem zaznaczonego pola. Gracz 1 gra białymi.',
 Bilard:'Dotknij sukna, aby wycelować. Ustaw siłę i uderz. Każda bila to punkt i kolejny ruch. Biała kończy turę. Wygrywa 6 punktów lub przewaga po ostatniej bili.'
}
export function tables(kind:Kind,link:Link,resume:()=>void){
 const d=document.createElement('dialog')
 d.className='table43'
 document.body.append(d)
 const main=document.createElement('div')
 const heading=document.createElement('header')
 heading.textContent=kind+' · Piwnica 43'
 d.append(heading,main)
 function btn(parent:HTMLElement,label:string,fn:()=>void,disabled=false){
  const b=document.createElement('button')
  b.textContent=label;b.disabled=disabled;b.onclick=fn;parent.append(b)
  return b
 }
 function text(label:string){
  const p=document.createElement('p');p.textContent=label;main.append(p);return p
 }
 let local:Match|undefined,online=false,timer=0,frame=0,last=-1
 let save:()=>void=()=>{},pause:()=>void=()=>{},restart:()=>void=()=>{}
 function visibility(){
  if(!local)return
  if(document.hidden)pause()
  else restart()
 }
 const pagehide=()=>{if(local)pause()}
 const pageshow=()=>{if(local&&!document.hidden)restart()}
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('pagehide',pagehide)
 window.addEventListener('pageshow',pageshow)
 function stop(){
  if(local)gameStorage.setItem(saveKey,'')
  save=pause=restart=()=>{}
  clearTimeout(timer);cancelAnimationFrame(frame)
  if(online){link.listenTables();link.table({leave:true})}
  online=false;local=undefined;last=-1
 }
 btn(heading,'Wstań',()=>d.close())
 d.onclose=()=>{
  document.removeEventListener('visibilitychange',visibility)
  window.removeEventListener('pagehide',pagehide)
  window.removeEventListener('pageshow',pageshow)
  stop();d.remove();resume()
 }
 d.onkeydown=e=>e.stopPropagation()
 function menu(){
  stop();main.replaceChildren()
  text(rules[kind])
  btn(main,'Graj z NPC · '+npc[kind],()=>{local=new Match(kind);render(local.view(0))})
  if(link.active)btn(main,'Graj online',()=>{
   online=true
   show('Łączenie…');link.listenTables(show);link.table({join:kind})
  })
  else text('Online · dołącz najpierw do pokoju w menu Multiplayer.')
 }
 function show(r:Reply){
  if(typeof r!=='string'){render(r);return}
  cancelAnimationFrame(frame);main.replaceChildren();text(r);btn(main,'Wybór gry',menu)
 }
 function render(v:View,clock:TableClock={elapsed:0,angle:0,power:92}){
  if(!d.open||v.kind!==kind)return
  cancelAnimationFrame(frame);clearTimeout(timer)
  let started=performance.now()-clock.elapsed,paused=false
  const elapsed=()=>Math.min(1900,Math.max(0,performance.now()-started))
  let drawShot:(()=>void)|undefined
  if(local){
   save=()=>{
    if(!local||paused)return
    clock.elapsed=elapsed()
    gameStorage.setItem(saveKey,encodeTable(local,v.side,clock))
   }
   pause=()=>{
    if(paused)return
    clearTimeout(timer);cancelAnimationFrame(frame);save();paused=true
   }
   restart=()=>{
    if(!paused)return
    started=performance.now()-clock.elapsed;paused=false
    drawShot?.();scheduleBot()
   }
  }
  const mine=!v.result&&v.turn===v.side
  const label=online?'Gracz '+(2-v.side):npc[kind]
  const animate=!!v.shot&&last!==v.version
  last=v.version
  main.replaceChildren()
  text('Ty · '+(v.side+1)+'   /   '+label+'   •   '+(v.result||(mine?'Twój ruch':'Ruch przeciwnika'))).className='turn43'
  const note=text(v.note||rules[kind])
  function move(m:Move){
   if(!mine)return
   if(local){if(local.play(v.side,m))render(local.view(v.side))}
   else link.table({version:v.version,move:m})
  }
  if(kind==='Szachy'){
   const board=new Chess(v.fen),grid=document.createElement('div')
   grid.className='chess43';main.append(grid)
   let from:Square|undefined
   const pieces='kqrbnp'
   function draw(){
    grid.replaceChildren()
    const targets=from?board.moves({square:from,verbose:true}):[]
    for(let i=0;i<64;i++){
     const n=v.side?63-i:i,sq=('abcdefgh'[n%8]+(8-Math.floor(n/8))) as Square
     const p=board.get(sq),choices=targets.filter(t=>t.to===sq)
     const b=btn(grid,p?String.fromCharCode((p.color==='w'?9812:9818)+pieces.indexOf(p.type)):'',()=>{
      if(choices.length>1){
       note.replaceChildren()
       choices.forEach(t=>btn(note,t.promotion!.toUpperCase(),()=>move({uci:t.lan})))
      }else if(choices.length)move({uci:choices[0].lan})
      else{from=p?.color===board.turn()?sq:undefined;draw()}
     },!mine)
     b.dataset.square=sq;b.title=sq
     b.className=(Math.floor(n/8)+n)%2?'dark':'light'
     if(p?.color==='w')b.classList.add('white')
     if(choices.length||sq===from)b.classList.add('legal')
    }
   }
   draw()
  }else if(kind==='Karty'){
   const card=(c:number)=>['2','3','4','5','6','7','8','9','10','W','D','K','A'][c%13]+'♣♦♥♠'[Math.floor(c/13)]
   text('Na stole   '+card(v.top)+'   •   Rywal ma '+v.other).className='pile43'
   const hand=document.createElement('div');hand.className='hand43';main.append(hand)
   for(const c of v.hand){
    const b=btn(hand,card(c),()=>move({card:c}),!mine||!fits(c,v.top))
    if(c>=13&&c<39)b.style.color='#ac1839'
   }
   btn(main,'Dobierz',()=>move({card:-1}),!mine||v.hand.some(c=>fits(c,v.top)))
  }else{
   text('Wynik   '+v.score.join(' : '))
   const c=document.createElement('canvas'),ctx=c.getContext('2d')!
   c.width=800;c.height=400;main.append(c);ctx.scale(2,2)
   let angle=clock.angle
   const cue=v.balls[0]
   function paint(balls:View['balls'],guide=false){
    ctx.fillStyle='#653725';ctx.fillRect(0,0,400,200)
    ctx.fillStyle='#106a50';ctx.fillRect(8,8,384,184)
    function circle(x:number,y:number,r:number,color:string){
     ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
    }
    for(const [x,y] of holes)circle(x,y,10,'#101718')
    if(guide&&mine){
     ctx.strokeStyle='#fffa';ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(cue.x,cue.y)
     ctx.lineTo(cue.x+400*Math.cos(angle),cue.y+400*Math.sin(angle));ctx.stroke()
    }
    for(const b of balls){
     circle(b.x,b.y,7,b.n?'hsl('+b.n*47+' 84% 53%)':'white')
     if(b.n){circle(b.x,b.y,5,'#fff');ctx.fillStyle='#111';ctx.font='bold 8px Arial';ctx.textAlign='center';ctx.fillText(String(b.n),b.x,b.y+3)}
    }
   }
   const power=document.createElement('input')
   power.type='range';power.min='10';power.max='100';power.value=String(clock.power);power.ariaLabel='Siła uderzenia'
   power.onchange=()=>{clock.power=+power.value;save()}
   main.append('Siła ',power)
   const hit=btn(main,'Uderz',()=>move({angle,power:+power.value/100}),!mine||animate)
   c.onpointerdown=e=>{
    const rect=c.getBoundingClientRect()
    if(hit.disabled)return
    angle=Math.atan2((e.clientY-rect.top)*200/rect.height-cue.y,(e.clientX-rect.left)*400/rect.width-cue.x)
    clock.angle=angle;save()
    paint(v.balls,true)
   }
   if(animate&&v.shot){
    if(!clock.elapsed)sound('billiard',true)
    const frames=shoot(v.shot.start,v.shot.angle,v.shot.power).frames
    let nextSave=clock.elapsed+220
    const tick=()=>{
     const i=Math.floor(elapsed()/16)
     if(local&&elapsed()>=nextSave){save();nextSave=elapsed()+220}
     if(i<frames.length){paint(frames[i]);frame=requestAnimationFrame(tick)}
     else{paint(v.balls,true);hit.disabled=!mine}
    }
    drawShot=tick;tick()
   }else paint(v.balls,true)
  }
  function scheduleBot(){
   if(local&&!mine&&!v.result)timer=window.setTimeout(()=>{
   if(local&&local.play(1-v.side,local.bot()))render(local.view(v.side))
   },Math.max(0,(kind==='Bilard'?1900:650)-elapsed()))
  }
  if(local){save();if(document.hidden)pause();else scheduleBot()}
  if(v.result){
   if(local)btn(main,'Rewanż · zamień strony',()=>{last=-1;local=new Match(kind);render(local.view(1-v.side))})
   else{
    const waiting=v.rematch.includes(v.side)
    btn(main,waiting?'Czekasz na zgodę rywala':v.rematch.length?'Przyjmij rewanż':'Zaproponuj rewanż',()=>link.table({rematch:true,version:v.version}),waiting)
   }
   btn(main,'Wybór przeciwnika',menu)
  }else{
   const fold=btn(main,'Poddaj partię',()=>{
    if(fold.textContent==='Poddaj partię'){fold.textContent='Potwierdź poddanie';return}
    if(local){local.result='Partia poddana';render(local.view(v.side))}
    else link.table({resign:true,version:v.version})
   })
   fold.className='fold43'
  }
 }
 const pending=!link.active?decodeTable(gameStorage.getItem(saveKey)):undefined
 d.showModal()
 if(pending&&pending.game.kind===kind){
  local=pending.game
  render(local.view(pending.side),pending.clock)
 }else menu()
}
