import * as T from 'three'

// One linear detail map shared by all heads. The centre band stays white
// for eyes, lips and accessories. Mipmaps filter fine strands at a distance.
export function faceDetail(){
 const w=512,h=128,data=new Uint8Array(w*h*4).fill(255)
 let seed=923
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const strands=Float32Array.from({length:w},()=>noise())
 for(let y=0;y<h;y++){
  if(y>=56&&y<72)continue
  for(let x=0;x<w;x++){
   const i=(y*w+x)*4
   if(y<56){
    const pore=noise(),tone=247+Math.round(8*noise()-(pore<.06?17:5)*pore)
    data[i]=tone;data[i+1]=data[i+2]=tone-2
   }else{
    const t=(y-72)/55,a=x*2*Math.PI/w
    const u=x+18*t+5*Math.sin(6*a+3*t)+1.2*Math.sin(11*a-5*t)
    const j=Math.floor(u),f=u-j
    const strand=strands[j&511]*(1-f)+strands[(j+1)&511]*f
    const tone=194+48*strand+10*Math.sin(37*a+t*7)+3*noise()
    data[i]=data[i+1]=data[i+2]=tone
   }
  }
 }
 const map=new T.DataTexture(data,w,h)
 map.wrapS=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.86})
}
