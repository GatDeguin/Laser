export const extraLines={
  awake:['Nim','¿Guardia? ¿Puedes oírme? ¡Mira, se mueve!'],
  salute:['Ona','¡Hasta el próximo turno!'],
  ticket:['Teo','Esta vez vienes con nosotros.'],
  helio:['Helio','Cuarenta y dos pasajeros. Vía libre. Gracias, pequeño.'],
  core:['Nim','Ahí está su ojo. Abre los tres seguros.'],
  salt:['Lía','Ya cede la coraza. ¡Rompe la sal!'],
  reserve:['Nim','Al terminar, atrapa la reserva verde.'],
  arrival:['Lía','Ona te espera abajo. El tren se acerca al andén tres.'],
  reply:['Ona','Escucha. El primer coche está devolviendo la canción.'],
  mail:['Sae','Extiende una palma para recibir al mensajero.'],
  guard:['Nim','El andén está a salvo.'],
  stereo:['Nim','¿Me oyes bien? Soy Nim. Estoy aquí, a tu lado.'],
  assist:['Nim','Despacio. Suelta la pieza y volvamos a intentarlo.'],
  mended:['Nim','Como nueva.'],
  drawer:['Lía','La caja se abre. Ahí está su ala.']
} as const

export function actorName(s:string){
  return s.includes('Sae')&&s!=='Sae'?'Madre de Sae':s.split(' ·')[0]
}
export function lineId(who:string,words:string){
  const line=actorName(who)+'|'+words.trim()
  let h=2166136261
  for(let i=0;i<line.length;i++)h=Math.imul(h^line.charCodeAt(i),16777619)
  return (h>>>0).toString(36)
}
