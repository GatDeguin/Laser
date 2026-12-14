import {clamp,dist,mix,sweep,type Game,type Hand,type Point} from './game.ts'

export const arrivalTrials=[
  ['El toque de llegada','Haz sonar la campana alternando los lados.',4,'El primer coche se detiene frente a ti.','bell','Desde el túnel no veo la marca del andén. Guíame con la campana. Cuatro toques, uno a cada lado.'],
  ['La puerta de sal','Rompe los dos cristales y separa las hojas de la puerta.',4,'Presión igualada.','unseal','El viento del desierto ha sellado las puertas. Oigo a Teo al otro lado. ¡Ayúdame a abrirlas!'],
  ['Billete de vuelta','Une los tres trozos del billete y abre la mano.',4,'Un asiento para ti.','ticket','Mamá decía que vendrías. Te guardé un billete, pero se rompió al abrir la puerta. ¿Lo arreglamos?']
] as const

export const cardCenter=(i:number)=>({x:(i-1)*.176,y:-.29})
export const drift=(i:number,t:number)=>({
  x:[-.365,-.115,.66][i]+.068*Math.sin(1.51*t+i*1.7),
  y:[.067,.44,-.02][i]+.064*Math.cos(t*2.21+i*.53)
})
export const doorSide=(n:number)=>n%2===0?-1:1
export const latch=(n:number,f:number)=>({x:doorSide(n)*(.44+1.1*f),y:-.135,z:-.89})
export const bellEnd=(angle:number)=>({x:.966*Math.sin(angle),y:.736-.966*Math.cos(angle),z:-.028})
export const bellLimit=.579

