// Quaternius Universal Animation Library Standard (CC0), root motion disabled.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,Vector3} from 'three'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const glb=readFileSync(process.argv[2])
if(createHash('sha256').update(glb).digest('hex')!=='69591853d817488edaa8fd9bf8fc1d821eaeaf789f8627b3cd23b41c4ed67997')throw Error('Use original UAL1_Standard.glb')
const {scene,animations}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')
const mixer=new AnimationMixer(scene)
const point=name=>scene.getObjectByName(name).getWorldPosition(new Vector3())
const angle=(a,b)=>Math.atan2(a.z-b.z,a.y-b.y)
const round=x=>Math.round(x*1000)/1000
const result={}
for(const name of ['Idle','Walk','Jog_Fwd','Sprint','Crouch_Idle','Crouch_Fwd','Jump','Dance']){
 const clip=animations.find(a=>a.name===name+'_Loop')
 mixer.stopAllAction();mixer.clipAction(clip).play()
 const frames=[]
 for(let i=0;i<32;i++){
  mixer.setTime(clip.duration*i/32)
  const hips=point('pelvis'),head=point('Head')
  const pitch=angle(head,hips)
  const shoulders=point('upperarm_l').sub(point('upperarm_r'))
  const row=[hips.y,pitch,Math.atan2(-shoulders.z,shoulders.x)]
  for(const s of ['r','l']){
   const [thigh,knee,ankle,arm,elbow,wrist]=['thigh','calf','foot','upperarm','lowerarm','hand'].map(n=>point(n+'_'+s))
   const leg=angle(thigh,knee),upper=angle(arm,elbow)
   row.push(leg,angle(knee,ankle)-leg,upper-pitch,angle(elbow,wrist)-upper,Math.atan2(elbow.x-arm.x,Math.hypot(elbow.y-arm.y,elbow.z-arm.z)))
  }
  frames.push(row.map(round))
 }
 // Align the gait cycles on the right thigh's forward swing.
 const start=frames.reduce((best,row,i)=>row[3]<frames[best][3]?i:best,0)
 result[name]=frames.slice(start).concat(frames.slice(0,start))
}
writeFileSync('src/moves.json',JSON.stringify(result)+'\n')
