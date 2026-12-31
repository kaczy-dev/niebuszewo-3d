export const creditLimit=15
export const products={
 beer:{name:'Piwo',price:3},
 packs:{name:'Papierosy',price:5}
} as const
export type Product=keyof typeof products
function count(value:unknown){
 return typeof value==='number'&&Number.isSafeInteger(value)&&value>=0?value:0
}
export function readAnka(data?:{beer?:unknown,packs?:unknown,balance?:unknown}){
 return {beer:count(data?.beer),packs:count(data?.packs),balance:count(data?.balance)}
}
type Customer={anka:ReturnType<typeof readAnka>,cash:number,debt:boolean}

export function purchase(p:Customer,item:Product,credit:boolean){
 const {price}=products[item]
 if(p.debt||!Number.isSafeInteger(p.anka[item]+1))return false
 if(credit){
  if(p.anka.balance+price>creditLimit)return false
  p.anka.balance+=price
 }else{
  if(p.cash<price)return false
  p.cash-=price
 }
 p.anka[item]++
 return true
}
export function payTab(p:Customer,amount:number){
 if(!Number.isSafeInteger(amount)||amount<=0||amount>p.cash||amount>p.anka.balance)return false
 p.anka.balance-=amount
 p.cash-=amount
 return true
}
