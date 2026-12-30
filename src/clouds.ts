import {DataTexture,RedFormat,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'

// A periodic noise field baked once. Bilinear filtering crosses each tile
// boundary and mipmaps filter fine wisps close to the horizon.
export function cloudMap(){
 const size=256
 const field=new Float32Array(size*size)
 let seed=4335
 for(let layer=0;layer<5;layer++){
  const n=8<<layer,mask=n-1,weight=.29*.54**layer
  const lattice=new Float32Array(n*n)
  for(let i=0;i<lattice.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   lattice[i]=seed/2147483648-1
  }
  for(let y=0;y<size;y++){
   const v=y*n/size,j=Math.floor(v),t=v-j,fy=t*t*(3-2*t)
   const top=j*n,bottom=((j+1)&mask)*n
   for(let x=0;x<size;x++){
    const u=x*n/size,i=Math.floor(u),next=(i+1)&mask,s=u-i,fx=s*s*(3-2*s)
    const a=lattice[top+i]*(1-fx)+lattice[top+next]*fx
    const b=lattice[bottom+i]*(1-fx)+lattice[bottom+next]*fx
    field[y*size+x]+=weight*(a*(1-fy)+b*fy)
   }
  }
 }
 const pixels=Uint8Array.from(field,v=>Math.min(255,Math.max(0,Math.round((v+.5)*255))))
 const map=new DataTexture(pixels,size,size,RedFormat)
 map.wrapS=map.wrapT=RepeatWrapping
 map.generateMipmaps=true
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter
 map.needsUpdate=true
 return map
}
