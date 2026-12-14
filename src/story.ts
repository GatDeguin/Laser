import {arrivalStart,platform,trials,migrateProgress,clamp,type Game} from './game.ts'
import {gardenStart,gardenTrials} from './garden.ts'
import {archiveTrial} from './archive.ts'
import {arrivalTrials} from './arrival.ts'
import {expedition} from './expedition.ts'

// Save file IDs belong to the original activities. Only this itinerary defines
// chronology. The endless watch (20) and Helio rehearsal never advance it.
const ids=(start:number,n:number)=>Array.from({length:n},(_,i)=>start+i)
export const route=[
  -1,...ids(0,6),...ids(gardenStart,gardenTrials.length),
  ...ids(6,trials.length-6),...ids(arrivalStart,arrivalTrials.length),...ids(platform,expedition.length)
]
export const credits=route.length
export function stopName(level:number){
  if(level===undefined)return 'Cartas a casa'
  if(level<0)return level===-1?archiveTrial[0]:gardenTrials[level-gardenStart][0]
  if(level>=arrivalStart)return arrivalTrials[level-arrivalStart][0]
  if(level>=platform)return expedition[level-platform][0]
  return trials[level][0]
}
export function actName(level:number){
  if(level===undefined)return 'Final'
  if(level===-1)return 'Prólogo'
  if(level>=platform)return level>=arrivalStart?'VI · El billete de Teo':'Epílogo · Línea fantasma'
  if(level<0)return 'II · El jardín de Ona'
  if(level<6)return 'I · La llamada'
  if(level<10)return 'III · Bajo la sal'
  if(level<17)return 'IV · El eclipse'
  return 'V · El último sol'
}
export function chapterName(i:number){return actName(route[i])+'   /   '+stopName(route[i])}
export function newRun(){
  return {cursor:0,points:0,partPoints:0,best:0,choice:0,cells:0,complete:false,dubbed:false,seen:-1,started:false}
}
export function initialProgress(){
  return {
    revision:5,story:newRun(),storyBest:0,
    arrivalRoute:0,arrivalScore:0,arrivalRecord:0,arrivalDone:false,lastEnding:0,
    petals:0,gardenScores:[] as number[],gardenScore:0,gardenBest:0,bruma:false,
    route:0,post:[] as number[],postScore:0,mail:false,postBest:0,
    echoes:0,restored:false,reserves:0,finals:0,watchScore:0,continueScore:0,
    unlocked:0,cleared:0,record:0,highs:[] as number[]
  }
}
type Save=ReturnType<typeof initialProgress>
const count=(x:number,max:number)=>clamp(Math.floor(Number(x)||0),0,max)
export function restoreProgress(old:Partial<Save>){
  const data={...initialProgress(),...migrateProgress(old),revision:5}
  const run=data.story=newRun()
  if((old.revision??0)>=5&&old.story){
    Object.assign(run,old.story)
    run.cursor=count(run.cursor,credits)
    run.complete=run.cursor===credits&&!!run.complete
    run.cells=count(run.cells,7)
    run.choice=count(run.choice,2)
    return data
  }
  // An early look at the epilogue used to be possible on a fresh save.
  // Only attach those records once the player actually crossed the bridge.
  const unlocked=count(data.unlocked,trials.length-1)
  const rescued=!!data.finals||data.cleared>=trials.length
  run.cells=count(data.reserves,7)
  run.choice=count(data.lastEnding,2)
  if(rescued){
    run.cursor=data.arrivalDone?
      data.mail?credits:route.indexOf(platform+count(data.route,expedition.length-1)):
      route.indexOf(arrivalStart+count(data.arrivalRoute,arrivalTrials.length-1))
    run.partPoints=data.arrivalDone?data.mail?data.postBest:data.postScore:data.arrivalScore
    run.points=(data.record||data.continueScore||0)+(data.arrivalDone?data.arrivalRecord:data.arrivalScore)
    if(data.arrivalDone)run.points+=data.mail?data.postBest:data.postScore
    // Even an old 100% save still has the new closing scene to watch.
  }else if(unlocked===6&&!data.bruma){
    run.cursor=route.indexOf(gardenStart+count(data.petals,3))
    run.partPoints=data.gardenScore
    run.points=data.continueScore+data.gardenScore
  }else if(unlocked||data.restored){
    run.cursor=route.indexOf(unlocked)
    run.points=data.continueScore
  }
  run.started=run.cursor>0
  return data
}
export function resumeStory(game:Game,run:Save['story']){
  if([gardenStart,arrivalStart,platform].includes(route[run.cursor]))run.partPoints=0
  game.story=true
  game.rehearsal=-1
  game.reserves=run.cells
  game.ending=run.choice
  game.restored=run.cursor>0
  game.bruma=run.cursor>=route.indexOf(6)
  game.souvenir=run.cursor===credits
  game.best=run.best
  game.start(route[run.cursor]??route[credits-1],run.points)
}
export function checkpoint(run:Save['story'],game:Game){
  if(!game.story||game.guard||game.practice)return
  const i=route.indexOf(game.level)
  if(i<0||i+1<run.cursor||i>run.cursor)return
  run.cursor=i+1
  if(game.garden||game.aboard||game.landing)run.partPoints+=game.score-run.points
  run.points=game.score
  run.best=Math.max(run.best,game.best)
  run.cells=game.reserves
  if(game.kind==='choice')run.choice=game.ending
}

