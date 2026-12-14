import {blank,clamp,mix,type Hand,type Point} from './game.ts'
import {anatomy,complete,smoothPose,type Joint as Landmark} from './joints.ts'
type HandData={points:Landmark[],right:boolean,world?:Landmark[],confidence?:number}
type Detection={time?:number,face?:Landmark[]|null,body?:Landmark[]|null,hands:HandData[]}
export type View={x:number,y:number,z:number,gx:number,gy:number,lean:number}
const neutral=():View=>({x:0,y:0,z:0,gx:0,gy:0,lean:0})
const lerp=(a:number,b:number,rate:number,dt:number)=>mix(a,b,1-Math.exp(-dt*rate))
const mean=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
export class Tracking {
  video:HTMLVideoElement
  stream?:MediaStream
  worker?:Worker
  viewWorker?:Worker
  viewBusy=false
  viewLast=0
  viewFrame=-1
  view=neutral()
  hands=[blank(-1),blank(1)]
  dest=[blank(-1),blank(1)]
  seen=[-1000,-1000]
  ready=false
  busy=false
  lastTime=-1
  lastFrame=0
  detected=-1
  bodyTime=-1000
  faceTime=-1000
  velocity=[{x:0,y:0},{x:0,y:0}]
  reach=1
  response=1
  sampleAt=[0,0]
  points:Landmark[][]=[[],[]]
  history:number[][]=[[],[]]
  reference=[0,0]
  face:Landmark[]|null=null
  body:Landmark[]|null=null
  anchor={x:.5,y:.47,w:.35,palm:.084,eyeX:.5,eyeY:.32,eyeW:.067,gx:0,gy:0}
  error=''
  epoch=0
  stable=0
  interval=60
  onError=()=>{}
  constructor(video:HTMLVideoElement){this.video=video}
  async connect(){
    this.stop()
    const token=this.epoch
    try{
      if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext)throw new Error('context')
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:960},height:{ideal:540},frameRate:{ideal:30},facingMode:'user'}})
      if(token!==this.epoch){stream.getTracks().forEach(t=>t.stop());return}
      this.stream=stream
      this.video.srcObject=stream
      await this.video.play()
      if(token!==this.epoch)return
      stream.getVideoTracks()[0].onended=()=>{if(token===this.epoch)this.fail('Se desconectó la cámara.')}
      const parallel=navigator.hardwareConcurrency>=4
      let pending=parallel?2:1
      const create=(role:'hands'|'view'|'all')=>{
        const worker=new Worker('./tracker.js')
        worker.onerror=()=>{if(token===this.epoch)this.fail('El navegador no pudo cargar el seguimiento 3D.')}
        worker.onmessage=({data})=>{
          if(token!==this.epoch)return
          if(data.error){console.error(data.error);this.fail('Falló el seguimiento. Prueba con Chrome o Edge.');return}
          const now=performance.now()
          if(data.ready){
            if(--pending===0){this.ready=true;this.lastFrame=this.viewLast=now}
          }else if(role==='view'){
            this.viewBusy=false
            this.spatial(data,now)
          }else{
            this.busy=false
            this.ingest(data,now)
            if(!document.hidden)this.capture(now)
          }
        }
        worker.postMessage({role})
        return worker
      }
      this.worker=create(parallel?'hands':'all')
      if(parallel)this.viewWorker=create('view')
      window.setTimeout(()=>{if(!this.ready&&token===this.epoch)this.fail('Los modelos no respondieron a tiempo. Comprueba la conexión e inténtalo otra vez.')},120000)
    }catch(e){
      if(token!==this.epoch)return
      const name=(e as Error).name
      this.fail(name==='NotAllowedError'?'Permiso denegado. Habilita la cámara en el navegador.':name==='NotFoundError'?'No se encontró una cámara conectada.':(e as Error).message==='context'?'Abre el juego desde localhost o HTTPS.':'No se pudo abrir la cámara. Comprueba que esté disponible.')
    }
  }
  fail(error:string){this.stop();this.error=error;this.onError()}
  stop(){
    this.epoch++
    this.stream?.getTracks().forEach(t=>t.stop())
    this.worker?.terminate()
    this.worker=undefined
    this.viewWorker?.terminate()
    this.viewWorker=undefined;this.viewBusy=false;this.viewFrame=-1
    this.stream=undefined
    this.video.srcObject=null
    this.busy=this.ready=false
    this.lastTime=-1
    this.face=this.body=null
    this.error=''
    this.detected=-1
    this.stable=0;this.interval=60
    this.points=[[],[]];this.reference=[0,0];this.history=[[],[]]
    this.seen=[-1000,-1000]
    this.dest=[blank(-1),blank(1)]
    this.hands=[blank(-1),blank(1)]
    this.view=neutral()
  }
  capture(now:number){
    if(!this.ready)return
    if(now-this.lastFrame>9000){this.fail('Se interrumpió el vídeo de la cámara.');return}
    if(this.video.readyState<2)return
    // Bound queues to one frame per worker. Secondary estimates cannot block a pinch.
    const frame=this.video.getVideoPlaybackQuality?.().totalVideoFrames||this.video.currentTime
    if(this.worker&&!this.busy&&this.lastTime!==frame&&now-this.lastFrame>=17){
      this.busy=true
      this.lastTime=frame;this.lastFrame=now
      this.submit(this.worker,now)
    }
    if(this.viewWorker&&!this.viewBusy&&this.viewFrame!==frame&&now-this.viewLast>=54){
      this.viewBusy=true
      this.viewFrame=frame;this.viewLast=now
      this.submit(this.viewWorker,now)
    }
  }
  submit(worker:Worker,now:number){
    const token=this.epoch
    createImageBitmap(this.video,{resizeWidth:720,resizeHeight:Math.round(720/this.ratio),resizeQuality:'low'}).then(image=>{
      if(token===this.epoch)worker.postMessage({image,time:now},[image])
      else image.close()
    }).catch(()=>{if(token===this.epoch)this.fail('No se puede leer el vídeo.')})
  }
  get ratio(){return this.video.videoWidth/this.video.videoHeight||16/9}
  measure(a:Point,b:Point){return Math.hypot((a.x-b.x)*this.ratio,a.y-b.y)}
  eyes(){
    if(!this.face)return null
    const [a,b,c,d,l,r]=this.face
    const left=mean(a,b),right=mean(c,d)
    const center=mean(left,right),iris=mean(l,r),w=this.measure(left,right)
    return {...center,w,gx:(iris.x-center.x)*this.ratio/w,gy:(iris.y-center.y)/w}
  }
  shoulders(){
    if(!this.body)return null
    const [a,b]=this.body
    if((a.visibility??1)<.44||(b.visibility??1)<.44)return null
    return {...mean(a,b),w:this.measure(a,b),lean:(a.y-b.y)/Math.max(.14,this.measure(a,b))}
  }
  calibrate(){
    const eye=this.eyes(),body=this.shoulders()
    const w=clamp(body?.w??(eye?eye.w*5.4:.36),.16,.77)
    const sizes=this.history.map(samples=>{
      const sorted=[...samples].sort((a,b)=>a-b)
      return sorted[Math.floor(sorted.length/2)]||0
    })
    const shared=clamp((sizes[0]+sizes[1])/(sizes.filter(Boolean).length||1)||w*.23,w*.14,w*.42)
    this.reference=sizes.map(n=>clamp(n||shared,w*.14,w*.42))
    this.anchor={
      x:body?.x??eye?.x??.5,y:clamp((body?.y??(eye?eye.y+w*.55:.5))-.045,.25,.72),
      w,palm:shared,
      eyeX:eye?.x??body?.x??.5,eyeY:eye?.y??(body?body.y-w*.54:.3),eyeW:eye?.w??w/5.4,
      gx:eye?.gx??0,gy:eye?.gy??0
    }
    this.view=neutral()
    this.velocity=[{x:0,y:0},{x:0,y:0}]
  }
  map(p:Point){
    const a=this.anchor
    return {x:clamp((p.x-a.x)*this.ratio*this.reach/(a.w*1.37),-.97,.97),y:clamp((a.y-p.y)*this.reach/(a.w*.91),-.88,.9)}
  }
  spatial(data:Pick<Detection,'face'|'body'>,now:number){
    if(data.face){this.face=data.face;this.faceTime=now}
    if(data.body){this.body=data.body;this.bodyTime=now}
  }
  ingest(data:Detection,now:number){
    if(this.detected>=0)this.interval=mix(this.interval,clamp(now-this.detected,16,460),.24)
    this.spatial(data,now)
    // Score both assignments together. The order MediaPipe emits hands can
    // change on any frame, especially during a reach across the other arm.
    const samples=data.hands.filter(({points})=>complete(points)).slice(0,2).map(d=>{
      const p=d.points,point=this.map(mean(mean(p[5],p[17]),p[0]))
      const cost=this.dest.map((h,i)=>{
        const gap=now-this.seen[i],ahead=clamp(gap*.001,0,.095)
        const v=this.velocity[i],joint=this.body?.[4+i]
        const dist=Math.hypot(h.x+ahead*v.x-point.x,h.y+ahead*v.y-point.y)
        // After a fast single-hand sweep, the unused glove must not
        // win the assignment just because it has no previous position.
        const solo=data.hands.length===1
        const continuity=gap<this.timeout?Math.min(dist,solo?.51:.64):solo?.445:.38
        const wrist=joint&&now-this.bodyTime<250&&(joint.visibility??1)>.56?Math.min(.34,this.measure(joint,p[0])):.2
        const side=Boolean(i)===d.right?0:.08+.23*clamp(((d.confidence??.91)-.5)*2)
        return continuity+wrist*.65+side
      })
      return {point,p,cost,world:d.world}
    })
    this.detected=now
    if(!samples.length)return
    const [one,two]=samples
    const first=Number(one.cost[0]+(two?.cost[1]??0)>one.cost[1]+(two?.cost[0]??0))
    for(const [index,{point,p,world}] of samples.entries()){
      const i=index?1-first:first
      const h=this.dest[i],v=this.velocity[i],gap=now-this.seen[i]
      const solve=anatomy(p,h.side,this.ratio,world)
      if(!solve)continue
      const {pose,curl}=solve,stale=gap>this.timeout
      const width=solve.width||Math.max(.012,this.measure(p[5],p[17]),this.measure(p[0],p[9])*.84)
      if(stale){
        this.hands[i].active=false
        h.grip=false
        v.x=v.y=0
        this.history[i].length=0
      }else{
        const dt=Math.max(.015,((data.time??now)-this.sampleAt[i])*.001)
        const dx=point.x-h.x,dy=point.y-h.y,d=Math.hypot(dx,dy)
        // Steady fingers resist pixel noise. A fast reach uses the newest
        // observation and a bounded velocity prediction to limit latency.
        const moving=clamp((d-.008)/(.04+dt*.56))
        const gain=mix((1-Math.exp(-dt*this.response*7))*clamp(d/.009,.25,1),1,moving)
        point.x=h.x+gain*dx
        point.y=h.y+gain*dy
        const alpha=clamp(1-Math.exp(-dt*23),.36,.91)
        v.x=mix(v.x,clamp(gain*dx/dt,-4,4),alpha)
        v.y=mix(v.y,clamp(gain*dy/dt,-4,4),alpha)
      }
      this.sampleAt[i]=data.time??now
      this.seen[i]=now
      this.points[i]=p
      const fist=pose.fold>(h.grip?.51:.67)
      h.grip=solve.gap<(h.grip?.48:.32)||fist
      h.open=!h.grip&&pose.fold<.46
      const history=this.history[i]
      if(h.open){
        history.push(width)
        if(history.length>22)history.shift()
      }
      Object.assign(h,point,{pose,curl,spread:pose.fan,depth:clamp(width/(this.reference[i]||this.anchor.palm)-1,-.6,.85),wrist:this.map(p[0])})
      h.tilt=clamp(Math.atan2((p[0].x-p[9].x)*this.ratio,p[0].y-p[9].y),-1.22,1.22)
      h.roll=clamp((p[17].z-p[5].z)*this.ratio/width,-.94,.94)
      const elbow=this.body?.[2+i]
      h.elbow=elbow&&(elbow.visibility??1)>.52?this.map(elbow):null
    }
  }
  get timeout(){return clamp(this.interval*2.7,235,530)}
  update(now:number,dt:number){
    this.capture(now)
    if(now-this.faceTime>Math.max(620,this.interval*3.5))this.face=null
    if(now-this.bodyTime>Math.max(880,this.interval*6))this.body=null
    const e=this.eyes(),b=this.shoulders(),a=this.anchor
    const view=this.view
    // Eye midpoint determines the off-axis frustum. Iris offsets only bias focus.
    const bx=b?(b.x-a.x)*this.ratio/a.w:0,by=b?(a.y-b.y-.045)/a.w:0
    const nx=e?(e.x-a.eyeX)*this.ratio/a.w:bx,ny=e?(a.eyeY-e.y)/a.w:by
    const z=e?1-a.eyeW/Math.max(.015,e.w):b?1-a.w/b.w:0
    view.x=lerp(view.x,clamp(.76*nx+.16*bx,-.57,.57),10,dt)
    view.y=lerp(view.y,clamp(.75*ny+.1*by,-.35,.35),10,dt)
    view.z=lerp(view.z,clamp(z,-.32,.34),7,dt)
    view.gx=lerp(view.gx,e?clamp((e.gx-a.gx)*6,-1,1):0,6,dt)
    view.gy=lerp(view.gy,e?clamp((a.gy-e.gy)*6,-1,1):0,6,dt)
    view.lean=lerp(view.lean,b?clamp(b.lean,-.5,.5):0,6,dt)
    this.hands.forEach((h,i)=>{
      const target=this.dest[i]
      const fresh=!h.active
      h.active=now-this.seen[i]<this.timeout
      if(h.active&&fresh)Object.assign(h,{x:target.x,y:target.y,depth:target.depth,tilt:target.tilt})
      h.grip=h.active&&target.grip
      h.open=h.active&&target.open
      const v=this.velocity[i],speed=Math.hypot(v.x,v.y)
      // Short extrapolation in motion and stronger filtering at rest. Fade
      // the lead on stale samples rather than continuing past an obstruction.
      const age=now-this.seen[i]
      const latency=clamp(this.seen[i]-this.sampleAt[i],0,85)
      const lead=clamp((speed-.18)*1.65)*clamp(1.8-age/this.interval)*Math.min(.036,(age+latency)*.00063)
      const fast=16*this.response+clamp(speed*.74)*27+Math.min(36,Math.hypot(target.x-h.x,target.y-h.y)*120)
      h.x=lerp(h.x,h.active?clamp(target.x+v.x*lead,-.97,.97):h.side*.62,fast,dt)
      h.y=lerp(h.y,h.active?clamp(target.y+v.y*lead,-.88,.9):-.58,fast,dt)
      h.roll=lerp(h.roll??0,h.active?target.roll??0:0,14,dt)
      h.pose=h.active&&target.pose?smoothPose(fresh?undefined:h.pose,target.pose,1-Math.exp(-dt*(22*this.response+Math.min(15,speed*9)))):undefined
      h.spread=h.pose?.fan
      h.depth=lerp(h.depth,h.active?target.depth:0,10,dt)
      h.tilt=lerp(h.tilt,h.active?target.tilt:0,13,dt)
      h.curl=h.curl.map((v,j)=>lerp(v,h.active?target.curl[j]:.35,18,dt))
      for(const part of ['elbow','wrist'] as const){
        const cur=h[part],to=target[part],rate=part==='elbow'?9:fast
        h[part]=h.active&&to?cur&&!fresh?{x:lerp(cur.x,to.x,rate,dt),y:lerp(cur.y,to.y,rate,dt)}:to:null
      }
    })
    if(this.hands.some(h=>h.active)&&!!(e||b))this.stable+=dt
    else this.stable=Math.max(0,this.stable-dt*1.3)
  }
}
