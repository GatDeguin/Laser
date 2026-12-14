import {restoreEye,sunStep,sunPhases} from './helio.ts'
import {Arrival,arrivalTrials} from './arrival.ts'
import {Garden,gardenTrials,gardenStart} from './garden.ts'
import {Archive,archiveTrial} from './archive.ts'
import {expedition,runExpress} from './expedition.ts'
export type Point={x:number,y:number}
export interface Hand extends Point {
  side:number,active:boolean,grip:boolean,open:boolean,depth:number,tilt:number,
  pose?:import('./joints.ts').FingerPose,roll?:number,spread?:number[],curl:number[],wrist:Point|null,elbow:Point|null
}
export type Mode='mouse'|'camera'
export const blank=(side:number):Hand=>({
  side,active:false,x:.65*side,y:-.49,grip:false,open:true,depth:0,tilt:0,
  curl:[.34,.22,.32,.43,.55],wrist:null,elbow:null
})
export const clamp=(n:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n))
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const dist=(a:Point,b:Point)=>Math.hypot((a.x-b.x)*1.6,a.y-b.y)
export const bladeAngle=(h:Hand)=>h.side*.52-h.x*.38+h.tilt*.28
// Sweep points along the visible blade, including wrist rotation between frames.
export function bladePath(h:Hand,aspect:number){
  const angle=bladeAngle(h)
  return [-.23,0,.21,.42,.63,.84,1.02].map(d=>({
    x:h.x-Math.sin(angle)*d/aspect,
    y:h.y+Math.cos(angle)*d
  }))
}
export function sweep(a:Point,b:Point,o:Point){
  const x=(b.x-a.x)*1.6,y=b.y-a.y
  const t=clamp(((o.x-a.x)*1.6*x+(o.y-a.y)*y)/(x*x+y*y||1))
  return dist(o,{x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)})
}
export const acts=['La llamada','Tormenta de cristal','El eclipse','El rescate']
export const trials=[
  ['Primer contacto','Enciende los cuatro sellos.',4,'La mesa tiene corriente.','seal','Soy Nim. ¡El tren está varado! Esta cantina era la sala de señales. La mesa aún controla el puente.'],
  ['El astrolabio','Gira el dial hasta alinear las luces.',3,'Antena orientada.','dial','La torre se quedó a oscuras. Podemos llamar al tren con la vieja antena de la cantina.'],
  ['En órbita','Sigue la luz en movimiento.',3,'Señal localizada.','star','Cuarenta y dos pasajeros. Tres coches. Busca la señal de la cabina en la luz que se mueve.'],
  ['El eco','Recuerda el orden de los sellos.',3,'Canal abierto.','rune','¡Esa es la clave de Lía! Repite los destellos para que sepa que hay alguien de guardia.'],
  ['Dos orillas','Activa los dos extremos de la vía.',3,'Enlace establecido.','relay','Aquí Lía. El eclipse alcanzó la torre. Helio, el centinela del puente, ha cerrado la vía. Alimenta los dos raíles.'],
  ['El contrapeso','Equilibra la vía desde la terraza.',3,'El puente vuelve a estar nivelado.','balance','Soy Ona. Teo, mi hijo, va en el primer coche. Mira desde la terraza. ¡El puente se inclina hacia el barranco!'],
  ['Gravedad','Lleva cada cristal a su portal.',3,'Motores en línea.','shard','El Velo enlaza tus guantes con la vía. Lleva cada cristal de la mesa hasta el motor de su coche.'],
  ['Bajo la cantina','Traza el circuito de luz.',3,'Desvío programado.','thread','El túnel llega hasta debajo de la cantina. Traza el desvío y el tren podrá entrar al andén.'],
  ['Sobrecarga','Rechaza las esferas rojas.',5,'El regulador se estabiliza.','pulse','¡Es Helio! El Velo proyecta lo que ve desde el puente. Su ojo está cubierto de sal. Nos confunde con rocas en caída.'],
  ['Lluvia de vidrio','Protege los coches con el escudo.',7,'El techo aguanta.','shelter','¡Vidrio sobre el puente! Desde la baranda puedes desplegar el escudo encima de los coches.'],
  ['Arco de luz','Lanza las celdas a los aros.',3,'Reserva cargada.','sling','Ona ha bajado las mamparas para proteger a la gente. Tenemos la sala de señales para nosotros. Carga el escudo.'],
  ['El legado','Reclama el sable de luz.',1,'El filo ha despertado.','hilt','El sable de la guardia responde a tus guantes. El Velo llevará cada corte al otro lado del puente.'],
  ['Danza de luz','Corta los cristales en vuelo.',7,'Vía despejada.','slice','Cada cristal que proyecta la mesa atasca una aguja de la vía. Córtalos y podré girar hacia el túnel.'],
  ['Los cerrojos','Abre cada cierre en la dirección marcada.',4,'Compuertas abiertas.','locks','Ya veo la entrada. Hay cuatro cerrojos en la compuerta. Sigue la marca de cada uno.'],
  ['La resonancia','Toca el centro al cerrarse el anillo.',4,'Frecuencia sincronizada.','tempo','Reconozco esos tres tonos. Helio me enseñó a volar con ellos. Espera el destello y responde al compás.'],
  ['El centinela','Desvía los pulsos del centinela.',7,'Blindaje a salvo.','bolt','¡Los pulsos rebotan en la sal! Devuélvelos por el Velo hasta que Helio pueda oírnos.'],
  ['Carga frágil','Corta el ámbar y protege el azul.',5,'Seguros a salvo.','protect','Las cápsulas azules llevan los seguros de los enganches. Abre paso entre los cristales de ámbar.'],
  ['Los tres enganches','Guía las cápsulas entre los arcos.',3,'Los tres coches están unidos.','ferry','Desde aquí veo a mi hijo. Para unir los tres coches, guía un seguro hasta cada enganche.'],
  ['El último sol','Despeja el ojo del centinela y abre sus tres seguros.',13,'Helio reconoce el tren.','boss','Helio, soy Nim. Te presto mi batería. Tú, en la mesa, desvía cuatro pulsos y quita la sal de su ojo.'],
  ['Una última chispa','Elige dónde depositar la última carga.',1,'El tren cruza el viaducto.','choice','Se soltó el freno. Nim se ha quedado sin batería. La última carga puede despertarlo o encender el faro.']
] as const
export const speakers=['Nim','Nim','Nim','Nim','Lía','Ona','Nim','Nim','Lía','Lía','Nim','Nim','Lía','Lía','Nim','Lía','Lía','Ona','Nim','Lía']
export const v2Levels=[0,2,3,4,6,7,8,10,11,12,14,15,16,18,19]
export const terraceLevels=[5,9,17]
export function migrateProgress(old:{revision?:number,cleared?:number,unlocked?:number,highs?:number[]}){
  if((old.revision??0)>=3)return old
  const map=old.revision===2?v2Levels:legacy.map(i=>v2Levels[i])
  const finished=old.cleared===map.length
  return {...old,revision:3,unlocked:finished?19:map[old.unlocked??0]??0,
    cleared:old.cleared?map[old.cleared-1]+1:0,
    highs:trials.map((_,i)=>old.highs?.[map.indexOf(i)]??0)}
}
export function swingEnds(n:number){
  const angle=[0,Math.PI*.5,-Math.PI*.24,Math.PI*.27][n]
  const dx=.49*Math.cos(angle)/1.6,dy=.49*Math.sin(angle)
  return [{x:-dx,y:.055-dy},{x:dx,y:.055+dy}]
}
export function passage(n:number,t:number){
  const sign=n%2?-1:1
  return [{x:-.19,y:sign*.19+.12*Math.sin(t*1.49)},{x:.19,y:-sign*.19+.13*Math.sin(t*1.6+.89)}]
}
const watch=['Turno de guardia','Protege el andén durante seis encuentros.','El andén está a salvo.','El tren está a salvo. Mientras vigilamos el andén, practiquemos con las grabaciones del centinela.'] as const
const waves=['bolt','slice','bolt','slice','tempo','protect','slice','protect','bolt','tempo','slice','bolt','protect'] as const
export const legacy=[0,1,2,4,6,8,9,11,13]
export const platform=trials.length+1
export const arrivalStart=platform+expedition.length
export type Kind=typeof arrivalTrials[number][4]|Exclude<typeof trials[number][4],'boss'>|typeof expedition[number][4]|typeof gardenTrials[number][4]|'core'|'cargo'|'workshop'
export const endings=[
  ['Otra vuelta, Nim','Las luces de la cantina guían a Lía hasta el túnel. Nim abre los ojos. «El siguiente viaje lo hacemos juntos».'],
  ['El faro de Orun','El faro se enciende. Lía distingue la entrada del túnel entre la arena. Nim duerme en tus brazos. Ona promete buscarle una batería en el taller.'],
  ['Un asiento más','Las tres reservas alimentan el faro. Nim abre los ojos. Justo antes de entrar al túnel, Teo agita un billete tras el cristal. Ona corre a recibirlo al andén.']
] as const
export type Target=Point & {kind:Kind,id:number,size:number,hot:boolean,fill:number,depth:number}
export type Cue='unlock'|'dawn'|'greet'|'toll'|'dull'|'salt'|'slide'|'fare'|'piece'|'tick'|'spring'|'latch'|'catch'|'awake'|'hit'|'ring'|'grab'|'wave'|'ignite'|'cut'|'parry'|'damage'|'lost'|'win'|'show'|'launch'|'wrong'|'break'|'swing'|'chime'|'reserve'|'shield'|'breach'|'stress'|'brake'|'link'|'rail'|'splinter'|'crack'|'peel'|'water'|'splash'|'flutter'|'pollen'|'song'|'beat'
export type Effect=Point & {cue:Cue,index:number}
type State='intro'|'live'|'won'|'lost'|'finished'
const points=[[-.39,.09],[.36,.26],[.22,-.31],[-.22,.38],[.53,-.15],[-.50,-.24],[.04,.18],[.40,.01],[-.28,-.06],[.12,.41]]
const seq=[[0,2,1],[1,0,2,0],[2,0,1,2,1]]
export class Game {
  story=false
  readingTime=4.7
  voiceTail=0
  speaking=''
  articulation=0
  arrival=new Arrival()
  get landing(){return this.level>=arrivalStart}
  get stop(){return this.level-arrivalStart}
  grove=new Garden()
  bruma=false
  get garden(){return this.level>=gardenStart&&this.level<-1}
  get blossom(){return this.level-gardenStart}
  workshop=new Archive()
  restored=false
  get archive(){return this.level===-1}
  level=0
  score=0
  base=0
  combo=0
  best=0
  health=3
  progress=0
  state:State='intro'
  since=0
  clock=0
  age=0
  gap=0
  hold=0
  step=0
  flash=-1
  shown=-1
  lastRune=-1
  lock=0
  grabbed=0
  release=0
  primed=false
  dominant=1
  damage=0
  targets:Target[]=[]
  goal:Point|null=null
  aspect=16/9
  prev:Point[]=[]
  lastSide=0
  lastSwing=0
  hint=''
  assisted=false
  mode:Mode='mouse'
  effects:Effect[]=[]
  ending=0
  reserves=0
  track=0
  drive=0
  souvenir=false
  tuned=false
  tune(){
    if(this.tuned||this.state!=='live'||this.aboard||this.terrace)return
    this.tuned=true
    this.health=Math.min(this.assisted?5:3,this.health+1)
    this.score+=125
  }
  get aboard(){return this.level>=platform&&!this.landing}
  get section(){return this.level-platform}
  get speaker(){return this.landing?['Lía','Ona','Teo'][this.stop]:this.garden?['Ona','Ona','Nim','Lía'][this.blossom]:this.archive?'Lía':this.aboard?'Sae':this.guard?'Nim':speakers[this.level]}
  bonus:Target|null=null
  rotation=0
  rates=0
  strain=0
  get terrace(){return terraceLevels.includes(this.level)}
  get exterior(){return this.terrace||this.guard}
  get dispatch(){return this.level>=10&&this.level<trials.length&&!this.terrace}
  get recovered(){return ((this.reserves&1)+((this.reserves>>1)&1)+((this.reserves>>2)&1))}
  rehearsal=-1
  get practice(){return this.boss&&this.rehearsal>=0}
  get phase(){return sunPhases[sunStep(this.progress)]}
  get dialogue(){
    if(this.practice)return this.progress===9?'Saca los seguros azules, uno por uno. Al final, saluda a Helio con la mano abierta.':this.progress===4?'Rompe los cinco cristales que cubren el ojo de Helio. Luego abre sus tres seguros.':'Repasemos el rescate de Helio. Empieza por devolverle sus cuatro pulsos con el filo.'
    if(this.story){
      if(this.archive)return 'Aquí Lía, por el canal del taller. Nim chocó al traer la alarma. Hay un ala de repuesto en mi caja fuerte.'
      if(this.level===0)return '¡Puedo volar! Ahora enciende los cuatro sellos de la mesa. Vamos a despertar el puente.'
      if(this.level===5)return 'Soy Ona, la dueña de la cantina. Mi hijo Teo viaja en el primer coche. Nivela la vía antes de que se incline más.'
      if(this.level===-5)return 'Teo plantó estas flores antes de subir al tren. Tira de las anillas para quitarles la sal.'
      if(this.level===9)return 'Extiende la palma y sigue el granizo. La baranda proyectará un escudo sobre el tren.'
      if(this.level===19)return this.reserves===7?'Sujeta el sello verde para repartir la carga entre Nim y el faro. También puedes elegir uno solo.':'Una sola carga. El sello de la izquierda despierta a Nim. El de la derecha enciende el faro.'
      if(this.kind==='bell')return 'Ya estamos bajo la cantina. Toca la campana cuatro veces, alternando los lados. Yo iré frenando.'
    }
    if(this.kind==='bell'&&this.ending!==0)return 'El faro nos trajo hasta el túnel. Ahora necesito cuatro campanadas alternas para alinear la puerta con el andén.'
    if(this.kind==='ticket'&&this.bruma)return '¡Conocía esa canción! Mamá y yo te guardamos un billete. La puerta lo rompió en tres. ¿Me ayudas?'
    if(this.bruma&&this.level===17)return '¡Teo sigue tocando nuestra canción! Guía las tres cápsulas hasta los enganches. Que vuelvan juntos.'
    if(this.kind==='choice'&&this.reserves===7)return '¡Has recuperado las tres reservas! El sello verde nos permite encender el faro y reactivar a Nim.'
    if(this.level===0&&this.restored)return '¡Otra vez en el aire! Me llamo Nim. Enciende los cuatro sellos de la mesa. El puente sigue conectado.'
    return this.trial[5]
  }
  velocity={x:0,y:0}
  route:Point[]=[]
  wave=0
  run=0
  get guard(){return this.level===trials.length}
  get boss(){return this.trial[4]==='boss'}
  get trial(){return this.landing?arrivalTrials[this.stop]:this.garden?gardenTrials[this.blossom]:this.archive?archiveTrial:this.aboard?expedition[this.section]:this.guard?[watch[0],watch[1],6,watch[2],waves[(this.progress+this.wave*6)%waves.length],watch[3]] as const:trials[this.level]}
  get kind():Kind{
    const kind=this.trial[4]
    return kind==='boss'?(this.progress<4?'bolt':this.progress<9?'slice':'core'):kind
  }
  get saber(){return ['slice','bolt','protect','tempo','locks'].includes(this.kind)||this.kind==='hilt'&&this.state==='won'}
  get danger(){return ['aria','pulse','slice','bolt','protect','tempo','core','shelter','ferry','switch','ice','wire','dock'].includes(this.kind)}
  start(level=0,score=0){
    this.tuned=false
    this.voiceTail=this.articulation=0
    this.speaking=""
    this.level=level
    if(this.garden)this.grove=new Garden()
    if(this.landing)this.arrival=new Arrival()
    this.track=0
    this.drive=this.aboard?[0,.79,.97,.23,.93][this.section]:0
    this.bonus=null
    this.run++;this.wave=0
    this.base=this.score=score
    this.combo=this.progress=this.clock=this.since=this.damage=this.lastSwing=0
    if(this.practice)this.progress=this.rehearsal
    this.health=this.assisted?5:3
    this.state='intro'
    this.prev=[]
    this.effects=[]
    this.hint=''
    this.reset(0)
    if(this.archive)this.workshop=new Archive()
  }
  cue(cue:Cue,p:Point={x:0,y:0},index=0){
    this.effects.push({cue,x:p.x,y:p.y,index})
  }
  reset(delay=.32){
    if(this.garden)this.grove.reset()
    if(this.archive){this.workshop.grip=0;this.workshop.lock=true}
    this.age=this.hold=this.grabbed=this.release=this.lock=this.step=0
    this.gap=delay
    this.goal=null
    this.velocity={x:0,y:0};this.route=[]
    this.primed=false
    this.rotation=this.rates=this.strain=0
    this.targets=[]
    this.shown=this.flash=this.lastRune=-1
  }
  hit(cue:Cue,p:Point){
    this.cue(cue,p,this.progress)
    this.combo++
    this.best=Math.max(this.best,this.combo)
    this.score+=100+Math.min(this.combo-1,10)*15
    this.progress++
    this.reset(this.garden?(cue==='song'?.25:.78):cue==='breach'?1.04:this.aboard?.69:this.guard?.63:.32)
    if(this.boss&&(this.progress===4||this.progress===9)){
      this.cue('break',p)
      this.gap=this.progress===9?1.65:1.2
    }
    if(this.progress>=this.trial[2]){
      this.state='won'
      this.since=0
      this.cue('win',p)
      if(this.terrace&&!(this.reserves&(1<<terraceLevels.indexOf(this.level)))){
        this.bonus={kind:'cargo',x:0,y:.21,id:2,hot:true,size:.122,depth:0,fill:0}
      }
    }
  }
  miss(p:Point){
    this.cue('damage',p)
    this.combo=0
    this.damage=1
    this.reset(.65)
    if(--this.health<=0){
      this.state='lost'
      this.since=0
      this.cue('lost')
    }
  }
  spawn(kind:Kind,x:number,y:number,size:number,id=0){
    const t={kind,x,y,id,size,hot:true,fill:0,depth:0}
    this.targets.push(t)
    return t
  }
  get winDuration(){
    if(this.bonus)return this.assisted?9:6
    const seconds=this.kind==='choice'||this.kind==='dock'||this.kind==='aria'?7:this.kind==='ticket'?8.2:this.boss?5.8:3.2
    return Math.max(seconds,this.voiceTail)
  }
  update(delta:number,input:Hand[]){
    const dt=Math.min(delta,.065)
    this.since+=dt
    this.damage=Math.max(0,this.damage-dt*1.8)
    if(this.state==='finished')return
    if(this.state==='lost'){
      if(this.since>=3){
        if(this.guard)this.state='finished'
        else this.start(this.level,this.base)
      }
      return
    }
    if(this.state==='won'){
      if(this.kind==='ticket')this.arrival.farewell(this,input,dt)
      if(this.bonus){
        if(!input.some(h=>h.active)){this.since-=dt;return}
        const b=this.bonus
        b.x=.18*Math.sin(this.since*1.2)
        b.y=.16+.07*Math.cos(this.since*1.7)
        const near=input.find(h=>h.active&&dist(h,b)<(this.mode==='camera'?.31:.235))
        b.fill=clamp(b.fill+dt*(this.since>.4&&near?.grip?1.92:-.8))
        if(b.fill===1){
          this.reserves|=1<<terraceLevels.indexOf(this.level)
          this.cue('reserve',b)
          this.bonus=null
          this.score+=250
          this.since=1.25
        }
      }
      if(this.since>this.winDuration){
        if(this.guard){
          this.tuned=false;this.wave++;this.health=Math.min(this.assisted?5:3,this.health+1)
          this.base=this.score;this.progress=0;this.since=0
          this.state='live';this.run++;this.reset(.4)
        }
        else if(this.story||this.practice||this.level===trials.length-1||this.kind==='dock'||this.kind==='aria'||this.kind==='ticket'){this.state='finished';this.since=0}
        else this.start(this.level+1,this.score)
      }
      return
    }
    if(this.state==='intro'){
      if(this.since<this.readingTime)return
      this.state='live'
      this.since=0
    }
    if(this.archive){this.workshop.update(this,input,dt);return}
    const hands=input.filter(h=>h.active)
    if(!hands.length){this.prev=[];if(this.kind==='bell')this.arrival.last.clear();return}
    const cam=this.mode==='camera'
    const kind=this.kind
    const dominant=hands.find(h=>h.side===this.dominant)??hands[0]
    const path=this.saber?bladePath(dominant,this.aspect):[]
    const old=this.lastSide===dominant.side&&this.prev.length===path.length?this.prev:path
    const speed=(i:number)=>dist(old[i],path[i])/Math.max(dt,.005)
    this.prev=path
    this.lastSide=dominant.side
    this.clock+=dt
    if(this.saber&&speed(5)>2.2&&this.clock-this.lastSwing>.32){this.cue('swing',dominant);this.lastSwing=this.clock}
    if(this.gap>0){this.gap-=dt;return}
    this.age+=dt
    this.lock=Math.max(0,this.lock-dt)
    const t=this.age*(this.guard?1+.084*Math.min(12,this.wave):1)/(this.assisted?1.45:1)
    const n=this.progress
    if(this.landing){this.arrival.update(this,hands,dt);return}
    if(this.garden){this.grove.update(this,hands,dt,t);return}
    if(this.aboard){runExpress(this,dt,t,hands,dominant);return}
    const [x,y]=points[(n+(this.boss?2:this.guard?this.wave*7:0))%points.length]
    const r=(cam?.24:.18)*(this.assisted?1.28:1)
    const near=(a:Point,rad=r)=>hands.find(h=>dist(h,a)<rad)
    const dwell=(on:boolean,secs:number,decay=2)=>this.hold=clamp(this.hold+dt*(on?1:-decay)/secs)
    const one=(x:number,y:number,size:number)=>{
      const o=this.targets[0]??this.spawn(kind,x,y,size)
      o.x=x;o.y=y;return o
    }
    if(kind==='dial'){
      const radius=.458
      const dest=[.64,2.95,-1.07][n]
      const a=one(radius*Math.cos(this.rotation)/1.6,radius*Math.sin(this.rotation),.078)
      this.goal={x:radius*Math.cos(dest)/1.6,y:radius*Math.sin(dest)}
      const h=this.grabbed?hands.find(h=>h.side===this.grabbed):near(a,r*1.47)
      if(!this.grabbed&&h?.grip){this.grabbed=h.side;this.cue('grab',a)}
      const turn=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
      if(this.grabbed&&h?.grip){
        this.release=0
        const d=turn(Math.atan2(h.y,h.x*1.6)-this.rotation)
        this.rates=mix(this.rates,clamp(d*14,-6,6),1-Math.exp(-dt*18))
      }else{
        this.rates*=Math.exp(-dt*17)
        if((this.release+=dt)>.19){this.grabbed=0;this.release=0}
      }
      this.rotation+=this.rates*dt
      const aligned=Math.abs(turn(this.rotation-dest))<(this.assisted?.39:cam?.314:.22)
      a.fill=dwell(aligned,.42)
      this.hint=aligned?'Mantén la aguja en la guía.':this.grabbed?'Gira la aguja hacia el aro dorado.':cam?'Junta los dedos en el punto azul y gíralo.':'Arrastra la punta azul hasta la guía dorada.'
      if(a.fill===1)this.hit('ring',a)
    }else if(kind==='balance'){
      const tilt=.38*Math.cos(1.1*n+t*(.87+.19*n))
      const target=one(tilt,.04,.077)
      const h=hands.length>1?(hands[0].x+hands[1].x)*.5:dominant.x
      const force=clamp(h,-.69,.69)-tilt
      this.rates+=(force*6.7-4*this.rates-2.85*this.rotation)*dt
      this.rotation=clamp(this.rotation+this.rates*dt,-.48,.48)
      target.fill=dwell(Math.abs(force)<(cam?.143:.099)*(this.assisted?1.48:1)&&Math.abs(this.rotation)<.155,1.45+.23*n,.28)
      this.hint=hands.length>1?'Centra la luz dorada entre las dos manos.':cam?'Desliza la palma de lado a lado y sigue el peso dorado.':'Mueve el contrapeso azul con el mouse. Sigue la carga dorada.'
      this.velocity.x=clamp(h,-.69,.69)
      if(target.fill===1)this.hit('chime',target)
    }else if(kind==='shelter'){
      const f=clamp(t/(2.87-.20*n))
      const a=one(x+.11*Math.sin(3.42*f+n),.81-1.25*f*f,.109)
      a.fill=1-f;a.depth=f
      this.hint=cam?'Abre la palma bajo los fragmentos para detenerlos.':'Coloca el escudo bajo los fragmentos. Mantén el botón suelto.'
      if(!a.id){a.id=1;this.cue('stress',a)}
      if(a.y<-.015&&hands.some(h=>h.open&&Math.abs(a.x-h.x)<r*1.06))this.hit('shield',a)
      else if(f>=1)this.miss(a)
    }else if(kind==='locks'){
      const [from,to]=swingEnds(n)
      const a=one(from.x,from.y,.068)
      this.goal=to
      if(!this.step&&dist(dominant,from)<r*1.12){
        this.step=1;this.cue('grab',a);this.hold=0
      }
      this.hint=this.step?'Cruza la ranura hasta el aro dorado.':'Coloca el centro del filo en la luz azul.'
      if(this.step){
        this.hold+=dt
        const d=sweep(from,to,dominant)
        this.strain=clamp(1-dist(to,dominant)/dist(from,to))
        if(d>r*1.4||this.hold>(cam?3.45:2.26)*(this.assisted?1.48:1)){
          this.step=0;this.strain=0;this.cue('stress',from)
        }else if(dist(dominant,to)<r*1.1)this.hit('breach',to)
      }
    }else if(kind==='ferry'){
      const a=this.targets[0]??this.spawn(kind,-.54,0,.078)
      const gates=passage(n,t)
      this.route=gates
      this.goal={x:.54,y:0}
      const h=this.grabbed?hands.find(h=>h.side===this.grabbed):near(a,r*1.3)
      if(!this.grabbed&&h?.grip){this.grabbed=h.side;this.cue('grab',a)}
      this.hint=this.grabbed?'Atraviesa las dos aberturas hasta el aro dorado.':cam?'Haz una pinza sobre la cápsula azul.':'Arrastra la cápsula por los huecos entre las barreras.'
      if(this.grabbed){
        if(!h?.grip){
          if((this.release+=dt)>.24){this.release=0;this.grabbed=0}
          return
        }
        this.release=0
        const px=a.x
        a.x+=clamp(h.x-a.x,-dt*.76,dt*.76)
        a.y=clamp(mix(a.y,h.y,1-Math.exp(-dt*12)),-.66,.66)
        const safe=(cam?.262:.211)-n*.025+(this.assisted?.08:0)
        this.strain=safe
        for(const gate of gates){
          if((Math.abs(a.x-gate.x)<.045||(px-gate.x)*(a.x-gate.x)<0)&&Math.abs(a.y-gate.y)>safe){
            this.miss(a);return
          }
        }
        if(dist(a,this.goal)<r)this.hit('chime',a)
      }
    }else if(kind==='seal'){
      this.hint=cam?'Acerca la palma a la luz y mantenla quieta.':'Mantén el cursor sobre la luz.'
      const a=one(x,y+.025*Math.sin(t*3),.123)
      a.fill=dwell(!!near(a),.52)
      if(a.fill===1)this.hit('hit',a)
    }else if(kind==='star'){
      const u=t*(.76+n*.24)+n*2
      const a=one(.48*Math.sin(u),.31*Math.cos(1.65*u),.107)
      this.hint='Sigue la luz hasta completar el anillo.'
      a.fill=dwell(!!near(a,r*1.2),1.7+n*.34,.11)
      if(a.fill===1)this.hit('ring',a)
    }else if(kind==='rune'){
      if(!this.targets.length)for(let j=0;j<3;j++)this.spawn('rune',(j-1)*.428,j===1?.2:-.04,.117,j)
      const sequence=seq[n],beat=this.assisted?.98:.73
      const pos=(this.age-.43)/beat
      const demo=pos<sequence.length
      this.hint=demo?'Observa el orden de las luces.':'Repite el orden  ·  '+this.step+' / '+sequence.length
      this.flash=demo&&pos>=0&&pos%1<.76?sequence[Math.floor(pos)]:-1
      if(this.flash!==this.shown&&this.flash!==-1)this.cue('show',this.targets[this.flash],this.flash)
      this.shown=this.flash
      if(this.lastRune!==-1&&!near(this.targets[this.lastRune]))this.lastRune=-1
      for(const a of this.targets){
        a.hot=this.flash===a.id
        const chosen=!demo&&this.lock<=0&&a.id!==this.lastRune&&near(a)
        a.fill=clamp(a.fill+dt*(chosen?3.2:-9))
        if(a.fill>=1){
          if(a.id===sequence[this.step]){
            this.cue('show',a,a.id)
            this.step++
            this.lastRune=a.id
            a.fill=0
            this.lock=.26
            if(this.step===sequence.length)this.hit('ring',a)
          }else{
            this.cue('wrong',a)
            this.combo=0
            this.reset(.7)
          }
          break
        }
      }
    }else if(kind==='relay'){
      if(!this.targets.length)for(const side of [-1,1])this.spawn(kind,side*(.29+.066*n),.02+side*.21*Math.sin(n*2),.105)
      this.hint='Carga ambos aros a la vez o uno tras otro antes de que se apaguen.'
      for(const a of this.targets){
        const was=a.fill
        a.fill=clamp(a.fill+dt*(near(a)?1.85:-.23-.07*n))
        if(was<1&&a.fill===1)this.cue('ring',a)
        if(a.fill===1)a.depth=1
        if(a.fill===0)a.depth=0
        a.hot=!!a.depth
      }
      if(this.targets.every(a=>a.hot))this.hit('wave',this.targets[0])
    }else if(kind==='thread'){
      if(!this.route.length){
        this.route=Array.from({length:5+n},(_,i)=>({x:(n===1?-1:1)*(.94*i/(4+n)-.47),y:.28*Math.sin(i*(1.37+.42*n)+n)+.03}))
        this.spawn(kind,this.route[0].x,this.route[0].y,.087)
      }
      const a=this.targets[0],b=this.route[this.step]
      this.hint=this.step?'Sigue la línea hasta el siguiente nodo.':'Toca la primera luz para dibujar la ruta.'
      a.x=b.x;a.y=b.y
      a.fill=dwell(!!near(a,r*.82),.14)
      if(a.fill===1){
        this.cue('show',a,this.step%3)
        this.hold=0
        if(++this.step>=this.route.length)this.hit('ring',a)
      }
    }else if(kind==='sling'){
      const side=n===1?-1:1
      const start={x:-.24*side,y:-.14}
      const a=this.targets[0]??this.spawn(kind,start.x,start.y,.105)
      this.goal={x:.37*side,y:[-.16,.065,.28][n]}
      const h=this.grabbed?hands.find(hand=>hand.side===this.grabbed):near(a,r*1.24)
      if(!this.step&&!this.grabbed&&h?.grip){this.grabbed=h.side;this.cue('grab',a)}
      if(this.step){
        const old={...a}
        this.velocity.y-=1.26*dt
        a.x+=this.velocity.x*dt;a.y+=this.velocity.y*dt
        this.hint='Celda en vuelo'
        if(sweep(old,a,this.goal)<r*1.24)this.hit('wave',this.goal)
        else if(Math.abs(a.x)>1||a.y<-.93||a.y>1.1){this.cue('wrong',a);this.reset(.38)}
      }else if(this.grabbed&&!h){
        this.release+=dt
        if(this.release>.3)this.reset(.15)
      }else if(this.grabbed&&h){
        this.release=0
        const dx=start.x-h.x,dy=start.y-h.y,length=Math.hypot(dx*1.6,dy)
        const scale=Math.min(1,.36/(length||1))
        if(h.grip){
          a.x=start.x-dx*scale;a.y=start.y-dy*scale
          a.fill=clamp(length/.19)
          const v=1.75/Math.max(.14,length)
          this.velocity={x:dx*v,y:dy*v}
          this.route=Array.from({length:22},(_,j)=>{
            const t=(j+1)*.047
            return {x:a.x+t*this.velocity.x,y:a.y+t*this.velocity.y-.63*t*t}
          })
          this.hint='Tira hacia atrás hasta que la curva cruce el aro. Suelta para lanzar.'
        }else if(a.fill>.65){
          this.grabbed=0;this.step=1;this.route=[]
          this.cue('swing',a)
        }else{this.reset(.15)}
      }else this.hint=cam?'Haz una pinza sobre la celda y tira hacia atrás.':'Arrastra la celda hacia atrás para apuntar.'
    }else if(kind==='choice'){
      if(!this.targets.length)for(const side of [-1,1])this.spawn(kind,.38*side,-.01,.134,side)
      if(this.reserves===7&&this.targets.length===2)this.spawn('choice',0,.27,.123,2)
      this.hint=(cam?'Cierra la mano':'Mantén pulsado')+' para elegir     ◀  Reactivar a Nim     ·     Encender el faro  ▶'
      if(this.reserves===7)this.hint='Elige y mantén cerrado     ◀  Nim     ·     Ambos  ◆     ·     Faro  ▶'
      for(const a of this.targets){
        a.fill=clamp(a.fill+dt*(near(a,r*1.45)?.grip?.68:-1.24))
        if(a.fill>=1){this.ending=a.id===2?2:a.id<0?0:1;this.hit('wave',a);break}
      }
    }else if(kind==='shard'){
      const a=this.targets[0]??this.spawn(kind,x,y,.132)
      this.goal={x:-x,y:-y+.08}
      const h=this.grabbed?hands.find(h=>h.side===this.grabbed):near(a,r*1.2)
      if(!this.grabbed&&h?.grip){
        this.grabbed=h.side
        this.cue('grab',a)
      }
      if(this.grabbed){
        this.hint=cam?'Llévalo al aro dorado sin abrir la mano.':'Arrastra el cristal al aro dorado.'
        if(h){
          for(const axis of ['x','y'] as const){
            const v=this.velocity[axis]
            this.velocity[axis]=(v+dt*235*(h[axis]-a[axis]))/(1+dt*21)
            a[axis]+=dt*this.velocity[axis]
          }
          if(dist(a,this.goal)<r){this.hit('wave',a);return}
        }
        this.release=h?.grip?0:this.release+dt
        if(this.release>.25){this.grabbed=0;this.release=0;this.cue('wrong',a)}
      }else this.hint=cam?'Junta pulgar e índice sobre el cristal.':'Mantén presionado el botón sobre el cristal.'
    }else if(kind==='pulse'||kind==='bolt'){
      const pulse=kind==='pulse'
      const limit=pulse?4.4-n*.43:this.guard?2.6-n*.09:this.boss?1.92-n*.13:3.05-n*.22
      const f=clamp(t/limit)
      const a=one(x,y,.06+.09*f)
      a.depth=f
      if(a.id===0){a.id=1;this.cue('launch',a)}
      if(pulse){
        const h=this.grabbed?hands.find(h=>h.side===this.grabbed):near(a,r*1.26)
        if(h?.grip&&dist(h,a)<r*1.26){this.primed=true;this.grabbed=h.side}
        this.hint=this.primed?(cam?'¡Abre la mano sobre la esfera!':'¡Suelta sobre la esfera!'):(cam?'Cierra la mano sobre la esfera roja.':'Pulsa sobre la esfera roja y suelta.')
        a.fill=this.primed?1:f
        if(this.primed&&h?.open&&dist(h,a)<r*1.55){this.hit('wave',a);return}
      }else{
        this.hint='Intercepta el pulso con el filo.'
        a.fill=dwell(f>.24&&path.some(p=>dist(p,a)<r*1.12),.16)
        if(a.fill===1){this.hit('parry',a);return}
      }
      if(f>=1)this.miss(a)
    }else if(kind==='hilt'){
      const a=one(0,.03*Math.sin(t*2),.17)
      const h=near(a,r*1.58)
      this.hint=cam?'Cierra la mano sobre la empuñadura.':'Mantén pulsado sobre la empuñadura.'
      a.fill=dwell(!!h?.grip,.68)
      if(a.fill===1&&h){this.dominant=h.side;this.hit('ignite',a)}
    }else if(kind==='tempo'){
      const duration=3.38-n*.34
      const f=t/duration
      const a=one(x,y,.108)
      a.hot=f>.64&&f<1
      a.depth=f
      a.fill=1-f
      this.hint=a.hot?'¡Ahora! Toca la luz con el filo.':'Espera el destello dorado sin tocar el aro.'
      if(a.hot&&a.id===0){a.id=1;this.cue('show',a,n%3)}
      if(f>1)this.miss(a)
      else if(f>.25&&path.some((p,i)=>sweep(old[i],p,a)<r*.83)){
        if(a.hot)this.hit('parry',a);else this.miss(a)
      }
    }else if(kind==='protect'){
      const f=t/(5.5-.46*n),u=t*(.55+.12*n)+n+this.wave*2.4
      const a=one(.39*Math.cos(u),.24*Math.sin(u*1.65),.102)
      const b=this.targets[1]??this.spawn('cargo',0,0,.113,1)
      b.x=-a.x;b.y=-a.y+.055
      if(dist(a,b)<.48)b.x=a.x+(a.x<0?.34:-.34)
      a.fill=1-f
      this.hint='Corta el ámbar. Evita rozar la cápsula azul al mover el filo.'
      const crosses=(q:Point,rad:number)=>path.some((p,i)=>speed(i)>(this.assisted?.4:.76)&&sweep(old[i],p,q)<rad)
      if(f>1)this.miss(a)
      else if(t>.29&&crosses(b,.13))this.miss(b)
      else if(t>.29&&crosses(a,r))this.hit('cut',a)
    }else if(kind==='slice'){
      const boss=this.boss
      const limit=boss?2.9-(n-4)*.13:this.guard?3.23-.16*n:5.1-.35*n
      const f=t/limit
      const a=one(x+.13*Math.sin(t*(boss?2.5:1.7)),y+.11*Math.cos(t*2.5),.114)
      a.fill=1-f
      this.hint=cam?'Cruza el cristal con un movimiento rápido.':'Desliza el filo rápido a través del cristal.'
      if(path.some((p,i)=>speed(i)>(this.assisted?.4:.82)&&sweep(old[i],p,a)<r*1.03))this.hit('cut',a)
      else if(f>1)this.miss(a)
    }else if(kind==='core'){
      restoreEye(this,hands,dt)
    }
  }
}
