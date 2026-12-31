import {favours} from './favours'
import type {Stories} from './stories'

type Parcel={from:number,done:number[]}
type Player={parcel:Parcel,stories:Stories,cash:number,rep:number}
function trusted(stories:Stories,id:number){
 const result=stories.results[id]
 return !!favours[id]&&(result==='help'||result==='repair')
}
export function readParcel(stories:Stories,raw?:Partial<Parcel>):Parcel{
 const done=Array.isArray(raw?.done)?[...new Set(raw.done.filter(id=>Number.isInteger(id)&&trusted(stories,id)))]:[]
 const from=raw?.from??0
 return {from:Number.isInteger(from)&&trusted(stories,from)&&!done.includes(from)?from:0,done}
}
export function available(p:Player,id:number){
 return !p.parcel.from&&trusted(p.stories,id)&&!p.parcel.done.includes(id)
}
export function accept(p:Player,id:number){
 if(!available(p,id))return false
 p.parcel.from=id
 return true
}
export function deliver(p:Player,id:number){
 const from=p.parcel.from
 if(!from||favours[from]?.to!==id||p.parcel.done.includes(from))return false
 p.parcel.done.push(from)
 p.parcel.from=0
 p.rep++
 p.cash+=4
 return true
}