export class Arrival {
  eye={x:0,y:0,z:2.25}
  point={x:0,y:0}
  angle=0
  omega=0
  hitSide=0
  last=new Map<number,Point>()
  hold=0
  release=0
  waitOpen=false
  primed=false
  doors=[0,0]
  rates=[0,0]
  wind=0
  cards=[drift(0,0),drift(1,0),drift(2,0)]
  active=-1
  offered=0
  greeted=false
  salute=0
  farewell(g:Game,hands:Hand[],dt:number){
    if(this.greeted||g.since<4.25)return
    const palm=hands.find(h=>h.active&&h.open&&h.y>.16)
    this.salute=clamp(this.salute+dt*(palm?4:-6))
    if(this.salute===1&&palm){
      this.greeted=true
      g.cue('greet',palm)
    }
  }
  project(p:{x:number,y:number,z:number},aspect:number){
    const k=this.eye.z/(this.eye.z-p.z)
    return {x:mix(this.eye.x,p.x,k)/aspect,y:mix(this.eye.y,p.y,k)}
  }
  update(g:Game,hands:Hand[],dt:number){
    const cam=g.mode==='camera',n=g.progress
    const r=(cam?.252:.178)*(g.assisted?1.24:1)
    const near=(p:Point,grip=false)=>hands.find(h=>dist(h,p)<r&&(!grip||h.grip))
    const select=cam?'Haz pinza':'Mantén pulsado'
    const open=cam?'Abre la palma':'Suelta el botón'
    const owner=hands.find(h=>h.side===g.grabbed)
    if(hands.every(h=>!h.grip))this.waitOpen=false
    if(g.kind==='bell'){
      const p=this.point=this.project(bellEnd(this.angle),g.aspect)
      const sign=n%2?-1:1
      const side=sign>0?'derecha':'izquierda'
      const swinging=hands.some(h=>{
        const prev=this.last.get(h.side)
        if(!prev||!h.open||dt<=0)return false
        const d=(h.x-prev.x)*g.aspect
        if(Math.abs(d)>.66||sweep(prev,h,p)>r*1.13||Math.abs(d)<.001)return false
        const velocity=clamp(d/dt,-6,6)
        if(velocity*(velocity-this.omega)<=0)return false
        this.omega=mix(this.omega,velocity*1.38,.72)
        return true
      })
      this.last.clear()
      for(const h of hands)this.last.set(h.side,{x:h.x,y:h.y})
      // Driven pendulum. The clapper accelerates under an open hand and
      // can only sound at the actual rim, never on a screen-space crossing.
      const steps=Math.ceil(dt*120)
      for(let j=0;j<steps;j++){
        const step=dt/steps
        this.omega-=step*(8*Math.sin(this.angle)+this.omega*(swinging?.42:1.77))
        this.angle+=this.omega*step
        if(Math.abs(this.angle)<.43)this.hitSide=0
        if(Math.abs(this.angle)>=bellLimit){
          const sideHit=Math.sign(this.angle)
          this.angle=sideHit*bellLimit
          this.omega*=-.19
          if(this.hitSide===sideHit)continue
          this.hitSide=sideHit
          if(sideHit===sign){
            this.last.clear()
            g.hit('toll',this.project(bellEnd(this.angle),g.aspect))
            g.gap=.105
            return
          }
          g.cue('dull',p)
        }
      }
      g.hint=cam?'Empuja el badajo hacia la '+side+' con la mano abierta.':'Pasa el cursor por el badajo hacia la '+side+' sin pulsar.'
      return
    }
    if(g.kind==='unseal'){
      const i=n%2
      const p=this.point=this.project(latch(n,this.doors[i]),g.aspect)
      const other=1-i
      if(n===3)this.doors[other]=1
      if(!g.grabbed&&!this.waitOpen){
        const h=near(p,true)
        if(h){g.grabbed=h.side;this.release=0;g.cue('catch',p)}
      }
      const h=hands.find(h=>h.side===g.grabbed)
      if(h?.grip)this.release=0
      else this.release+=dt
      const lost=this.release>(cam?.19:.045)
      if(n<2){
        if(h?.grip&&dist(h,p)<r*1.76){
          this.hold=clamp(this.hold+dt*(g.assisted?2.8:1.93))
          if(!this.primed&&this.hold===1){g.cue('crack',p);this.primed=true}
        }else if(this.primed&&h?.open&&dist(h,p)<r*1.86){
          g.hit('salt',p)
          this.hold=0;this.primed=false;g.gap=.55
          return
        }else if(lost||h&&dist(h,p)>r*1.86){
          this.hold=0;g.grabbed=0;this.primed=false
        }
        g.hint=this.primed?open+' para romper la sal.':cam?'Aprieta el cristal iluminado hasta oír la grieta.':'Mantén pulsado el cristal iluminado hasta oír la grieta.'
      }else{
        const side=doorSide(n),f=this.doors[i]
        const to=this.project(latch(n,1),g.aspect)
        let target=0
        if(h?.grip&&Math.abs(h.y-p.y)<r*2.45){
          const home=this.project(latch(n,0),g.aspect)
          target=clamp((h.x-home.x)/(to.x-home.x))
        }else if(g.grabbed&&!lost)target=f
        else g.grabbed=0
        // A damped sliding carriage returns to its latch when let go.
        for(let j=0;j<4;j++){
          this.rates[i]+=(148*(target-this.doors[i])-19*this.rates[i])*dt/4
          this.doors[i]=clamp(this.doors[i]+this.rates[i]*dt/4)
        }
        if(f>=.887){
          this.doors[i]=1
          g.hit('slide',to);this.waitOpen=true;g.gap=.56
          return
        }
        g.hint=this.waitOpen?open+' para tomar el otro tirador.':g.grabbed?'Desliza la puerta hacia la '+(side<0?'izquierda.':'derecha.'):select+' sobre el tirador turquesa.'
      }
      return
    }
    if(n===3){
      const home=this.point={x:0,y:-.29}
      const hand=hands.find(h=>h.open&&dist(h,home)<r*1.51)
      this.offered=clamp(this.offered+dt*(hand?1.45:-3.1))
      if(this.offered===1&&hand){g.dominant=hand.side;g.hit('fare',home);return}
      g.hint=cam?'Sostén la palma abierta bajo el billete.':'Deja el cursor sobre el billete sin pulsar.'
      return
    }
    this.wind+=dt*(g.assisted?.57:1)
    for(let i=n;i<3;i++){
      if(this.active===i)continue
      const to=drift(i,this.wind),u=1-Math.exp(-dt*6),p=this.cards[i]
      p.x=mix(p.x,to.x,u);p.y=mix(p.y,to.y,u)
    }
    const p=this.point=this.cards[n],target=cardCenter(n)
    if(!g.grabbed&&!this.waitOpen){
      const h=near(p,true)
      if(h){g.grabbed=h.side;this.active=n;this.release=0;g.cue('catch',p)}
    }
    if(owner?.grip){
      const u=1-Math.exp(-dt*17)
      p.x=mix(p.x,owner.x,u);p.y=mix(p.y,owner.y,u)
      this.release=0
    }else if(g.grabbed&&(this.release+=dt)>(cam?.12:.023)){
      this.active=-1;g.grabbed=0
      if(owner&&dist(p,target)<r*1.18){
        Object.assign(p,target);g.hit('piece',p);g.gap=.31
        return
      }
      g.combo=0;g.cue('flutter',p)
    }
    g.hint=g.grabbed?dist(p,target)<r*1.18?open+' para unir el papel.':'Llévalo a la silueta dorada.':select+' sobre el trozo iluminado.'
  }
}
