// All sounds are generated locally. Persistent ambience uses one shared noise
// buffer at different rates, offsets and filter settings on the two sides.
let context:AudioContext, master:GainNode, noise:AudioBuffer, room:ConvolverNode
let muted=false, paused=false, indoors=false, paved=false, foot=1
let ballPan=0, ballGain=1, elapsed=0, nextUpdate=0
export let backgroundAudio=true
export let voiceAudio=false
export function setVoiceAudio(value:boolean){
  voiceAudio=value
  if(!value)window.dispatchEvent(new Event('voices-off'))
}
const beds:GainNode[]=[]
export function setBackgroundAudio(value:boolean){
  backgroundAudio=value
  if(!value)for(const gain of beds)gain.gain.setTargetAtTime(0,context.currentTime,.025)
  if(value&&context&&!beds.length)startBeds(context)
}
const random=(a:number,b:number)=>a+(b-a)*Math.random()
const clamp=(p:number)=>Math.max(-1,Math.min(1,p))

function updateVolume(){
  if(context)master.gain.setTargetAtTime(muted||paused?0:.5,context.currentTime,.018)
}
export function pauseAudio(value:boolean){
  if(paused===value)return
  paused=value
  updateVolume()
}
export function mute(){muted=!muted;updateVolume();return muted}

// One decoder for both locations. The window has its own directional,
// low-pass filtered signal, while the club keeps the original stereo mix.
export function connectMusic(song:HTMLAudioElement){
  if(!context)return
  const c=context,source=c.createMediaElementSource(song)
  const pub=c.createGain(),windowGain=c.createGain(),pan=c.createStereoPanner()
  const filter=c.createBiquadFilter()
  pub.gain.value=windowGain.gain.value=0
  filter.type='lowpass';filter.Q.value=-3
  source.connect(pub).connect(c.destination)
  source.connect(filter).connect(pan).connect(windowGain).connect(master)
  song.volume=1
  return (club:number,level:number,side:number,cutoff:number)=>{
    pub.gain.setTargetAtTime(club,c.currentTime,.045)
    windowGain.gain.setTargetAtTime(level,c.currentTime,.055)
    pan.pan.setTargetAtTime(clamp(side),c.currentTime,.04)
    filter.frequency.setTargetAtTime(cutoff,c.currentTime,.08)
  }
}

function stairReverb(c:AudioContext){
  if(room)return room
  // Short, asymmetric early reflections followed by a diffuse stairwell tail.
  const impulse=c.createBuffer(2,Math.floor(c.sampleRate*.61),c.sampleRate)
  for(let ear=0;ear<2;ear++){
    const channel=impulse.getChannelData(ear)
    for(let i=Math.floor(c.sampleRate*.023);i<channel.length;i++)
      channel[i]=random(-.026,.026)*Math.exp(-11*i/c.sampleRate)
    for(const [delay,gain] of [[.011,.36],[.024,.23],[.041,.19],[.068,.15],[.107,.11]])
      channel[Math.round(c.sampleRate*(delay+ear*.003*random(-1,1)))]=gain
  }
  room=c.createConvolver()
  room.normalize=false
  room.buffer=impulse
  const damp=c.createBiquadFilter()
  damp.frequency.value=3100
  damp.Q.value=-3
  room.connect(damp).connect(master)
  return room
}

export function unlock(){
  if(!context){
    const c=context=new AudioContext()
    master=c.createGain()
    master.gain.value=muted||paused?0:.5
    master.connect(c.destination)
    noise=c.createBuffer(1,c.sampleRate*5,c.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=random(-1,1)

    if(backgroundAudio)startBeds(c)
  }
  if(context.state!=='running')void context.resume().catch(()=>{})
}

function startBeds(c:AudioContext){
    for(const [pan,frequency,rate] of [[-.36,220,.71],[.38,310,.82],[-.83,2900,1.03],[.84,3650,.91]]){
      const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),p=c.createStereoPanner()
      src.buffer=noise;src.loop=true;src.playbackRate.value=rate
      filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=frequency<500?.72:1.6
      gain.gain.value=0;p.pan.value=pan
      src.connect(filter).connect(gain).connect(p).connect(master)
      src.start(0,random(0,4))
      beds.push(gain)
    }
}

