export const routines=[
 [
  [2,10,9,'Wytrzepuję dywan. Kto zgubił pięć groszy i pół herbatnika?'],
  [1,8,2,'Czekam na listonosza. Pocztówki chyba idą piechotą.'],
  [1,18,0,'Pilnuję okien. Na czwartym znowu ktoś zostawił światło.']
 ],
 [
  [1,7,0,'Liczę gole. Jak na razie prowadzi słupek.'],
  [0,11,1,'Wołam dzieci na kolację. Za chwilę zacznę używać nazwisk.'],
  [0,16,0,'Patrzę, czy ktoś nie zostawił roweru na noc.']
 ],
 [
  [2,8,1,'Wypatruję dostawy. Dzisiaj podobno rzucili kawę.'],
  [0,12,2,'Przed pubem słychać lepiej niż przy głośniku!'],
  [2,15,0,'Sprawdzam, czy ostatni autobus jeszcze jeździ.']
 ],
 [
  [1,12,3,'Naprawiam dzwonek rowerowy. Dzwoni tylko na wybojach.'],
  [0,9,0,'Sprawdzam, czy siatka wytrzyma jutrzejszy mecz.'],
  [1,14,0,'Obchodzę osiedle. Ktoś musi zgasić te wszystkie latarnie.']
 ]
] as const
export function routine(id:number,period:number){
 const rows=routines[id]!
 return rows[period]??rows[0]
}
export function localWalk(points:number[][],pace:number){
 let next=1,rest=0
 function step(p:{x:number,z:number},dt:number,period:number,id:number,paused:boolean){
  if(paused)return 0
  if(rest>0){rest=Math.max(0,rest-dt);return 0}
  const target=points[next]!,dx=target[0]!-p.x,dz=target[1]!-p.z,d=Math.hypot(dx,dz)
  const speed=pace*(period===2?.73:1)
  if(d<=dt*speed){
   p.x=target[0]!;p.z=target[1]!
   const task=routine(id,period)
   if(next===task[0])rest=task[1]
   next=(next+1)%points.length
  }else if(d>0){
   p.x+=dt*speed*dx/d;p.z+=dt*speed*dz/d
  }
  return speed
 }
 return {step,get busy(){return rest>0},capture:()=>({next,rest}),restore(v?:{next:number,rest:number}){
  if(v&&Number.isInteger(v.next)&&points[v.next]&&Number.isFinite(v.rest)){
   next=v.next;rest=Math.max(0,Math.min(18,v.rest))
  }
 }}
}
