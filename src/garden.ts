import {clamp,dist,mix,sweep,type Game,type Hand,type Point} from './game.ts'

// Negative slots never renumber the saved campaign, the prologue or the train.
export const gardenStart=-5
export const gardenTrials=[
  ['Bajo la sal','Desprende las tres costras de sal tirando de sus anillas.',3,'Las raíces vuelven a respirar.','husk','Teo me dejó estas flores antes de subir al tren. Quitémosles la sal. Aún podemos hablar con él.'],
  ['Agua de luna','Lleva cada gota al cáliz que brilla y suéltala dentro.',3,'Algo se mueve entre los pétalos.','dew','La última vez que regamos juntos estas flores, la mesa se llenó de pequeñas alas. Queda agua en el condensador.'],
  ['El primer vuelo','Guía a Bruma hasta las flores sin tocar las espinas rojas.',4,'Bruma ya reconoce tu mano.','flight','¡Una polilla de faro! Teo la llamaba Bruma. Abre la mano junto a ella. Irá donde la lleves.'],
  ['La canción de Teo','Toca seis notas cuando los anillos alcancen el borde de las flores.',6,'Una ventana responde.','aria','Desde la cabina puedo ver esas flores. Teo golpea el cristal con los nudillos. Devuélvele la canción de su madre.']
] as const
export const flowers=[{x:-.47,y:-.145},{x:0,y:.156},{x:.47,y:-.145}]
export const melody=[0,1,2,1,0,2]
export const flight=[0,2,1,0]
export const noteTime=(n:number)=>2.25-.169*n
const spring=(p:Point,v:Point,to:Point,dt:number,k:number)=>{
  // Exact critically damped response for a target held during a frame.
  const decay=Math.exp(-dt*k)
  for(const axis of ['x','y'] as const){
    const a=p[axis]-to[axis],b=v[axis]+k*a
    p[axis]=to[axis]+(a+dt*b)*decay
    v[axis]=(v[axis]-k*dt*b)*decay
  }
}
export class Garden{
  moth={x:0,y:.485}
  speed={x:0,y:0}
  thorns:Point[]=[]
  point={x:0,y:0}
  stem={x:0,y:0}
  goal=0
  phase=0
  paired=0
  tension=0
  wet=false
  perfect=0
  reset(){
    this.paired=this.tension=this.phase=0
    this.thorns=[]
    this.wet=false
  }
  update(g:Game,hands:Hand[],dt:number,t:number){
    const cam=g.mode==='camera'
    const n=g.progress
    const radius=(cam?.237:.18)*(g.assisted?1.22:1)
    const close=(p:Point,k=1)=>hands.find(h=>dist(h,p)<radius*k)
    const active=hands.find(h=>h.side===g.grabbed)
    const pick=cam?'Haz pinza':'Mantén pulsado'
    const open=cam?'Abre la mano':'Suelta el botón'
    if(g.kind==='husk'){
      this.goal=[1,0,2][n]
      const home=flowers[this.goal]
      const outward=this.goal-1
      this.stem={x:home.x+.176*outward,y:home.y+(outward?.19:.34)}
      const h=g.grabbed?active:close(home,1.23)
      if(!g.grabbed&&h?.grip){
        g.grabbed=h.side;g.cue('catch',home)
      }
      if(g.grabbed&&h?.grip){
        g.release=0
        const dx=(h.x-home.x)*1.6,dy=h.y-home.y
        const amount=outward?dx*outward*.84+dy*.54:dy
        this.tension=mix(this.tension,clamp(amount/(cam?.25:.31)),1-Math.exp(-dt*17))
        if(this.tension>.51&&!g.primed){g.cue('crack',home,this.goal);g.primed=true}
      }else if(g.grabbed&&(g.release+=dt)>(cam?.16:.024)){
        g.cue('spring',home);g.grabbed=0;g.primed=false
      }
      if(!g.grabbed)this.tension*=Math.exp(-dt*12)
      this.point={x:mix(home.x,this.stem.x,this.tension*.68),y:mix(home.y,this.stem.y,this.tension*.68)}
      g.hint=g.grabbed?'Tira hacia la punta dorada hasta romper la sal.':pick+' sobre la anilla turquesa de la flor.'
      if(this.tension>.94)g.hit('peel',home)
    }else if(g.kind==='dew'){
      this.goal=[2,0,1][n]
      const home={x:[-.32,.36,-.39][n]+.074*Math.sin(t*(1+n*.35)),y:.49+.048*Math.cos(t*1.7)}
      const goal=flowers[this.goal]
      if(!g.primed&&!g.grabbed){
        this.point=home
        const h=close(home,1.19)
        if(h?.grip){g.grabbed=h.side;g.release=0;g.cue('catch',home)}
      }else if(g.grabbed){
        if(active?.grip){
          g.release=0
          spring(this.point,g.velocity,active,dt,16)
        }else if((g.release+=dt)>(cam?.14:.025)){
          if(dist(this.point,goal)<radius*1.27){g.hit('water',goal);return}
          g.primed=true;g.grabbed=0
          g.velocity.y=clamp(g.velocity.y,-1,1)
          g.velocity.x=clamp(g.velocity.x,-1.4,1.4)
        }
      }else{
        const from={...this.point}
        this.point.x+=dt*g.velocity.x
        this.point.y+=dt*(g.velocity.y-1.6*dt);g.velocity.y-=3.2*dt
        if(sweep(from,this.point,goal)<radius){g.hit('water',goal);return}
        if(this.point.y<-.73||Math.abs(this.point.x)>.92){
          g.cue('splash',this.point);g.combo=0;g.reset(.49);return
        }
      }
      this.wet=dist(this.point,goal)<radius*1.24
      g.hint=this.wet?open+' para regar la flor.':g.grabbed?'Lleva la gota al cáliz que brilla.':pick+' sobre la gota azul y llévala a la flor dorada.'
    }else if(g.kind==='flight'){
      this.goal=flight[n]
      const goal=flowers[this.goal]
      const before={...this.moth}
      this.thorns=n===0?[]:[{x:n===1?0:n===2?.24:-.24,y:.045+.32*Math.cos(1.54*t)}]
      if(n===3)this.thorns.push({x:-.355,y:.32*Math.sin(1.62*t+1)})
      const h=this.paired?hands.find(h=>h.side===this.paired):close(this.moth,1.48)
      if(h?.open){
        if(!this.paired)g.cue('chime',this.moth)
        this.paired=h.side;g.release=0
        spring(this.moth,this.speed,h,dt,g.assisted?15:12)
      }else if((g.release+=dt)>.18){
        this.paired=0;this.speed={x:0,y:0}
      }
      this.point=goal
      if(this.paired&&this.thorns.some(q=>sweep(before,this.moth,q)<(g.assisted?.107:.154))){
        g.cue('flutter',this.moth)
        this.moth={...flowers[flight[n-1]]}
        this.speed={x:0,y:0}
        g.combo=0;g.reset(.64)
        g.hint='Bruma ha vuelto al último cáliz. Prueba por arriba o por abajo.'
        return
      }
      const settled=!!h?.open&&dist(this.moth,goal)<radius*1.18
      g.hold=clamp(g.hold+dt*(settled?2.7:-4))
      g.hint=this.paired?'Llévala al cáliz dorado.'+(n?' Rodea las espinas rojas.':''):cam?'Acerca la palma abierta a Bruma.':'Acerca el cursor a Bruma sin pulsar.'
      if(g.hold===1){this.moth={...goal};this.speed={x:0,y:0};g.hit('pollen',goal)}
    }else{
      this.goal=melody[n]
      const flower=flowers[this.goal]
      this.point=flower
      const phase=this.phase=t/noteTime(n)
      const touched=close(flower,1.15)
      const canRing=phase>(cam?.56:.66)
      if(!g.primed&&canRing){g.primed=true;g.cue('beat',flower,this.goal)}
      g.hint=canRing?'¡Ahora! Toca el centro iluminado.':'Sigue la luz. Toca la flor cuando el aro se vuelva dorado.'
      if(touched&&canRing){
        if(phase<1.04&&phase>.8){g.score+=50;this.perfect++}
        g.hit('song',flower)
      }else if(phase>1.18){
        g.miss(flower)
        g.hint='Espera el siguiente pulso. La flor volverá a sonar.'
      }
    }
  }
}
