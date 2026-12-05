let audioContext:AudioContext|null=null
let lastPlayed=0

export function playPaperRustle(intensity=1){
  if(localStorage.getItem('sv-sound-enabled')==='false')return
  const now=performance.now()
  if(now-lastPlayed<90)return
  lastPlayed=now
  try{
    audioContext??=new AudioContext()
    if(audioContext.state==='suspended')void audioContext.resume()
    const context=audioContext,duration=.22
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate)
    const channel=buffer.getChannelData(0)
    for(let i=0;i<channel.length;i++)channel[i]=(Math.random()*2-1)*(1-i/channel.length)
    const source=context.createBufferSource();source.buffer=buffer
    const filter=context.createBiquadFilter();filter.type='bandpass';filter.frequency.value=1550;filter.Q.value=.65
    const gain=context.createGain();gain.gain.setValueAtTime(.0001,context.currentTime);gain.gain.exponentialRampToValueAtTime(.045*Math.min(1,intensity),context.currentTime+.018);gain.gain.exponentialRampToValueAtTime(.0001,context.currentTime+duration)
    source.connect(filter);filter.connect(gain);gain.connect(context.destination);source.start();source.stop(context.currentTime+duration)
  }catch{/* Audio is optional and can be unavailable in restricted browser contexts. */}
}
