import {BoxGeometry,Color,InstancedMesh,Matrix4,MeshStandardMaterial,Object3D,Sphere} from 'three'

// Group static fixtures by location instead of paint colour. Keep a separate
// transform per part so doorways, shelves and their colliders stay aligned.
export function fixtureBatches(){
 const cells=new Map<string,{matrix:Matrix4,tint:number}[]>()
 function add(x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
  const key=Math.floor(x/40)+','+Math.floor(z/40)
  let cell=cells.get(key)
  if(!cell)cells.set(key,cell=[])
  cell.push({matrix:new Matrix4().makeScale(w,h,d).setPosition(x,y,z),tint})
 }
 function finish(parent:Object3D,cube=new BoxGeometry()){
  const paint=new MeshStandardMaterial(),color=new Color()
  for(const parts of cells.values()){
   const mesh=new InstancedMesh(cube,paint,parts.length)
   parts.forEach(({matrix,tint},i)=>{
    mesh.setMatrixAt(i,matrix)
    mesh.setColorAt(i,color.setHex(tint))
   })
   mesh.castShadow=mesh.receiveShadow=true
   mesh.matrixAutoUpdate=false
   mesh.computeBoundingBox()
   mesh.boundingSphere=mesh.boundingBox!.getBoundingSphere(new Sphere())
   parent.add(mesh)
  }
  cells.clear()
 }
 return {add,finish}
}
