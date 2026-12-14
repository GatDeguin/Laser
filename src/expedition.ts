import type {Game,Hand,Point} from './game.ts'

// Separate save track. The old story and the endless guard retain their level IDs.
export const expedition=[
  ['La vía de ceniza','Mueve la palanca azul hasta cada marca dorada.',3,'Motores en marcha.','throttle','Soy Sae, el último cartero del valle. Despacio con esa palanca. Hace cuarenta años que nadie pasa por aquí.'],
  ['El desfiladero','Guía la cabina por las seis puertas verdes.',6,'Al otro lado del cañón.','switch','Las puertas rojas están selladas. Mueve una mano a izquierda, centro o derecha para cambiar de vía.'],
  ['La falla','Libera los cristales que caen sobre la vía.',6,'Paso abierto.','ice','¡La montaña está cediendo! Carga el Velo y abre la mano sobre cada bloque para deshacerlo.'],
  ['A oscuras','Conecta cada cable con su terminal dorado.',4,'Señal recuperada.','wire','Perdimos la luz. Ese silbido es la respuesta del correo. Conecta los cables sin tocar el arco rojo.'],
  ['Cartas a casa','Frena al pasar cada baliza por la zona dorada.',4,'El correo ha llegado.','dock','Reconozco la voz de mi madre. Dejó estas cartas cuando evacuamos el valle. Acércanos despacio.']
] as const
export const paths=[-1,1,0,-1,0,1]
export const notches=[-.04,.228,.473]
export const lanes=.445
export const icePath=[[-.35,.27],[.37,.13],[-.08,.34],[.28,-.13],[-.45,-.07],[.11,.24]]
export const stops=[.54,.68,.41,.58]
export const plugs=[[-.43,-.19,.40,.25],[.43,-.22,-.42,.29],[-.46,.27,.41,-.21],[.44,.22,-.42,-.27]]
const cap=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
const distance=(p:Point,q:Point)=>Math.hypot((p.x-q.x)*1.6,p.y-q.y)
export function electrics(n:number,t:number){
  return {x:.074*Math.sin(t*1.57),y:.17*Math.sin(n+t*(1.21+n*.21))}
}
export function dockWindow(g:Game){
  return .135-g.progress*.014+(g.mode==='camera'?.052:0)+(g.assisted?.047:0)
}
export function runExpress(g:Game,dt:number,t:number,hands:Hand[],h:Hand){
  const n=g.progress,cam=g.mode==='camera'
  const r=(cam?.277:.202)*(g.assisted?1.26:1)
  const target=(p:Point)=>g.targets[0]??g.spawn(g.kind,p.x,p.y,.106)
  const press=(p:Point)=>hands.find(hand=>hand.grip&&distance(hand,p)<r)
  const locate=(p:Point)=>{
    if(!g.grabbed){
      const pick=press(p)
      if(pick){g.grabbed=pick.side;g.cue('grab',p)}
    }
    const active=hands.find(k=>k.side===g.grabbed&&k.grip)
    if(active)g.release=0
    else if(g.grabbed&&(g.release+=dt)>.26){g.grabbed=0;g.release=0}
    return active
  }
  if(g.kind==='throttle'){
    const a=target({x:0,y:n?notches[n-1]:-.37}),y=notches[n]
    const handle=locate(a)
    if(handle)a.y=cap(handle.y,-.385,.492)
    g.drive=cap((a.y+.37)/.84)
    const aligned=Math.abs(a.y-y)<(cam?.11:.076)*(g.assisted?1.36:1)
    a.fill=cap(a.fill+dt*(aligned?1.97:-.92))
    g.hint=aligned?'Mantén la palanca en la franja dorada.':g.grabbed?'Desliza la palanca hasta la marca dorada.':cam?'Haz una pinza sobre el mando azul.':'Arrastra el mando azul hacia la luz dorada.'
    if(a.fill===1){g.drive=(y+.37)/.84;g.hit('chime',a)}
  }else if(g.kind==='switch'){
    const a=target({x:paths[n]*lanes,y:.06})
    const dest=cap(h.x/lanes,-1,1)
    g.track+=cap(dest-g.track,-dt*2.6,dt*2.6)
    const elapsed=t/(3.88-.29*n)
    a.depth=cap(elapsed)
    a.hot=Math.abs(g.track-paths[n])<(cam?.48:.41)
    g.drive=.82+.055*n
    g.hint=a.hot?'Mantén el rumbo hasta cruzar la puerta.':paths[n]<0?'Pasa a la vía izquierda.':paths[n]>0?'Pasa a la vía derecha.':'Vuelve a la vía central.'
    if(elapsed>=1){
      if(a.hot){g.hit('rail',a);g.hint='Vía libre.'}
      else g.miss({x:g.track*lanes,y:0})
    }
  }else if(g.kind==='ice'){
    const [x,y]=icePath[n],a=target({x,y})
    a.depth=cap(t/(4.35-.28*n))
    a.x=x+.05*Math.sin(t*1.65)
    a.y=y+.33*(1-a.depth)**2
    const grasp=press(a)
    if(!g.primed&&grasp){g.grabbed=grasp.side;g.primed=true;g.cue('grab',a)}
    const held=hands.find(k=>k.side===g.grabbed)
    const close=held&&distance(a,held)<r*1.52
    if(g.primed&&close&&held.grip)a.fill=cap(a.fill+dt*(cam?3.8:3.19))
    else if(g.primed&&close&&held.open&&a.fill>=.86){g.hit('splinter',a);g.hint='Cristal disuelto.';return}
    else if(g.primed&&(!close||held.open)){g.primed=false;g.grabbed=0;a.fill=0}
    g.hint=a.fill>=.86?(cam?'¡Abre la palma!':'¡Suelta ahora!'):g.primed?'Carga el Velo hasta que brille.':cam?'Cierra el puño sobre el cristal.':'Mantén pulsado el cristal hasta cargarlo.'
    if(a.depth===1)g.miss(a)
  }else if(g.kind==='wire'){
    const [x,y,dx,dy]=plugs[n]
    const a=target({x,y}),socket={x:dx,y:dy},hazard=electrics(n,t)
    g.route=[socket,hazard]
    const hand=locate(a)
    if(hand){
      const d=Math.hypot(hand.x-a.x,hand.y-a.y)
      const k=Math.min(1,dt*1.08/(d||1))
      a.x+=k*(hand.x-a.x);a.y+=k*(hand.y-a.y)
      if(distance(a,hazard)<(g.assisted?.119:.17)){
        g.miss(hazard);return
      }
    }else if(!g.grabbed){
      a.x+=(x-a.x)*(1-Math.exp(-dt*6))
      a.y+=(y-a.y)*(1-Math.exp(-dt*6))
    }
    a.fill=cap(a.fill+dt*(hand&&distance(a,socket)<r?3.8:-4))
    g.hint=g.grabbed?'Rodea la descarga roja con la punta y conecta el cable.':cam?'Junta los dedos sobre el conector azul.':'Arrastra la punta azul hasta la toma dorada.'
    if(a.fill===1)g.hit('link',socket)
  }else if(g.kind==='dock'){
    const a=target({x:0,y:-.39})
    const f=t/(3.74-.28*n)
    a.depth=cap(f)
    a.x=(a.depth-.5)*.99
    a.hot=Math.abs(f-stops[n])<dockWindow(g)
    if(a.hot&&a.id===0){a.id=1;g.cue('show',a,n%3)}
    g.drive=1-n*.24
    const braking=hands.some(k=>k.grip)
    if(!braking)g.primed=true
    g.hint=!g.primed&&braking?(cam?'Abre la mano para soltar el freno.':'Suelta el freno.'):a.hot?(cam?'¡Cierra el puño ahora!':'¡Pulsa ahora!'):'Espera a que la luz azul entre en la zona dorada.'
    if(g.primed&&braking){
      if(a.hot){g.drive=Math.max(.01,.76-n*.24);g.hit('brake',a);g.hint='Velocidad reducida. Suelta el freno.'}
      else g.miss(a)
    }else if(f>stops[n]+dockWindow(g))g.miss(a)
  }
}