// Between interactions the crew reports the change the player just made.
const replies:Record<number,[string,string]>={
  0:['Ona','Hace años que no oía zumbar esa mesa.'],
  1:['Nim','Ahí, entre los tres coches. ¿Ves la luz que se mueve?'],
  2:['Lía','…tres… aquí cabina… ¿me reciben?'],
  3:['Nim','¡La oigo! Te paso la cabina.'],
  4:['Lía','Ya tengo corriente. ¿Por qué se inclina el suelo?'],
  5:['Ona','Ahí está su ventana. ¿Por qué no me oye?'],
  [-5]:['Ona','Todavía están vivas. Acerca el agua.'],
  [-4]:['Ona','Quieto… ahí, en la flor del centro.'],
  [-3]:['Nim','Bruma llevará nuestra luz hasta su ventana.'],
  6:['Lía','Tres motores. Nos falta una vía para salir.'],
  7:['Lía','El túnel está libre. Pero alguien bloquea el cambio.'],
  8:['Nim','Ese ruido… Está granizando sal.'],
  9:['Lía','Todos a cubierto. ¡Ona, baja las mamparas!'],
  10:['Nim','El escudo aguanta. Ya puedes soltarlo.'],
  11:['Lía','Veo el reflejo del filo desde aquí.'],
  12:['Lía','La aguja gira. Ya tenemos el túnel delante.'],
  13:['Nim','Espera. Escucha lo que sale del túnel.'],
  14:['Nim','Me reconoce. Pero aún tiene la mirada perdida.'],
  15:['Lía','Los enganches se han soltado. Nos separamos.'],
  16:['Ona','Te espero en la terraza. Trae los seguros.'],
  17:['Nim','El tren está entero. Solo queda el freno de Helio.'],
  [arrivalStart]:['Ona','¡Teo! Estoy aquí, detrás de la puerta.'],
  [arrivalStart+1]:['Teo','¡Mamá! Sabía que ibas a escucharme.'],
  [platform]:['Sae','Yo era más bajo que esa palanca la última vez.'],
  [platform+1]:['Sae','Al otro lado de esa montaña estaba mi casa.'],
  [platform+2]:['Sae','¿Has oído eso? Hay alguien en la línea.'],
  [platform+3]:['Sae','Llevo cuarenta años esperando esa llamada.']
}
export function response(game:Game){
  if(game.kind==='choice')return [
    ['Nim','¡Veo la cantina! Lía, sigue sus ventanas.'],
    ['Ona','Yo cuidaré de Nim. Lía, sigue el faro.'],
    ['Nim','¡El faro! Y mira, Teo nos ha guardado un asiento.']
  ][game.ending]
  return replies[game.level]
}