// Pavement and tarmac footprints in estate.ts, with grass and pitch dirt elsewhere.
function hardGround(x:number,z:number){
  const a=Math.abs(x)
  return (a<1.3&&z>=0&&z<13.2)||
    (a<109&&[3,56,-17,71,-107].some(v=>Math.abs(z-v)<1.2))||
    (z>=-17&&z<=71&&[18,67,108].some(v=>Math.abs(a-v)<1.15))||
    (a<155&&[-115,-23,64,132].some(v=>Math.abs(z-v)<3.5))||
    Math.abs(a-42)<3.5||Math.abs(a-119)<3.5||
    (Math.abs(a-36.5)<2&&z>=7.5&&z<=50.5)
}
export function ambience(dt:number,x:number,y:number,z:number,yaw:number,inside:boolean,ballX:number,ballZ:number):void{
  if(!context||paused)return
  indoors=inside
  const dx=ballX-x,dz=ballZ-z,dist=Math.hypot(dx,dz,y)
  ballPan=clamp((dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,dist))
  ballGain=(inside?.19:1)/(1+.16*Math.max(0,dist-1.6))
  elapsed+=Math.min(.2,Math.max(0,dt))
  if(elapsed<nextUpdate)return
  nextUpdate=elapsed+.095
  paved=hardGround(x,z)
  if(!backgroundAudio)return
  const gust=.72+.19*Math.sin(.63*elapsed)+.09*Math.sin(1.7*elapsed)
  const shelter=inside?.046+.13*Math.exp(-y*.16):1
  const treeSide=Math.cos(yaw)*(x<0?-1:1)
  for(let i=0;i<beds.length;i++){
    const side=i%2?1:-1
    const volume=i<2?.089*gust:.032*gust**2*(1+.34*treeSide*side)
    beds[i].gain.setTargetAtTime(volume*shelter*random(.75,1.25),context.currentTime,.24)
  }
}

export function sound(kind:'hammer'|'billiard'|'clap'|'step'|'ball'|'door'|'bird'|'lift'|'arrival'|'rocket'|'burst',inside=false,pan=0){
  if(!context||muted||paused)return
  const c=context,t=c.currentTime
  const p=c.createStereoPanner()
  if(kind==='step'){foot=-foot;pan+=foot*.12}
  p.pan.value=clamp(kind==='ball'?ballPan:pan)
  p.connect(master)
  if(inside||indoors)p.connect(stairReverb(c))
  const variation=random(.88,1.1)
  function layer(delay:number,duration:number,volume:number,hz:number,end?:number,q=.8){
    const start=t+delay,attack=Math.min(.008,duration*.08)
    const gain=c.createGain()
    gain.gain.setValueAtTime(.00001,start)
    gain.gain.exponentialRampToValueAtTime(volume*variation,start+attack)
    gain.gain.exponentialRampToValueAtTime(.00001,start+duration)
    gain.connect(p)
    if(end!==undefined){
      const tone=c.createOscillator()
      tone.frequency.setValueAtTime(hz,start)
      tone.frequency.exponentialRampToValueAtTime(end,start+duration*.74)
      tone.connect(gain);tone.start(start);tone.stop(start+duration)
    }else{
      const src=c.createBufferSource(),filter=c.createBiquadFilter()
      src.buffer=noise
      filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
      src.connect(filter).connect(gain);src.start(start,random(0,4),duration)
    }
  }
  switch(kind){
    case 'step':{
      const hard=inside||paved
      const pitch=random(.92,1.09)
      layer(0,.14,hard?.115:.078,119*pitch,49*pitch)
      layer(.002,.126,hard?.64:.42,hard?730:390)
      layer(.041,.15,hard?.23:.34,hard?1430:2160)
      if(!hard)for(let i=0;i<5;i++)layer(random(.02,.124),random(.04,.1),.093,random(2100,5800),undefined,1.3)
      else layer(.004,.064,.21,3180)
      break
    }
    case 'hammer':
      layer(0,.09,.24,380,112)
      layer(.006,.17,.13,2630,910)
      layer(.112,.09,.06,3100)
      break
    case 'billiard':
      for(const d of [0,.12,.15,.23,.39])layer(d,.055,.31,random(1100,2200),770)
      break
    case 'clap':
      for(const d of [0,.025,.27,.31])layer(d,.095,.15,random(950,2300))
      break
    case 'ball':
      layer(0,.193,.36*ballGain,random(168,195),62)
      layer(.003,.101,.83*ballGain,650)
      layer(0,.062,.36*ballGain,inside||indoors?760:2580)
      layer(.023,.16,.069*ballGain,328,206)
      break
    case 'door':
      layer(0,.096,.44,2150)
      layer(.014,.15,.085,1140,850)
      layer(.037,.47,.073,427,252)
      layer(.07,.38,.42,465)
      layer(.298,.12,.32,1060)
      layer(.304,.21,.17,154,69)
      break
    case 'rocket':
      layer(0,.57,.046,620,1650)
      layer(0,.49,.23,2800)
      break
    case 'burst':
      layer(.04,.72,.35,102,36)
      layer(.04,.82,.59,270)
      layer(.09,.46,.21,1800)
      for(let i=0;i<6;i++)layer(.23+Math.random()*.54,.12,.08,3200)
      break
    case 'lift':
      layer(0,.32,.24,380)
      layer(.13,.16,.17,174,94)
      layer(.18,.85,.042,75,97)
      break
    case 'arrival':
      layer(0,.72,.07,912,910)
      layer(0,.31,.034,1827,1821)
      layer(.26,.26,.24,271)
      break
    case 'bird':{
      const f=random(2120,3250)
      layer(0,.116,.034,f,f*1.36)
      layer(.113,.17,.029,f*1.28,f*.87)
      if(Math.random()<.54)layer(.335,.11,.022,f*.93,f*1.19)
    }
  }
}
