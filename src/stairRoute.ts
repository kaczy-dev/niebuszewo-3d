import type {Point} from './detour'
type Foot=Point&{y:number}

// One unit of progress per flight. Even landings face the entrance.
function progress({x,y,z}:Foot){
 if(Math.abs(x)>2.98||z>-.5||z< -8.35||y<-.1||y>31.99)return
 if(z>=-3.4||z<=-6.28){
  const n=Math.round(y/1.44)
  if(n%2===Number(z<=-6.28)&&Math.abs(y-n*1.44)<.29)return n
  return
 }
 if(Math.abs(x)<.14||Math.abs(x)>1.78)return
 const fraction=x<0?(-3.4-z)/2.88:1+(z+6.28)/2.88
 const n=2*Math.round((y/1.44-fraction)/2)+fraction
 if(n>=0&&n<=22&&Math.abs(n*1.44-y)<.29)return n
}

export function stairRoute(start:Foot,end:Foot):Point[]|undefined{
 const a=progress(start),b=progress(end)
 if(a===undefined||b===undefined||a===b||Math.abs(a-b)>2.01)return
 const route:Point[]=[]
 const sign=b>a?1:-1
 for(let i=sign>0?Math.floor(a):Math.ceil(a)-1;i>=0&&i<22&&(sign>0?i<b:i+1>b);i+=sign){
  const x=i%2?.92:-.92
  for(const n of sign>0?[i,i+1]:[i+1,i]){
   if((n-a)*sign<0||(b-n)*sign<0)continue
   // An aligned player can enter or leave directly without doubling back.
   if(n===a&&Math.abs(start.x-x)<.4||n===b&&Math.abs(end.x-x)<.4)continue
   route.push({x,z:n%2?-7.02:-2.66})
  }
 }
 route.push({x:end.x,z:end.z})
 return route
}
