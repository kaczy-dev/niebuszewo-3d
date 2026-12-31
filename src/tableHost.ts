import {Match,type Kind,type Move,type View} from './tableRules'
type Request={join?:Kind,leave?:boolean,rematch?:boolean,resign?:boolean,version?:number,move?:Move}
export type Reply=View|string
type Table={seats:number[],game:Match}
export class TableHost{
 tables=new Map<Kind,Table>()
 constructor(private send:(id:number,msg:Reply)=>void){}
 leave(id:number){
  for(const [key,t] of this.tables)if(t.seats.includes(id)){
   this.tables.delete(key)
   for(const p of t.seats)if(p!==id)this.send(p,'Drugi gracz odszedł od stołu.')
  }
 }
 receive(id:number,r:Request){
  if(!r)return
  if(r.leave)return this.leave(id)
  if(r.join){
   if(!['Szachy','Karty','Bilard'].includes(r.join))return
   this.leave(id)
   const table=this.tables.get(r.join)
   if(!table){
    this.tables.set(r.join,{seats:[id],game:new Match(r.join)})
    return this.send(id,'Czekasz na gracza. Niech wybierze ten sam stół i „Graj online”.')
   }
   if(table.seats.length>1)return this.send(id,'Stół zajęty. Spróbuj później.')
   table.seats.push(id)
   table.seats.forEach((p,i)=>this.send(p,table.game.view(i)))
  }else if(r.move||r.rematch||r.resign){
   for(const t of this.tables.values()){
    const side=t.seats.indexOf(id)
    if(side<0||t.seats.length!==2||t.game.version!==r.version)continue
    if(r.rematch){
     if(!t.game.result||t.game.rematch.includes(side))continue
     t.game.rematch.push(side)
     if(t.game.rematch.length===2){
      const version=t.game.version+1
      t.seats.reverse()
      t.game=new Match(t.game.kind)
      t.game.version=version
     }
    }else if(r.resign){
     if(t.game.result)continue
     t.game.result='Gracz '+(side+1)+' poddał partię'
     t.game.version++
    }else if(!r.move||!t.game.play(side,r.move))continue
    t.seats.forEach((p,i)=>this.send(p,t.game.view(i)))
   }
  }
 }
}
export type TableRequest=Request
