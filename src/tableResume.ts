import {Match,shoot,type Ball} from './tableRules'

export type TableClock={elapsed:number,angle:number,power:number}
export function encodeTable(game:Match,side:number,clock:TableClock){
 const {kind,version,turn,result,note}=game
 const state=kind==='Szachy'?{history:game.chess.history()}:
  kind==='Karty'?{deck:game.deck,hands:game.hands,pile:game.pile,passes:game.passes}:
  {balls:game.balls,score:game.score,shot:game.shot}
 return JSON.stringify({format:1,kind,side,version,turn,result,note,clock,...state})
}

function validBalls(b:Ball[]){
 return Array.isArray(b)&&b.length>=1&&b.length<=11&&b[0].n===0&&
  b.every((p,i)=>Number.isInteger(p.n)&&p.n<=10&&(i===0||p.n>b[i-1].n)&&
   Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=400&&p.y>=0&&p.y<=200)
}
const seat=(v:number)=>v===0||v===1
export function decodeTable(raw:string|null){
 if(!raw||raw.length>131072)return
 try{
  const s=JSON.parse(raw)
  if(s.format!==1||!seat(s.side)||!seat(s.turn)||!Number.isSafeInteger(s.version)||s.version<0||
   !['Szachy','Karty','Bilard'].includes(s.kind)||typeof s.note!=='string'||typeof s.result!=='string')return
  const {elapsed,angle,power}=s.clock
  if(!Number.isFinite(elapsed)||elapsed<0||elapsed>1900||!Number.isFinite(angle)||!Number.isFinite(power)||power<10||power>100)return
  const game=new Match(s.kind)
  if(game.kind==='Szachy'){
   // FEN alone loses the repetition history.
   if(!Array.isArray(s.history)||s.history.length!==s.version||s.history.length>4096)return
   for(const san of s.history){
    if(typeof san!=='string'||san.length>10)return
    game.chess.move(san,{strict:true})
   }
   if((game.chess.turn()==='w'?0:1)!==s.turn)return
  }else if(game.kind==='Karty'){
   if(!Array.isArray(s.hands)||s.hands.length!==2||!s.hands.every(Array.isArray)||
      !Array.isArray(s.deck)||!Array.isArray(s.pile)||!s.pile.length||!Number.isInteger(s.passes)||s.passes<0||s.passes>2)return
   const cards=[...s.deck,...s.hands[0],...s.hands[1],...s.pile]
   if(cards.length!==52||new Set(cards).size!==52||cards.some(c=>!Number.isInteger(c)||c<0||c>51))return
   game.deck=s.deck;game.hands=s.hands;game.pile=s.pile;game.passes=s.passes
  }else{
   if(!validBalls(s.balls)||!Array.isArray(s.score)||s.score.length!==2||
      !s.score.every((n:number)=>Number.isInteger(n)&&n>=0)||s.score[0]+s.score[1]+s.balls.length!==11)return
   if(s.shot){
    const {start,angle,power}=s.shot
    if(!validBalls(start)||!Number.isFinite(angle)||!Number.isFinite(power)||power<.1||power>1)return
    const end=shoot(start,angle,power).end
    if(end.length!==s.balls.length||end.some((b,i)=>b.n!==s.balls[i].n||Math.hypot(b.x-s.balls[i].x,b.y-s.balls[i].y)>.001))return
    game.shot={start,angle,power}
   }
   game.score=s.score;game.balls=s.balls
  }
  game.version=s.version;game.turn=s.turn;game.result=s.result;game.note=s.note
  return {game,side:s.side as number,clock:{elapsed,angle,power} as TableClock}
 }catch{return}
}
