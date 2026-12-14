import {actorName,lineId} from './voicebook.ts'
import {durations} from './durations.ts'

export const voiceDuration=(who:string,line:string)=>(durations[lineId(who,line)]??0)/1000
type Clip={buffer:AudioBuffer,energy:Float32Array}
type Take={actor:string,id:string,position:number,started:number,pan:number,src?:AudioBufferSourceNode,clip?:Clip}
const hz=50

// One dialogue channel. Pause keeps the sample offset, even if the clip is
// still decoding. Late responses from a previous scene can never start it.
export class Dubbing{
  private ctx?:AudioContext
  private cache=new Map<string,Promise<Clip|undefined>>()
  private track?:Take
  private preview?:AudioBufferSourceNode
  private paused=false
  private output!:GainNode
  private attenuate=(amount:number)=>{}
  private depth=0
  private want=1
  private trim=1
  get actor(){return this.track?.actor??''}
  get active(){return !!this.track}
  get pending(){return this.track&&!this.track.clip}
  connect(ctx:AudioContext,master:GainNode,duck:(amount:number)=>void){
    this.ctx=ctx
    this.output=ctx.createGain()
    this.output.connect(master)
    this.attenuate=duck
    this.volume(this.trim)
  }
  volume(v:number){
    this.trim=v
    if(this.ctx)this.output.gain.setTargetAtTime(1.77*v,this.ctx.currentTime,.023)
    this.duck()
  }
  private duck(){
    const next=this.track&&!this.paused&&this.trim>.005?.34:1
    if(this.want!==next){this.want=next;this.attenuate(next)}
  }
  private get(id:string){
    const ctx=this.ctx
    if(!ctx||!durations[id])return Promise.resolve(undefined)
    const cached=this.cache.get(id)
    if(cached)return cached
    const job=fetch('./es/'+id+'.ogg',{signal:AbortSignal.timeout(12000)}).then(async r=>{
      if(!r.ok)throw Error('Audio '+r.status)
      const buffer=await ctx.decodeAudioData(await r.arrayBuffer())
      const pcm=buffer.getChannelData(0),n=Math.round(buffer.sampleRate/hz)
      const energy=new Float32Array(Math.ceil(pcm.length/n))
      for(let j=0;j<energy.length;j++){
        let sum=0
        for(let k=j*n;k<Math.min((j+1)*n,pcm.length);k++)sum+=pcm[k]*pcm[k]
        energy[j]=Math.min(1,Math.sqrt(sum/n)*6.2)
      }
      return {buffer,energy}
    }).catch(e=>{this.cache.delete(id);console.warn('Voz no disponible',id,e);return undefined})
    this.cache.set(id,job)
    if(this.cache.size>14)this.cache.delete(this.cache.keys().next().value!)
    return job
  }
  warm(who:string,line:string){void this.get(lineId(who,line))}
  say(who:string,line:string,delay=.09,pan=0){
    this.stop()
    const id=lineId(who,line)
    if(!this.ctx||!durations[id])return
    const take:Take={actor:actorName(who),id,position:-delay,started:0,pan}
    this.track=take
    void this.get(id).then(clip=>{
      if(this.track!==take)return
      if(!clip){this.stop();return}
      take.clip=clip
      if(!this.paused)this.play(take)
    })
  }
  private play(t:Take){
    const c=this.ctx!,clip=t.clip!
    if(t.position>=clip.buffer.duration){this.stop();return}
    const s=t.src=c.createBufferSource()
    s.buffer=clip.buffer
    const pan=c.createStereoPanner()
    pan.pan.value=t.pan
    const filter=c.createBiquadFilter()
    filter.type='highshelf'
    filter.frequency.value=3600
    filter.gain.value=t.actor==='Lía'?-2:t.actor==='Madre de Sae'?-3.5:0
    s.connect(filter).connect(pan).connect(this.output)
    // Short early reflection from the walls of the station.
    const delay=c.createDelay(.12),send=c.createGain()
    delay.delayTime.value=t.actor==='Helio'?.079:.041
    send.gain.value=t.actor==='Helio'?.167:t.actor==='Nim'?.043:.073
    pan.connect(delay).connect(send).connect(this.output)
    t.started=c.currentTime-t.position
    s.onended=()=>{
      if(t.src===s&&t===this.track){this.track=undefined;this.duck()}
    }
    s.start(Math.max(t.started,c.currentTime),Math.max(0,t.position))
    this.duck()
  }
  private release(){
    const t=this.track
    if(t?.src){
      t.position=this.ctx!.currentTime-t.started
      t.src.onended=null
      t.src.stop()
      t.src=undefined
    }
  }
  pause(){
    this.paused=true
    this.release()
    this.duck()
  }
  resume(){
    this.endTest()
    if(!this.paused)return
    this.paused=false
    if(this.track?.clip)this.play(this.track)
  }
  stop(){
    this.release()
    this.track=undefined
    this.depth=0
    this.duck()
  }
  // The animator uses the same audio clock as the mixer. Muting the mix
  // does not freeze facial expressions or change the length of a line.
  envelope(dt:number){
    const t=this.track
    const i=t?.src?Math.floor((this.ctx!.currentTime-t.started)*hz):-1
    const e=t?.clip?.energy[i]??0
    this.depth+=(e-this.depth)*(1-Math.exp(-dt*(e>this.depth?36:14)))
    return this.depth
  }
  private testId=0
  endTest(){
    this.testId++
    if(this.preview){this.preview.stop();this.preview=undefined}
  }
  async test(who:string,line:string){
    this.endTest()
    const id=this.testId
    const clip=await this.get(lineId(who,line))
    if(!clip||id!==this.testId)return
    const s=this.preview=this.ctx!.createBufferSource()
    s.buffer=clip.buffer
    s.connect(this.output)
    s.start()
  }
}
