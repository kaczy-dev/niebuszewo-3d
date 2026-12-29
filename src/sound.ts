let context:AudioContext, master:GainNode, noise:AudioBuffer
export function unlock(){
 if(!context){
  context=new AudioContext()
  master=context.createGain()
  master.gain.value=.5
  master.connect(context.destination)
  noise=context.createBuffer(1,context.sampleRate,context.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 void context.resume()
}
export function mute(){master.gain.value=master.gain.value?0:.5;return !master.gain.value}
export function sound(kind:'step'|'ball'|'door'|'bird',inside=false,pan=0){
 if(!context)return
 const c=context,t=c.currentTime
 const duration={step:inside?.11:.16,ball:.19,door:.36,bird:.17}[kind]
 function play(delay:number,volume:number){
 const a=c.createGain(),p=c.createStereoPanner(),f=c.createBiquadFilter()
 p.pan.value=pan
 const start=t+delay
 a.gain.setValueAtTime(.0001,start)
 a.gain.exponentialRampToValueAtTime(volume,start+.009)
 a.gain.exponentialRampToValueAtTime(.0001,start+duration)
 a.connect(p).connect(master)
 const src=c.createBufferSource()
 src.buffer=noise
 f.type='lowpass'
 f.frequency.value=kind==='ball'?470:kind==='door'?820:inside?1350:2200
 src.connect(f).connect(a)
 if(kind!=='bird')src.start(start,Math.random()*.4,duration)
 const o=c.createOscillator()
 o.type=kind==='door'?'triangle':'sine'
 const freq=kind==='bird'?2400+Math.random()*700:kind==='door'?325:kind==='step'?92:155
 o.frequency.setValueAtTime(freq,start)
 o.frequency.exponentialRampToValueAtTime(freq*(kind==='bird'?.78:kind==='door'?.91:.36),start+duration)
 o.connect(a);o.start(start);o.stop(start+duration)
 }
 play(0,kind==='bird'?.05:kind==='step'?.14:.43)
 if(inside){play(.076,.056);play(.14,.02)}
 if(kind==='bird')play(.19,.035)
}
