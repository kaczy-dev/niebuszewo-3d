import {RepeatWrapping,SRGBColorSpace,TextureLoader,type Texture} from 'three'

// Estate and OSM meshes tile with geometry UVs. Keep transforms on this
// shared texture unchanged so both materials reuse the same GPU upload.
const loader=new TextureLoader()
const maps=new Map<string,Texture>()
export function groundTexture(id:string,kind:'Diffuse'|'nor_gl'='Diffuse'){
 const key=id+'-'+kind
 const cached=maps.get(key)
 if(cached)return cached
 const map=loader.load('/materials/'+key+'.webp')
 map.wrapS=map.wrapT=RepeatWrapping
 map.anisotropy=4
 if(kind==='Diffuse')map.colorSpace=SRGBColorSpace
 maps.set(key,map)
 return map
}
