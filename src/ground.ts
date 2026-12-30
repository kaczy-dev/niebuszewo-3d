import {AlwaysDepth,BufferGeometry,CanvasTexture,Float32BufferAttribute,Scene,Mesh,Material,Vector3} from 'three'

// Flat ground is painted from bottom to top before
// any solids (0). Keep depth writes for subsequent objects and decals.
// Only use this for horizontal outdoor layers, never hills or raised floors.
export function groundLayer(mesh:Mesh<BufferGeometry,Material>,height:number){
 mesh.renderOrder=-4+height*100
 mesh.material.depthFunc=AlwaysDepth
 mesh.receiveShadow=true
 mesh.userData.outdoorLayer=true
}

// Snap in the light's own image plane, not world axes. The shadow map can
// then follow the camera without crawling across stationary paving stones.
export function shadowAnchor(){
 const vertical=new Vector3(0,1,0),right=new Vector3(),up=new Vector3(),axis=new Vector3()
 return (target:Vector3,center:Vector3,offset:Vector3,texel:number)=>{
  axis.copy(offset).normalize()
  right.crossVectors(vertical,axis).normalize()
  up.crossVectors(axis,right)
  target.copy(center)
  for(const v of [right,up,axis]){
   const value=center.dot(v)
   target.addScaledVector(v,Math.round(value/texel)*texel-value)
  }
 }
}

// Shared world-space UVs keep the ambient shade continuous across separate
// pavement, snow, grass, pitch and road meshes, even at rotated junctions.
export function shadeUV(mesh:Mesh){
 mesh.updateWorldMatrix(true,false)
 const p=mesh.geometry.attributes.position,world=new Vector3()
 const result=new Float32BufferAttribute(new Float32Array(p.count*2),2)
 for(let i=0;i<p.count;i++){
  world.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
  result.setXY(i,.5+world.x/360,.5-world.z/360)
 }
 mesh.geometry.setAttribute('uv1',result)
}

export function groundShade(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const ctx=sheet.getContext('2d')!
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,1024)
 ctx.translate(512,512);ctx.scale(1024/360,1024/360)
 return {
  canopy(x:number,z:number,width:number,angle:number){
   // Static ambient occlusion under the crown. The directional shadow
   // remains independent so it can move with the sun.
   ctx.save()
   ctx.translate(x,z);ctx.rotate(angle)
   const blot=(u:number,v:number,r:number,strength:number)=>{
    const g=ctx.createRadialGradient(u,v,0,u,v,r)
    g.addColorStop(0,'rgba(0,0,0,'+strength+')')
    g.addColorStop(1,'rgba(0,0,0,0)')
    ctx.fillStyle=g;ctx.fillRect(u-r,v-r,r*2,r*2)
   }
   blot(0,0,width*.82,.42)
   for(let i=0;i<6;i++){
    const a=2.4*i,r=width*(.23+.085*Math.cos(a*3+angle))
    blot(Math.cos(a)*r,Math.sin(a)*r,width*(.29+.08*Math.sin(a)),.21)
   }
   ctx.restore()
  },
  footprint(x:number,y:number,z:number,w:number,h:number,d:number){
   // Ignore roads, fences, upper storeys and movable props.
   if(h<2.1||y-h/2>.12||Math.max(w,d)<3||Math.min(w,d)<.1)return
   const extent=Math.min(8,h*.32)
   ctx.fillStyle='rgba(0,0,0,.063)'
   for(let i=1;i<=12;i++){
    const r=extent*(i/12)**2
    ctx.beginPath();ctx.roundRect(x-w/2-r,z-d/2-r,w+2*r,d+2*r,r);ctx.fill()
   }
  },
  apply(scene:Scene){
   const map=new CanvasTexture(sheet)
   map.channel=1
   scene.traverse(m=>{
    if(!(m instanceof Mesh)||!m.userData.outdoorLayer)return
    shadeUV(m);m.material.aoMap=map;m.material.aoMapIntensity=.92
   })
  }
 }
}
