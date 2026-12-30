import {CanvasTexture,Sprite,SpriteMaterial,SRGBColorSpace,type Scene,type Vector3} from 'three'

const palette=['#ffd27b','#ff906d','#80cfff','#ffa2da','#7de5b0']
export function peerBadge(slot:number){
 const number=String(slot+1)
 return {color:palette[slot],number,label:slot===0?'Gospodarz · 1':'Gracz '+number}
}

function nameplate(slot:number){
 const badge=peerBadge(slot)
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=64
 const c=canvas.getContext('2d')!
 c.fillStyle='#13292cee';c.beginPath();c.roundRect(2,2,252,60,15);c.fill()
 c.lineWidth=4;c.strokeStyle=badge.color;c.stroke()
 c.textAlign='center';c.font='bold 34px Arial';c.fillStyle=badge.color
 c.fillText(badge.label,128,44,226)
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace
 const sprite=new Sprite(new SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
 sprite.name=badge.label
 return sprite
}

export type PeerDot={id:number,dx:number,dz:number,visible:boolean,dirty?:boolean}
export function peerMarkers(scene:Scene){
 const tags:Sprite[]=[]
 const dots:PeerDot[]=palette.map((_,id)=>({id,dx:0,dz:0,visible:false}))
 function update(id:number,visible:boolean,pos:Vector3,self:Vector3,squat:number){
  const dot=dots[id]
  if(visible!==dot.visible)dot.dirty=true
  dot.visible=visible
  let tag=tags[id]
  if(visible){
   const dx=pos.x-self.x,dz=pos.z-self.z
   if(dot.dirty||Math.abs(dx-dot.dx)+Math.abs(dz-dot.dz)>.22){dot.dx=dx;dot.dz=dz;dot.dirty=true}
   const distance=pos.distanceTo(self)
   if(distance<30){
    if(!tag){tag=tags[id]=nameplate(id);scene.add(tag)}
    tag.position.copy(pos);tag.position.y+=2.09-.4*squat
    const width=Math.min(3.1,Math.max(.92,distance*.25))
    tag.scale.set(width,width*.25,1)
    tag.visible=true
    return
   }
  }
  if(tag)tag.visible=false
 }
 return {dots,update}
}

// A small separation near the player keeps the heading arrow readable.
export function drawPeerDots(c:CanvasRenderingContext2D,dots:PeerDot[],x:number,y:number,scale:number,radius:number,full:boolean){
 c.save()
 c.lineWidth=1.6;c.strokeStyle='#13292c';c.font='bold '+(full?13:10)+'px Arial';c.textAlign='center';c.textBaseline='middle'
 for(const dot of dots){
  dot.dirty=false
  if(!dot.visible)continue
  const badge=peerBadge(dot.id)
  const angle=dot.dx||dot.dz?Math.atan2(dot.dx,-dot.dz):dot.id*1.257
  const d=Math.min(radius,Math.max(full?24:16,scale*Math.hypot(dot.dx,dot.dz)))
  const u=x+d*Math.cos(angle),v=y+d*Math.sin(angle)
  c.beginPath();c.arc(u,v,full?9:6.5,0,Math.PI*2)
  c.fillStyle=badge.color;c.fill();c.stroke()
  c.fillStyle='#13292c';c.fillText(badge.number,u,v+.6)
 }
 c.restore()
}
