import {clamp,mix,type Hand,type Point,type Game} from './game.ts'

import {extraLines} from './voicebook.ts'

export type P3=Point&{z:number}
const at=(x:number,y:number,z=0)=>({x,y,z})
const delta=(a:P3,b:P3)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export const archiveTrial=['El ala de Nim','Repara al guía de la estación en el antiguo taller.',5,'La primera luz.','workshop','Nim chocó contra el arco al traer la alarma. Mi caja fuerte del taller guarda un ala de repuesto.'] as const
export const fuse=at(-1.09,.02,-.24),socket=at(1.09,.285,.045)
export const wing=at(0,.025,-.48),joint=at(-.76,.015,.22)
const full=Math.PI*2
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x))
// Work in the physical coordinates of the machine. A ray through the palm
// intersects a different plane for each grip, even with off-axis projection.
export class Archive{
  eye=at(0,0,2.25)
  grip=0
  release=0
  lock=false
  time=0
  startY=0
  detent=0
  lastAngle=0
  lift=0
  turn=0
  lever=0
  snap=0
  step=0
  near=0
  held=at(0,0,0)
  cell={...fuse}
  fin={...wing}
  rotation=0
  velocity=at(0,0)
  width=16/9
  zoom=1
  get door(){return this.step>=4?1:this.step===3?ease((this.time-.34)/1.21):0}
  get rise(){return this.step===5?ease((this.time-1.34)/2.75):0}
  get crank(){return at(.409*Math.cos(this.turn),.409*Math.sin(this.turn),.145)}
  get handle(){
    switch(this.step){
      case 0:return at(-1.09,-.263+this.lift*.865,.132)
      case 1:return this.cell
      case 2:return this.crank
      case 3:return this.fin
      case 4:return at(1.09,-.133-this.lever*.426,.141)
      default:return at(0,4)
    }
  }
  ray(p:Point,z:number){
    const eye=this.eye
    return at(mix(p.x*this.width,eye.x,z/eye.z),mix(p.y*this.zoom,eye.y,z/eye.z),z)
  }
  project(p:P3){
    const e=this.eye,k=(e.z-p.z)/e.z
    return {x:(p.x-(1-k)*e.x)/(this.width*k),y:(p.y-(1-k)*e.y)/(this.zoom*k)}
  }
  get target(){return this.step===1?socket:joint}
  update(g:Game,hands:Hand[],dt:number){
    this.width=Math.max(g.aspect,1.55);this.zoom=this.width/g.aspect
    const cam=g.mode==='camera'
    const handle=this.handle
    const tol=(cam?.211:.157)*(g.assisted?1.32:1)
    const phase=this.step
    if(phase===5){
      this.time+=dt
      if(this.time>=6.7){
        if(g.story)g.state='finished'
        else g.start(0)
      }
      return
    }
    const active=hands.filter(h=>h.active)
    const transfer=phase===1||phase===3
    const ready=phase===3?this.door>.96:this.time>.29
    const near=active.filter(h=>delta(handle,this.ray(h,handle.z))<tol*(phase===2?.88:1.14))
    this.near=ready?near[0]?.side??0:0
    if(!active.length)return
    this.time+=dt
    if(!active.some(h=>h.grip))this.lock=false
    if(!this.grip&&ready&&!this.lock){
      const h=near.find(h=>h.grip)
      if(h){
        this.grip=h.side;this.startY=this.ray(h,handle.z).y-(phase===0?this.lift*.865:-this.lever*.426)
        this.lastAngle=this.turn
        this.release=0
        this.velocity=at(0,0)
        g.cue('catch',h,phase)
      }
    }
    const h=active.find(a=>a.side===this.grip)
    if(this.grip){
      if(h?.grip)this.release=0
      else if((this.release+=dt)>(cam?.205:.04)){
        this.grip=0
        this.velocity=at(0,0)
        g.cue('spring',this.project(handle))
      }
    }
    const reach=h&&this.grip?this.ray(h,handle.z):null
    let done=false
    if(phase===0||phase===4){
      let n=phase===0?this.lift:this.lever
      const to=reach?clamp((reach.y-this.startY)/(phase===0?.865:-.426)):0
      n=mix(n,to,1-Math.exp(-(reach?22:6)*dt))
      if(phase===0)this.lift=n;else this.lever=n
      done=n>(g.assisted?.68:.83)
      this.ratchet(g,n*6)
    }else if(transfer){
      const item=phase===1?this.cell:this.fin
      const home=phase===1?fuse:wing
      const dock=this.target
      const aim=h&&this.grip?this.ray(h,.43+clamp(h.depth,-.4,.8)*.17):home
      const aligning=!!(h?.grip&&this.grip)&&delta(this.ray(h,dock.z),dock)<tol*1.26
      this.snap=clamp(this.snap+dt*(aligning?3.3:-6))
      const dest=aligning?dock:aim
      this.rotation=mix(this.rotation,reach&&!aligning?h!.tilt*.7:0,1-Math.exp(-12*dt))
      // Exact critical damping is stable at reduced render rates.
      for(const k of ['x','y','z'] as const){
        const w=aligning?28:reach?24:15
        const a=item[k]-dest[k],b=this.velocity[k]+w*a
        const decay=Math.exp(-w*dt)
        item[k]=dest[k]+(a+b*dt)*decay
        this.velocity[k]=(this.velocity[k]-w*b*dt)*decay
      }
      done=this.snap>=1&&delta(item,dock)<.09
    }else if(reach){
      const angle=Math.atan2(reach.y,reach.x)
      const arc=angle-this.lastAngle
      if(Math.hypot(reach.x,reach.y)>.17){
        const d=Math.atan2(Math.sin(arc),Math.cos(arc))
        this.turn+=clamp(d,-dt*8,dt*8)
        this.lastAngle=angle
      }
      this.ratchet(g,Math.abs(this.turn)*16/full)
      done=Math.abs(this.turn)>=full*(g.assisted?.46:.75)
    }
    this.held={...this.handle}
    g.grabbed=this.grip
    if(done){
      if(phase===0)this.lift=1
      if(phase===1)this.cell={...socket}
      if(phase===3)this.fin={...joint}
      if(phase===4)this.lever=1
      this.lock=true
      this.grip=g.grabbed=this.near=this.detent=this.snap=this.time=this.rotation=0
      g.progress=++this.step
      g.cue('latch',this.project(transfer?phase===1?socket:joint:handle),phase)
      if(this.step===5)g.cue('awake')
    }
    const grab=cam?'Haz pinza':'Mantén pulsado'
    const guide=[
      this.grip?'Sube la persiana hasta el tope.':grab+' en el tirador azul de la izquierda y súbelo.',
      this.grip?'Lleva la batería al hueco dorado de la derecha.':grab+' sobre la batería del armario abierto.',
      this.grip?'Gira la manivela hasta encender todo el aro.':grab+' en el pomo azul y gira la rueda.',
      this.door<.95?extraLines.drawer.join('   ·   '):this.grip?'Acopla el ala al costado iluminado de Nim.':grab+' sobre el ala de cobre.',
      this.grip?'Baja la palanca hasta el tope.':grab+' en la palanca de la derecha y bájala.',
      extraLines.awake.join('   ·   ')
    ]
    g.hint=this.lock&&this.step!==5?(cam?'Abre la mano.':'Suelta el botón.'):guide[this.step]
  }
  ratchet(g:Game,n:number){
    if(Math.floor(n)===this.detent)return
    this.detent=Math.floor(n)
    g.cue('tick',this.project(this.handle),this.detent)
  }
}
