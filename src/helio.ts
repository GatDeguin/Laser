import {clamp,dist,mix,type Game,type Hand,type Point} from './game.ts'

export const pupil={x:0,y:.058}
export const sunPhases=['La coraza','La sal del eclipse','Los tres seguros','El despertar']
export const sunStep=(n:number)=>n<4?0:n<9?1:n<12?2:3
export const lockAngle=(i:number)=>[Math.PI*.85,Math.PI*.15,-Math.PI*.5][i]
export function lockPosition(i:number,f:number,aspect:number):Point{
  const r=.313+.388*f,angle=lockAngle(i)
  return {x:Math.cos(angle)*r/Math.max(1.3,aspect),y:pupil.y+Math.sin(angle)*r}
}

// The pin slides on a spoke. Releasing early lets the spring return it to
// its detent. Losing one hand cannot hand ownership to the other.
export function restoreEye(g:Game,hands:Hand[],dt:number){
  const i=g.progress-9
  const cam=g.mode==='camera'
  const reach=(cam?.243:.163)*(g.assisted?1.26:1)
  if(i===3){
    const a=g.targets[0]??g.spawn('core',pupil.x,pupil.y,.18)
    const palm=hands.find(h=>h.open&&dist(h,pupil)<reach*1.31)
    g.hold=clamp(g.hold+dt*(palm?.67:-.38))
    a.fill=g.hold
    g.hint=palm?'Helio te está viendo. Mantén la posición.':cam?'Abre la palma frente al ojo de Helio.':'Deja el cursor en el ojo de Helio sin pulsar.'
    if(g.hold===1)g.hit('dawn',pupil)
    return
  }
  const home=lockPosition(i,0,g.aspect)
  const target=g.goal=lockPosition(i,1,g.aspect)
  const a=g.targets[0]??g.spawn('core',home.x,home.y,.106,i)
  const dx=(target.x-home.x)*g.aspect,dy=target.y-home.y
  if(!g.grabbed&&g.strain<.085){
    const owner=hands.find(h=>h.grip&&dist(h,home)<reach)
    if(owner){
      g.grabbed=owner.side
      g.release=0
      g.cue('catch',a)
    }
  }
  const h=hands.find(h=>h.side===g.grabbed)
  let pull=0
  if(h?.grip){
    const x=(h.x-home.x)*g.aspect,y=h.y-home.y
    const travel=Math.sqrt(dx*dx+dy*dy)
    if(Math.abs(dy*x-dx*y)/travel<reach*1.47){
      pull=clamp((dx*x+dy*y)/(travel*travel))
      g.release=0
    }else g.release+=dt
  }else g.release+=dt
  if(g.release>(cam?.18:.055))g.grabbed=0
  else if(g.grabbed&&!h?.grip)pull=g.strain
  const steps=Math.max(1,Math.ceil(dt*120))
  for(let k=0;k<steps;k++){
    g.rates+=((pull-g.strain)*172-g.rates*19)*dt/steps
    g.strain=clamp(g.strain+g.rates*dt/steps)
  }
  a.x=mix(home.x,target.x,g.strain);a.y=mix(home.y,target.y,g.strain)
  a.fill=g.strain
  if(g.grabbed&&g.strain>=(g.assisted?.76:.865)){
    g.hit('unlock',target)
    g.gap=.54
    return
  }
  const direction=['arriba a la izquierda','arriba a la derecha','abajo'][i]
  g.hint=g.grabbed?'Tira hacia '+direction+' hasta el tope dorado.':(cam?'Haz pinza':'Mantén pulsado')+' en el seguro azul y tira hacia '+direction+'.'
}
