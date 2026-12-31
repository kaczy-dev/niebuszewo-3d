export const HOUR=3600000
// Advance only the ambient clock. Active challenges and accepted jobs keep their own timers.
export function away(saved:number,now:number,period:number,rain:boolean,paused:boolean){
 const ms=Number.isFinite(saved)?Math.max(0,now-saved):0
 const hours=Math.floor(ms/HOUR)
 const start=[12,19,23][period]??12
 const hour=(start+hours)%24
 const weatherBlock=Math.floor(now/(3*HOUR))
 return {
  seconds:ms/1000,
  period:paused||!hours?period:hour<6||hour>=21?2:hour>=18?1:0,
  rain:paused||hours<3?rain:Math.abs(Math.sin(weatherBlock*17.53))<.42
 }
}
export function inCellar(x:number,y:number,z:number){
 return y< -4&&y> -9&&Math.abs(x)<7.2&&z< -15.8&&z> -28.2
}
