import {toWorld} from './pitchFrame'

// One metre pedestrian grid. Reuse the distance field until the chosen goal changes.
const width=303, count=width*width
// Validate axes separately before flattening. The outer ring is a sentinel wall.
function cell(x:number,z:number){
 const col=Math.round(x+151),row=Math.round(z+151)
 return col>0&&col<width-1&&row>0&&row<width-1?row*width+col:-1
}
export class Routes{
 private walls=new Uint8Array(count)
 private next=new Int32Array(count)
 private queue=new Int32Array(count)
 private target=-1
 constructor(){
  for(let i=0;i<width;i++){
   this.walls[i]=this.walls[count-i-1]=1
   this.walls[i*width]=this.walls[i*width+width-1]=1
  }
 }
 obstacle(x:number,y:number,z:number,w:number,h:number,d:number){
  if(y+h/2<.24||y-h/2>1.65)return
  this.target=-1
  for(let i=Math.max(-150,Math.ceil(x-w/2-.35));i<=Math.min(150,x+w/2+.35);i++)
   for(let j=Math.max(-150,Math.ceil(z-d/2-.35));j<=Math.min(150,z+d/2+.35);j++)this.walls[cell(i,j)]=1
 }
 pitch(){
  // The goal nets use their own physics colliders. Cover the half-cell posts too.
  for(const side of [-1,1]){
   const net=toWorld({x:0,y:1.1,z:30+side*18})
   this.obstacle(net.x,net.y,net.z,5.4,2.2,.05)
   for(const x of [-2.5,2.5]){
    const post=toWorld({x,y:1.1,z:30+side*17})
    this.obstacle(post.x,post.y,post.z,.4,2.2,.134)
   }
  }
 }
 // Share obstacles, never invalidate the player's navigation field.
 pedestrian(){
  const worker=new Routes()
  worker.walls=this.walls
  return worker
 }
 path(x:number,z:number,gx:number,gz:number,oneTrip=false){
  const goal=cell(gx,gz)
  let at=cell(x,z)
  if(at<0||goal<0)return []
  if(oneTrip||this.target!==goal){
   this.target=oneTrip?-1:goal;this.next.fill(-1);this.next[goal]=goal
   this.queue[0]=goal
   let end=1
   const offsets=[1,-1,width,-width,width+1,width-1,-width+1,-width-1]
   for(let i=0;i<end;i++){
    const c=this.queue[i]!
    if(oneTrip&&c===at)break
    for(const delta of offsets){
     const n=c+delta
     if(this.walls[n]||this.next[n]!==-1)continue
     if(Math.abs(delta)>1&&Math.abs(delta)!==width){
      const step=Math.sign(delta)*width
      if(this.walls[c+step]||this.walls[n-step])continue
     }
     this.next[n]=c;this.queue[end++]=n
    }
   }
  }
  if(this.next[at]===-1){
   for(const k of [1,-1,width,-width,width+1,width-1,-width+1,-width-1])if(this.next[at+k]!>=0){at+=k;break}
  }
  const points:number[][]=[]
  while(at!==goal&&this.next[at]!>=0&&points.length<600){
   at=this.next[at]!
   points.push([at%width-151,Math.floor(at/width)-151])
  }
  return points
 }
}
