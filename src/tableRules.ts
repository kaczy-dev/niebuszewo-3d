import {Chess,type Square} from 'chess.js'
export type Kind='Szachy'|'Karty'|'Bilard'
export type Ball={x:number,y:number,n:number}
export type Move={card?:number,uci?:string,angle?:number,power?:number}
export function fits(a:number,b:number){return a%13===6||a%13===b%13||Math.floor(a/13)===Math.floor(b/13)}
function shuffle(deck:number[]){
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 return deck
}
export const holes=[[10,10],[200,10],[390,10],[10,190],[200,190],[390,190]]
export function shoot(start:Ball[],angle:number,power:number){
 const balls=start.map(b=>({...b,u:b.n?0:power*Math.cos(angle)*2.8,v:b.n?0:power*Math.sin(angle)*2.8}))
 const frames:Ball[][]=[]
 let scratch=false,count=0
 for(let t=0;t<560;t++){
  for(const a of balls){
   if(a.x<0)continue
   a.x+=a.u;a.y+=a.v;a.u*=.989;a.v*=.989
   if(holes.some(([x,y])=>(x-a.x)**2+(y-a.y)**2<12**2)){
    if(a.n)count++;else scratch=true
    a.x=-100;continue
   }
   if(a.x<15||a.x>385){a.u*=-.86;a.x=Math.max(15,Math.min(385,a.x))}
   if(a.y<15||a.y>185){a.v*=-.86;a.y=Math.max(15,Math.min(185,a.y))}
   for(const b of balls){
    if(b.x<0||b.n<=a.n)continue
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
    if(d>=14||!d)continue
    const impulse=((a.u-b.u)*dx+(a.v-b.v)*dy)/(d*d)
    if(impulse<=0)continue
    a.u-=dx*impulse;a.v-=dy*impulse;b.u+=dx*impulse;b.v+=dy*impulse
   }
  }
  if(t%6===0)frames.push(balls.filter(b=>b.x>=0).map(({x,y,n})=>({x,y,n})))
  if(balls.every(b=>b.x<0||Math.abs(b.u)+Math.abs(b.v)<.018))break
 }
 if(scratch){
  const cue=balls[0];cue.x=90;cue.y=100
  while(balls.some(b=>b.n&&Math.hypot(b.x-cue.x,b.y-cue.y)<15))cue.x+=16
 }
 return {frames,count,scratch,end:balls.filter(b=>b.x>=0).map(({x,y,n})=>({x,y,n}))}
}
export class Match{
 chess=new Chess()
 deck=Array.from({length:52},(_,i)=>i)
 hands:number[][]=[]
 pile:number[]=[]
 balls:Ball[]=[{x:86,y:100,n:0}]
 score=[0,0]
 turn=0
 version=0
 rematch:number[]=[]
 result=''
 note=''
 passes=0
 shot?:{angle:number,power:number,start:Ball[]}
 constructor(public kind:Kind){
  if(kind==='Karty')shuffle(this.deck)
  this.hands=[this.deck.splice(0,5),this.deck.splice(0,5)]
  this.pile=[this.deck.pop()!]
  for(let i=0;i<4;i++)for(let j=0;j<=i;j++)this.balls.push({x:262+i*12.6,y:100+(j-i/2)*14.4,n:this.balls.length})
 }
 get top(){return this.pile[this.pile.length-1]}
 view(side:number){
  return {rematch:[...this.rematch],kind:this.kind,side,turn:this.turn,version:this.version,result:this.result,note:this.note,
   hand:this.hands[side],other:this.hands[1-side].length,top:this.top,score:this.score,balls:this.balls,shot:this.shot,fen:this.chess.fen()}
 }
 play(side:number,m:Move){
  if(this.result||this.turn!==side||!m)return false
  let again=false
  if(this.kind==='Szachy'){
   if(typeof m.uci!=='string'||!/^([a-h][1-8]){2}[qrbn]?$/.test(m.uci))return false
   try{
    const move=this.chess.move({from:m.uci.slice(0,2),to:m.uci.slice(2,4),promotion:m.uci[4]})
    this.note=move.san+(this.chess.isCheck()?' · Szach!':'')
   }catch{return false}
   if(this.chess.isCheckmate())this.result='Mat · wygrywają '+(side?'czarne':'białe')
   else if(this.chess.isDraw())this.result='Remis'
  }else if(this.kind==='Karty'){
   const h=this.hands[side],c=m.card
   if(c===-1){
    if(h.some(a=>fits(a,this.top)))return false
    if(!this.deck.length)this.deck=shuffle(this.pile.splice(0,this.pile.length-1))
    if(this.deck.length){h.push(this.deck.pop()!);this.note='Dobrano kartę';this.passes=0}
    else if(++this.passes===2)this.result='Remis'
   }else{
    if(typeof c!=='number'||!h.includes(c)||!fits(c,this.top))return false
    h.splice(h.indexOf(c),1);this.pile.push(c);this.passes=0;this.note='Zagrano kartę'
    if(!h.length)this.result='Wygrywa gracz '+(side+1)
   }
  }else{
   const {angle,power}=m
   if(typeof angle!=='number'||!Number.isFinite(angle)||typeof power!=='number'||!(power>=.1&&power<=1))return false
   const r=shoot(this.balls,angle,power)
   this.shot={angle,power,start:this.balls}
   this.balls=r.end;this.score[side]+=r.count
   again=r.count>0&&!r.scratch
   this.note=r.scratch?'Biała w łuzie · strata kolejki':r.count?'Wbite: '+r.count:'Pudło'
   if(this.balls.length===1||Math.max(...this.score)>=6)this.result='Wygrywa gracz '+(this.score[0]>this.score[1]?1:2)
  }
  if(!again)this.turn=1-side
  this.version++
  return true
 }
 bot():Move{
  if(this.kind==='Karty')return {card:this.hands[this.turn].filter(c=>fits(c,this.top)).sort((a,b)=>Number(a%13===6)-Number(b%13===6))[0]??-1}
  if(this.kind==='Szachy'){
   const value={p:1,b:3,n:3,r:5,q:9,k:100}
   let best=-Infinity,uci=''
   for(const m of this.chess.moves({verbose:true})){
    this.chess.move(m)
    const risk=this.chess.isAttacked(m.to as Square,this.chess.turn())?value[m.piece]:0
    const rank=(m.captured?value[m.captured]:0)+(m.promotion?value[m.promotion]:0)+(m.san.includes('#')?500:m.san.includes('+')?.5:0)-risk+Math.random()*.4
    this.chess.undo()
    if(rank>best){best=rank;uci=m.lan}
   }
   return {uci}
  }
  const cue=this.balls[0]
  let best=-Infinity,angle=0
  for(const b of this.balls.slice(1))for(const [x,y] of holes){
   const dx=x-b.x,dy=y-b.y,d=Math.hypot(dx,dy)
   const ax=b.x-cue.x-14*dx/d,ay=b.y-cue.y-14*dy/d
   const rank=(ax*dx+ay*dy)/(Math.hypot(ax,ay)*d)-d/450
   if(rank>best){best=rank;angle=Math.atan2(ay,ax)}
  }
  return {angle:angle+(Math.random()-.5)*.045,power:.95}
 }
}
export type View=ReturnType<Match['view']>
