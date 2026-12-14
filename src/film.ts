import {Game,arrivalStart,platform,blank,clamp} from './game.ts'
import {gardenStart} from './garden.ts'

export const sets={
  alarm:8,promise:18,memory:arrivalStart+2,bridge:5,broken:-1,table:0,ona:-5,petals:-5,answer:5,storm:9,
  guard:18,transfer:19,station:arrivalStart,family:arrivalStart+2,
  radio:platform,letters:platform+4,home:0,wing:0,sky:5
} as const
type Shot=keyof typeof sets
export type Beat=[Shot,number,string,string]
export type Reel={place:string,shots:Beat[]}

export function screenplay(level:number|undefined,choice:number,cells:number):Reel|undefined{
  switch(level){
    case -1:return {place:'Orun   /   Viaducto del Ocaso',shots:[
      ['bridge',5.8,'Lía · Maquinista','Andén tres, ¿me reciben? El centinela ha activado el freno. ¡Estamos en mitad del puente!'],
      ['table',6.2,'Ona','Guardia, ven. Cuando convertí esta sala en cantina, dejé los mandos debajo de la mesa.'],
      ['broken',5.2,'Ona','¡Nim! ¿Qué te pasó en el ala? Guardia, abre el taller. Él conoce todos los mandos.']
    ]}
    case 5:return {place:'Terraza   /   Vía 03',shots:[
      ['alarm',4.3,'Helio','Obstáculo en la vía. No veo el puente. Freno de emergencia.'],
      ['bridge',5.6,'Lía','¡Se están levantando los raíles! Sal a la terraza. Busca el contrapeso manual.']
    ]}
    case gardenStart:return {place:'Cantina del Ocaso   /   Mesa de señales',shots:[
      ['ona',5.7,'Ona','Teo no contesta. De pequeño se escondía entre las mesas. Yo tocaba seis notas…'],
      ['petals',5.5,'Ona','…y él repetía la última dos veces. Si encendemos las flores, podrá verlas desde el tren.']
    ]}
    case 6:return {place:'Viaducto   /   Coche 01',shots:[
      ['answer',5.5,'Ona','Un destello… dos. ¡Es él! Te oigo, Teo. Vamos a traerte a casa.'],
      ['table',5.4,'Nim','Los motores se apagaron con el frenazo. Mira, cada luz en la mesa es un coche.']
    ]}
    case 9:return {place:'Frente de tormenta   /   Viaducto',shots:[
      ['storm',5.8,'Lía','Esa sal que cegó a Helio está cayendo sobre nosotros. ¡Los cristales atraviesan el techo!']
    ]}
    case 11:return {place:'Sala de señales   /   Archivo de la guardia',shots:[
      ['wing',6,'Nim','¿Ves la muesca en mi ala nueva? Lía cortó ese raíl de la vía de ceniza con el filo de la guardia.'],
      ['table',4.9,'Nim','Ahora lo necesitas tú. Hay que abrirle paso a Lía antes de que ceda el puente.']
    ]}
    case 18:return {place:'El último sol   /   Enlace con Helio',shots:[
      ['guard',5.7,'Nim','Cuando aprendí a volar, Helio dejaba una luz encendida para que encontrara el camino.'],
      ['promise',3.6,'Helio','¿Nim? Hace tanto que no oigo tus alas…'],
      ['wing',5.1,'Nim','Esta vez te guío yo. Acerca el enlace. Con mi carga podrá abrir el ojo.']
    ]}
    case 19:return {place:'Sala de señales   /   Energía de reserva',shots:[
      ['transfer',5.6,'Lía',cells===7?'Nim se apagó. Tus tres reservas alcanzan para los dos. Busca la luz verde.':'Nim se apagó. Sin faro tendré que guiarme por las ventanas de la cantina. Tú decides.']
    ]}
    case arrivalStart:return {place:'Debajo de la cantina   /   Andén 03',shots:[
      ['station',6.3,'Lía',[
        'Veo las luces de la cantina. ¡Nim, sigues ahí! Entramos al andén por el túnel sur.',
        'El faro nos ha traído a salvo. Ona, guarda a Nim en el taller. Le buscaré otra batería.',
        'Faro encendido. Nim en vuelo. Y un niño agitando un billete en el primer coche.'
      ][choice]]
    ]}
    case platform:return {place:'Andén 03   /   Tres días después',shots:[
      ['memory',4.3,'Ona','Teo lleva tres días en la ventana. Hoy quiere despedir tu tren.'],
      ['family',5.3,'Teo',choice===1?'La batería de Lía funcionó. ¡Nim ya vuela! Dile que su asiento está junto al mío.':'¡Mira tu billete! El dibujo de atrás es de Nim. Las dos rayitas son sus alas.'],
      ['wing',6,'Nim','Mi ala de repuesto está cantando. ¡Es la vía de ceniza! Volvió la corriente cuando abrimos el desvío.'],
      ['radio',6.3,'Sae','Esa es la llamada del correo. Mi madre se quedó a despachar el último tren del valle. ¿Vienes conmigo?']
    ]}
    case undefined:return {place:'La vía de ceniza   /   Última entrega',shots:[
      ['letters',6.1,'Carta para Sae','Cuando evacuamos el valle, te subí al último tren. A ti te di mi asiento. A este pájaro, mi voz.'],
      ['home',6.3,'Madre de Sae','Si vuelven las luces, búscame en el andén tres. Seguiré guardándote un sitio junto a la ventana.'],
      ['sky',6.1,'Sae','Ona, deja la mesa puesta. Hoy por fin tengo una carta que contestar.']
    ]}
  }
}
let serial=-1000
// A separate cast keeps impacts, timers, checkpoints and input out of the film.
export class Film{
  cast=new Game()
  hands=[blank(-1),blank(1)]
  index=-1
  clock=0
  cued=false
  duration=0
  offset={x:0,y:0,z:0}
  get braking(){return this.shot==='bridge'&&this.reel.shots[1]?.[0]==='table'}
  get speed(){return this.braking?1-clamp(this.clock/3.21):0}
  reel:Reel
  choice:number
  constructor(reel:Reel,choice:number){
    this.reel=reel
    this.choice=choice
    this.next()
  }
  get beat(){return this.reel.shots[this.index]}
  get shot(){return this.beat[0]}
  get u(){return clamp(this.clock/this.duration)}
  next(){
    if(this.index+1>=this.reel.shots.length)return false
    this.index++
    this.clock=0
    this.cued=false
    this.duration=this.beat[1]
    const cast=this.cast
    const dispatch=this.reel.shots.some(([shot])=>shot==='guard')||this.reel.shots[0][0]==='wing'
    cast.start(dispatch&&(this.shot==='wing'||this.shot==='table')?10:sets[this.shot])
    cast.run=serial--
    cast.story=true
    cast.restored=this.shot!=='broken'
    cast.souvenir=this.shot==='home'
    cast.ending=this.choice
    if(this.shot==='family'||this.shot==='letters'||this.shot==='memory'){
      cast.state='won'
      cast.progress=cast.trial[2]
    }
    if(this.shot==='broken')cast.workshop.step=3
    return true
  }
  pose(){
    this.cast.since=this.shot==='family'?3.4+this.clock:this.shot==='memory'?Math.min(3,this.clock*.67):this.shot==='radio'?this.u*4.6:this.clock
    if(this.shot==='broken')this.cast.workshop.time=this.clock
  }
}
