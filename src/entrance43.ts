type Location={x:number,y:number,z:number}

// A dead band around the threshold prevents repeated charges from tiny
// corrections by the character controller. Warps start a new observation.
export function entrance43(){
 let outside=false
 return {
  reset(){outside=false},
  enter(from:Location,to:Location,otherHall:boolean){
   if(otherHall||Math.abs(to.x)>1.1||to.y>2.2||to.y<-.3){outside=false;return false}
   if(from.z>=.24||to.z>=.24)outside=true
   if(!outside||to.z>-.18||from.z<=-.18)return false
   outside=false
   return true
  }
 }
}
export function collectFee(wallet:{cash:number},save:()=>void){
 if(wallet.cash<2)return 'Fiszu · Dziś na mój koszt. Jakby co, wszedłeś oknem!'
 wallet.cash-=2
 save()
 return 'Fiszu · −2 zł za wstęp. Schodzenie gratis! Zostało '+wallet.cash+' zł'
}
