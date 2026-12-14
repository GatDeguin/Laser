import {arrivalStart,clamp,platform,terraceLevels,trials,type Game} from './game.ts'

// The guard and the optional stories have their own place in the timeline.
// A direct chapter load must show exactly the same location as a continuous run.
export function locationName(level:number){
  if(level<-1)return 'El jardín de Ona'
  if(level===-1)return 'Taller del Ocaso'
  if(level>=arrivalStart)return 'Andén 03'
  if(level>=platform)return 'Cabina de correo'
  if(level===trials.length)return 'Terraza de guardia'
  if(terraceLevels.includes(level))return 'Terraza del viaducto'
  return level>=10?'Sala de señales':'Cantina del Ocaso'
}
export function briefing(level:number){
  if(level===0)return 'Es tu primer turno de guardia en el andén 03. Ona convirtió la sala de señales en una cantina y conservó el mando manual bajo las tazas. El último tren acaba de quedar varado frente a la ventana.'
  if(level===-1)return 'Tu primer turno de guardia empieza en el taller de la cantina. Nim se ha roto un ala al traer el aviso del puente.'
  if(level===trials.length)return 'Otra noche, en la terraza del andén 03. Resiste las oleadas. Cada ronda sube la velocidad y recuperas una vida.'
  if(level<0||level>=platform)return ''
  if(terraceLevels.includes(level))return 'La baranda de la terraza tiene controles que necesitan una vista directa del puente.'
  if(level>=10)return 'Las mamparas aíslan la mesa. El Velo transmite tus movimientos a los mecanismos de la vía.'
  return 'Desde la mesa de Ona controlas las vías del tren detenido en el puente.'
}
export function dispatchSign(g?:Game){
  if(!g||g.archive)return 'OCASO'
  if(g.guard)return 'GUARDIA'
  if(g.garden)return g.kind==='aria'&&g.state==='won'?'RESPUESTA':'COCHE 01'
  if(g.kind==='choice')return g.state==='won'?'VÍA LIBRE':'SALIDA'
  if(g.level===0&&g.state!=='won')return 'OCASO'
  if(g.level<4)return 'SIN ENLACE'
  if(g.level<8)return 'VÍA 03'
  if(g.level<10)return 'ALERTA'
  if(g.level<13)return 'ESCUDO'
  if(g.level<17)return 'DESVÍO'
  return g.state==='won'&&g.boss?'SALIDA':'FRENADO'
}
export function trainOffset(g?:Game){
  // The shadow on the viaduct must stay put too. No drift on chapter jumps.
  if(!g||g.kind!=='choice'||(g.state!=='won'&&g.state!=='finished'))return -.92
  const p=g.state==='finished'?1:clamp((g.since-.48)/6.18)
  return -.92+9.14*p*p*(3-2*p)
}
export function signalStep(g?:Game){
  if(!g||g.archive)return 0
  if(g.garden)return 2
  if(g.guard||g.aboard)return 4
  const cleared=g.level+Number(g.state==='won'||g.state==='finished')
  return cleared>=20?4:cleared>=14?3:cleared>=5?2:cleared>=1?1:0
}
