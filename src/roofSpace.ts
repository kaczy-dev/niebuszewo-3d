export const roofHeight=12*2.88+.295
export function onRoof({x,y,z}:{x:number,y:number,z:number}){
 return y>=roofHeight-.12&&Math.abs(x)<32.4&&z<2.8&&z> -13.4
}
export function deckHeight(x:number,z:number){
 return roofHeight+(Math.abs(x-8.5)<3.54&&Math.abs(z+3.8)<2.24?.029:0)
}
