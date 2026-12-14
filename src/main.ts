import './style.css'
import './voyage.css'
import {defaultOptions,renderOptions,type Tab} from './options.ts'
import {voiceDuration} from './dubbing.ts'
import {extraLines} from './voicebook.ts'
import {Film,screenplay} from './film.ts'
import {initialProgress,restoreProgress,newRun,credits,route,stopName,chapterName,resumeStory,checkpoint,response} from './story.ts'
import {arrivalTrials} from './arrival.ts'
import {briefing,locationName} from './line.ts'
import {gardenStart,gardenTrials} from './garden.ts'
import {GestureMenu} from './gesture-menu.ts'
import {travel,memories,roomBounds} from './walk.ts'
import {arrivalStart,Game,blank,clamp,mix,trials,acts,platform,endings,terraceLevels,type Mode} from './game.ts'
import {archiveTrial} from './archive.ts'
import {expedition} from './expedition.ts'
import {Sound} from './audio.ts'
import {Tracking,type View} from './tracking.ts'
import type {Renderer} from './render.ts'
const $=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!
const game=new Game(), sound=new Sound()
const dub=sound.dub
const speak=(name:keyof typeof extraLines,pan=0)=>{const [s,text]=extraLines[name];dub.say(s,text,.08,pan)}
const home=$('#home'),panel=$('#overlay'),opts=$('#options'),hud=$('#hud'),app=$('#app')
const scene=$<HTMLCanvasElement>('#scene'),cam=$<HTMLVideoElement>('#cam')
const tracker=new Tracking(cam),gestureMenu=new GestureMenu()
let renderer:Renderer|undefined
let touring=false,dragging=false,yaw=0,pitch=0,px=0,pz=0,mx=0,my=0
const keys=new Set<string>()
const skeleton=document.createElement('canvas')
skeleton.id='handMap'
function preview(){
  const w=cam.videoWidth,h=cam.videoHeight
  if(!w||!h)return
  if(skeleton.width!==w||skeleton.height!==h){skeleton.width=w;skeleton.height=h}
  const c=skeleton.getContext('2d')!
  c.clearRect(0,0,w,h)
  const names:string[]=[]
  tracker.hands.forEach((hand,i)=>{
    if(!hand.active)return
    const p=tracker.points[i],size=w/960
    c.lineCap='round'
    c.lineJoin='round'
    c.beginPath()
    for(const line of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]){
      for(const [n,j] of line.entries()){
        const x=w*p[j].x,y=h*p[j].y
        if(n)c.lineTo(x,y)
        else c.moveTo(x,y)
      }
    }
    c.strokeStyle='#05161bd0';c.lineWidth=7*size;c.stroke()
    c.strokeStyle=hand.grip?'#ffc975':'#63ffea';c.lineWidth=3*size;c.stroke()
    c.fillStyle='#fbf7e9'
    for(const [j,pt] of p.entries()){
      c.beginPath();c.arc(pt.x*w,pt.y*h,size*(j%4?3.5:5.25),0,Math.PI*2)
      c.fill();c.stroke()
    }
    const gesture=hand.grip?(hand.pose!.fold>.5?'Puño':'Pinza'):hand.open?'Palma':'Flexión'
    c.font='600 '+Math.round(26*size)+'px sans-serif'
    const label=(i?'Der.':'Izq.')+' · '+gesture
    names.push(label)
    const width=c.measureText(label).width+24*size
    const x=clamp(p[0].x*w-width/2,0,w-width),y=clamp(p[0].y*h+14*size,0,h-43*size)
    c.fillStyle='#041117e8';c.fillRect(x,y,width,42*size)
    c.fillStyle=c.strokeStyle;c.fillText(label,x+12*size,y+30*size)
  })
  skeleton.ariaLabel=names.join(', ')||'Sin manos visibles'
}
let tourCamera=false,lampOn=false,readingTime=0,walking=0,steering=0
const torchPoint={x:0,y:0}
function toggleBeam(on:boolean){
  lampOn=on
  $('#torch').setAttribute('aria-pressed',String(on))
  sound.tone(on?626:521,on?921:349,.152,.059,'triangle')
}
$('#torch').onclick=()=>toggleBeam(!lampOn)
function keyboardTour(){
  tourCamera=false
  tracker.stop()
  app.classList.remove('handTour')
  $('#tourCam').textContent='Usar cámara'
  toggleBeam(false)
  close()
}
$('#tourCam').onclick=()=>{
  if(tourCamera){keyboardTour();return}
  prepare(false)
}
let nearby=-1,reading=-1,footDistance=0,footSide=1
const inspect=()=>{
  if(nearby<0)return
  reading=reading===nearby?-1:nearby
  if(reading>=0){
    const [,,title,who,line]=memories[reading]
    const gained=!(prefs.echoes&(1<<reading))
    prefs.echoes|=1<<reading
    if(gained){
      save()
      sound.cue({cue:prefs.echoes===31?'chime':'ring',index:reading,x:0,y:0})
    }
    readingTime=Math.max(6.45,voiceDuration(who,line)+.67)
    const count=memories.filter((_,i)=>prefs.echoes&(1<<i)).length
    $('#memory strong').textContent=who+'   /   '+title+'   ·   '+count+' / 5'
    $('#memory p').textContent=line
    dub.say(who,line,.1,clamp((memories[reading][0]-px)*.2,-.65,.65))
    renderer!.set.world.reaction.value=.62
  }
  if(reading<0)dub.stop()
  $('#memory').hidden=reading<0
}
$('#listen').onclick=inspect
$('#eclipse').onclick=()=>{if(renderer){renderer.nightTour=!renderer.nightTour;$('#eclipse').textContent=renderer.nightTour?'Ocaso · T':'Eclipse · T'}}
async function loadScene(r:Renderer){
  const label=$('#loading span')
  const world=r.set.world
  world.onModelProgress=(bytes,total)=>{
    const progress=total?Math.min(100,Math.floor(100*bytes/total))+' %':(bytes/1048576).toFixed(1)+' MB'
    label.textContent=total&&bytes>=total?'Preparando la cantina…':'Cargando Orun · '+progress
  }
  try{
    await Promise.all([world.ready,r.dynamics.ready])
  }finally{
    world.onModelProgress=undefined
    label.textContent='Entrando en Orun'
  }
}
function sceneFailure(e:unknown){
  console.error(e)
  tracker.stop()
  open('webgl','Carga de la escena','No se pudo abrir Orun')
  paragraph('Comprueba la conexión y la aceleración gráfica WebGL 2 en Chrome o Edge.')
  button('Volver a cargar',()=>location.reload(),'play',true)
  button('Volver al menú',leave,'close')
}
async function explore(){
  if(playing||touring)return
  $('#loading').hidden=false
  await new Promise(resolve=>setTimeout(resolve,40))
  try{
    if(!renderer){
      const module=await import('./render.ts')
      renderer=new module.Renderer(scene)
    }
    await loadScene(renderer)
    renderer.weather.thunder=x=>sound.thunder(x)
    renderer.low=prefs.quality==='low'
    renderer.resize()
    px=pz=yaw=pitch=walking=steering=bothTime=0
    toggleBeam(false)
    touring=true
    app.classList.add('playing','touring')
    home.hidden=$('#art').hidden=$('#place').hidden=true
    scene.hidden=$('#tourUI').hidden=false
  }catch(e){
    sceneFailure(e)
  }finally{$('#loading').hidden=true}
}
function walk(dt:number){
  const pressed=(...codes:string[])=>Number(codes.some(code=>keys.has(code)))
  yaw+=(pressed('ArrowLeft')-pressed('ArrowRight'))*dt*1.57
  const hands=tourCamera?tracker.hands:[]
  const driver=hands.find(h=>h.active&&h.grip)
  const command=travel(driver)
  const coeff=1-Math.exp(-dt*13)
  steering=mix(steering,command.turn,coeff)
  walking=mix(walking,command.speed,coeff)
  yaw+=dt*steering*(prefs.reduced?.52:1)
  if(tourCamera){
    const both=hands.every(h=>h.active&&h.open&&h.y>.55)
    bothTime=both?bothTime+dt:0
    if(bothTime>1.2){leave();return}
  }
  const help=tourCamera?bothTime>.25?'Mantén ambas manos arriba para volver al menú.':!hands.some(h=>h.active)?'Muestra una mano':driver?'Abre la mano para detenerte.':'Pinza al centro para avanzar · A un lado para girar · Palma sobre una luz para escuchar':'Arrastra para mirar · WASD para caminar · R para lluvia · H para ocultar'
  if($('#tourText').textContent!==help)$('#tourText').textContent=help
  const v=(pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+walking*(prefs.reduced?.48:.76))*dt*2.9
  const h=(pressed('KeyD')-pressed('KeyA'))*dt*2.9
  const oldX=px,oldZ=pz
  const next=roomBounds(px+h*Math.cos(yaw)-v*Math.sin(yaw),pz+v*Math.cos(yaw)+h*Math.sin(yaw))
  pz=next.z;px=next.x
  const spot=memories.findIndex(([x,z])=>Math.hypot(x-px,z-pz)<1.98)
  if(spot!==nearby){
    nearby=spot
    if(!tourCamera){reading=-1;$('#memory').hidden=true}
    $('#listen').hidden=spot<0
    if(spot>=0)$('#listen').textContent=memories[spot][2]+' · E'
  }
  footDistance+=Math.hypot(px-oldX,pz-oldZ)
  if(footDistance>.984){footDistance-=.984;footSide*=-1;sound.foot(footSide*.28,pz>10)}
  const found=renderer!.tour(px,pz,yaw,pitch,dt,prefs.reduced,{
    view:tourCamera?tracker.view:undefined,hands,light:lampOn,hidden:app.classList.contains('hideUI'),
    collected:prefs.echoes,point:torchPoint,amount:prefs.parallax*(prefs.reduced?.24:.56)
  })
  if(found>=0&&reading!==found){
    const prev=nearby
    nearby=found;inspect();nearby=prev
  }
  if(reading>=0&&(readingTime-=dt)<0){reading=-1;$('#memory').hidden=true}
  const rail=renderer!.set.world.rail.value-px,dz=pz-23.6
  sound.engine({x:rail*Math.cos(yaw)-dz*Math.sin(yaw),y:-1,z:dz*Math.cos(yaw)+rail*Math.sin(yaw)},.19,77+7*Math.cos(rail*.45))
}
for(const [id,code] of Object.entries({lookLeft:'ArrowLeft',lookRight:'ArrowRight',advance:'ArrowUp',retreat:'ArrowDown'})){
  const btn=$('#'+id)
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(code)}
  btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=()=>{keys.delete(code)}
}
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{keys.clear();dragging=false;mousePressed=false})
let playing=false,modal='',returnTo='',chapter=0,selected=0,calibration=false,token=0
let lostTime=0,bothTime=0,gestureLocked=false,perf=0
const prefs={...initialProgress(),...defaultOptions()}
try{
  const old=JSON.parse(localStorage.getItem('nadir1')||'null')
  if(old){
    delete old.films
    if(old.story&&!old.story.dubbed)old.story.seen=-1
    Object.assign(prefs,restoreProgress(old))
  }
}catch{}
let reel:Film|undefined
const cinema=$('#cinema')
const noView={x:0,y:0,z:0,gx:0,gy:0,lean:0}
function homeProgress(){
  const s=prefs.story
  $('#start span').textContent=s.complete?'Nueva historia':s.started?'Continuar historia':'Historia'
  $('#checkpoint span').textContent=s.complete?'Historia completa   ·   '+prefs.storyBest+' pts':
    s.started?(s.cursor===credits?'Final   ·   Cartas a casa':num(s.cursor+1)+' / '+credits+'   ·   '+stopName(route[s.cursor])):'Prólogo   ·   El ala de Nim'
  $('#checkpoint i').style.setProperty('--done',100*s.cursor/credits+'%')
}
function restoreCollection(){
  game.story=false
  game.restored=prefs.restored
  game.souvenir=prefs.mail
  game.bruma=prefs.bruma
  game.reserves=prefs.reserves
  game.ending=prefs.lastEnding
}
function hideFilm(){
  reel=undefined
  cinema.hidden=true
  mousePressed=false
  hud.hidden=!playing
  hudKey=msgKey=''
  chapter=Number.NaN
  lostTime=tipTime=bothTime=0
  gestureLocked=true
  if(renderer?.director)renderer.director.hub.visible=false
}
function beat(){
  const f=reel!
  const [shot,,name,text]=f.beat
  $('#slate').textContent=f.reel.place
  $('#subtitles small').textContent=name
  $('#subtitles p').textContent=text
  f.duration=Math.max(f.beat[1],voiceDuration(name,text)+.94)
  dub.warm(name,text)
  const next=f.reel.shots[f.index+1]
  if(next)dub.warm(next[2],next[3])
  sound.scene(prefs.story.cursor+f.index,shot==='answer')
  if(f.braking){
    sound.rush(2480,173,3.4,-.21,.16)
    for(const n of [1,1.48,2.03])sound.tone(391*n,139*n,3.24,.049/n,'triangle',-.3,.19,.74)
  }
}
function finishFilm(){
  if(!reel)return
  hideFilm()
  prefs.story.seen=prefs.story.cursor
  prefs.story.dubbed=true
  save()
  if(prefs.story.cursor===credits)end()
}
function beginChapter(){
  const run=prefs.story
  resumeStory(game,run)
  hideFilm()
  const script=screenplay(route[run.cursor],run.choice,run.cells)
  if(run.cursor!==credits)dub.warm(game.speaker,game.dialogue)
  if(script&&run.seen!==run.cursor){
    reel=new Film(script,run.choice)
    cinema.hidden=false
    hud.hidden=true
    $('#matte').style.opacity='1'
    beat()
  }else if(run.cursor===credits)end()
}
function showFilm(f:Film,dt:number){
  const r=renderer!
  const before=f.clock
  if(!dub.pending)f.clock+=dt/prefs.reading
  if(dub.active)f.clock=Math.min(f.clock,f.duration-.44)
  if(f.u>=1){
    if(!f.next()){finishFilm();return}
    beat()
  }
  if(f.cued)sound.foley(f.shot,before,f.clock)
  f.cast.speaking=dub.actor
  f.cast.articulation=dub.envelope(dt)
  f.pose()
  f.cast.aspect=r.aspect
  const fade=clamp(Math.min(f.clock,f.duration-f.clock)/.42)
  $('#matte').style.opacity=String(1-fade)
  $('#slate').style.opacity=String(f.index?0:Math.min(fade,clamp(4-f.clock)))
  $('#subtitles').style.opacity=String(fade)
  const rail=['bridge','storm','answer','station','radio','alarm'].includes(f.shot)
  const view=tracker.view
  const strength=game.mode==='camera'&&!prefs.reduced?.22*prefs.parallax:0
  f.offset.x=(view.x+view.gx*.034)*strength
  f.offset.y=(view.y+view.gy*.022)*strength
  f.offset.z=-view.z*strength
  sound.engine({x:f.braking?-f.speed:rail?f.u*2-1:.19,y:0,z:-1},rail?.083+.11*f.speed:.017,f.braking?47+91*f.speed:rail?68+f.u*19:139)
  r.draw(f.cast,f.hands,noView,dt,0,prefs.reduced,f)
  // Start on the first rendered frame, after any new GPU programs compile.
  if(!f.cued){
    f.cued=true
    const [shot,,name,text]=f.beat
    const pan=shot==='ona'||shot==='memory'||shot==='promise'?-.23:shot==='family'?.18:shot==='broken'?-.21:0
    dub.say(name,text,.35,pan)
  }
}
restoreCollection()
function save(){try{localStorage.setItem('nadir1',JSON.stringify(prefs))}catch{}}
function icon(id:string){return '<svg aria-hidden="true"><use href="#'+id+'"/></svg>'}
const num=(n:number)=>String(n).padStart(2,'0')
for(let i=0;i<68;i++){
  const s=document.createElement('i'),size=Math.random()*2.2+.7
  s.style.cssText='left:'+Math.random()*100+'%;top:'+(Math.random()*115+8)+'%;width:'+size+'px;height:'+size*(1+Math.random())+'px;animation-duration:'+(Math.random()*11+6)+'s;animation-delay:-'+Math.random()*18+'s'
  $('#sparks').append(s)
}
function apply(){
  sound.muted=prefs.muted;sound.volume=prefs.volume;sound.music=prefs.music;sound.effects=prefs.effects;sound.level()
  app.style.setProperty('--caption',String(prefs.captionSize))
  app.classList.toggle('contrast',prefs.contrast)
  $('#score').hidden=!prefs.showScore
  dub.volume(prefs.voices)
  if(playing&&game.state==='intro')game.readingTime=Math.max(4.7*prefs.reading,voiceDuration(game.speaker,game.dialogue)+.66)
  $('#sound').innerHTML=icon(prefs.muted?'muted':'audio')
  $('#sound').ariaLabel=prefs.muted?'Activar sonido':'Silenciar'
  homeProgress()
  app.classList.toggle('reduced',prefs.reduced)
  game.assisted=prefs.assisted
  tracker.reach=clamp(Number(prefs.reach)||1,.75,1.5)
  tracker.response=clamp(Number(prefs.response)||1,.6,1.6)
  if(renderer&&renderer.low!==(prefs.quality==='low')){
    renderer.low=prefs.quality==='low'
    renderer.resize()
  }
}
apply()
function button(label:string,fn:()=>void,ico='',prime=false){
  const b=document.createElement('button')
  b.className='action'+(prime?' prime':'')
  b.innerHTML=(ico?icon(ico):'')+label+icon('arrow')
  b.onclick=fn
  opts.append(b)
  return b
}
function paragraph(text:string){
  const p=document.createElement('p')
  p.textContent=text;opts.append(p);return p
}
function open(id:string,kicker:string,heading:string){
  gestureMenu.clear()
  dub.endTest()
  if(playing||touring)dub.pause()
  modal=id;panel.hidden=false
  panel.dataset.page=id
  home.inert=true;hud.inert=true;cinema.inert=true;$('#tools').inert=true
  $('#kicker').textContent=kicker
  $('#heading').textContent=heading
  $('#back').hidden=id==='end'
  if(opts.contains(cam)){app.append(cam);cam.hidden=true}
  opts.replaceChildren()
  $('#panel').scrollTop=0
  $('#back').focus({preventScroll:true})
  mousePressed=false
}
function close(){
  gestureMenu.clear()
  if(opts.contains(cam)){app.append(cam);cam.hidden=true}
  dub.resume()
  panel.hidden=true;modal=''
  home.inert=hud.inert=cinema.inert=$('#tools').inert=false
  if(!playing&&!touring)$('#start').focus({preventScroll:true})
  else last=performance.now()
}
function leave(){
  game.rehearsal=-1
  dub.stop()
  hideFilm()
  restoreCollection()
  token++
  if(touring&&renderer)renderer.patrol?.restore(renderer.group,renderer.players,renderer.set.world)
  touring=dragging=tourCamera=false
  app.classList.remove('handTour')
  $('#tourCam').textContent='Usar cámara'
  $('#memory').hidden=true;nearby=reading=-1
  keys.clear()
  $('#tourUI').hidden=true
  app.classList.remove('touring','hideUI')
  tracker.stop()
  playing=false;gestureLocked=false;bothTime=0
  $('#loading').hidden=true
  hud.hidden=scene.hidden=$('#pauseBtn').hidden=true
  $('#place').hidden=home.hidden=$('#art').hidden=false
  app.classList.remove('playing')
  apply()
  close()
}
function chapters(){
  open('chapters','Orun   /   Simulador','Práctica libre')
  paragraph('Repite escenas o entrena con Helio. Tu lugar y tus decisiones en Historia se conservan.')
  button('El ala de Nim',()=>choose(-1,'chapters'),'trials').id='archive'
  button('El jardín de Ona',garden,'trials').id='garden'
  button('El billete de Teo',arrivalMenu,'trials')
  button('Línea fantasma',express,'trials').id='express'
  button('Ensayar con Helio',heliosMenu,'trials')
  if(prefs.unlocked>=5)paragraph('Reservas del tren   ·   '+game.recovered+' / 3   ·   Recoge la luz verde al terminar las pruebas 06, 10 y 18.')
  if(prefs.finals){
    button('Turno de guardia',()=>choose(trials.length,'chapters'),'play',true)
    paragraph('Oleadas infinitas   ·   Récord '+prefs.watchScore)
  }
  trials.forEach(([name],i)=>{
    if(i%5===0){
      const h=document.createElement('small')
      h.className='act'
      h.textContent=['I','II','III','IV'][i/5]+'   /   '+acts[i/5]
      opts.append(h)
    }
    const b=document.createElement('button')
    b.className='chapter';b.disabled=i>prefs.unlocked
    b.innerHTML='<span>'+num(i+1)+'</span>'+name+([5,9,17].includes(i)?(game.reserves&(1<<[5,9,17].indexOf(i))?' ◆':' ◇'):'')+'<em>'+(b.disabled?'Bloqueada':prefs.highs[i]?prefs.highs[i]+' pts':'Disponible')+'</em>'
    b.onclick=()=>choose(i,'chapters')
    opts.append(b)
  })
}
function express(){
  open('express','Expedición   /   '+prefs.post.filter(Boolean).length+' de 5','Línea fantasma')
  paragraph('Días después del rescate, llega una señal de la vía de ceniza, cerrada hace cuarenta años. Sube al tren de correo con Sae.')
  button(prefs.mail?'Nuevo trayecto':prefs.route?'Continuar trayecto':'Subir al tren',()=>choose(platform+(prefs.mail?0:prefs.route),'express'),'play',true)
  expedition.forEach(([name],i)=>{
    const b=document.createElement('button')
    b.className='chapter';b.disabled=i>prefs.route
    b.innerHTML='<span>'+num(i+1)+'</span>'+name+'<em>'+(b.disabled?'Bloqueada':prefs.post[i]?prefs.post[i]+' pts':'Disponible')+'</em>'
    b.onclick=()=>choose(platform+i,'express')
    opts.append(b)
  })
  if(prefs.mail)paragraph('Récord del trayecto   ·   '+prefs.postBest+' puntos. Tu mensajero te espera en la cantina.')
}
function garden(){
  open('garden','Práctica   /   '+prefs.gardenScores.filter(Boolean).length+' de 4','El jardín de Ona')
  paragraph('Durante el eclipse, Ona enciende el jardín de la mesa. Despierta las flores y envía una canción a su hijo en el primer coche.')
  button(prefs.bruma?'Volver a florecer':prefs.petals?'Continuar el jardín':'Abrir el jardín',()=>choose(gardenStart+(prefs.bruma?0:prefs.petals),'garden'),'play',true)
  gardenTrials.forEach(([name],i)=>{
    const b=document.createElement('button')
    b.className='chapter';b.disabled=i>prefs.petals
    b.innerHTML='<span>'+num(i+1)+'</span>'+name+'<em>'+(b.disabled?'Bloqueada':prefs.gardenScores[i]?prefs.gardenScores[i]+' pts':'Disponible')+'</em>'
    b.onclick=()=>choose(gardenStart+i,'garden')
    opts.append(b)
  })
  if(prefs.bruma)paragraph('Récord del jardín · '+prefs.gardenBest+' puntos. Abre la mano bajo Bruma en la cantina para que se pose en tu guante.')
}
let drill=0
function heliosMenu(){
  open('helios','Sala de señales   /   Ensayo libre','El ojo de Helio')
  paragraph('Nim guardó una grabación del rescate. Puedes ensayar desde cualquiera de las tres fases sin alterar la campaña ni los récords.')
  for(const [i,n] of [0,4,9].entries()){
    const name=['Devolver los pulsos','Romper la sal','Abrir los seguros'][i]
    button('0'+(i+1)+'   ·   '+name,()=>{drill=n;choose(18,'helios')},'play',i===0)
  }
}
function arrivalMenu(){
  open('arrival','Epílogo   /   Andén 03','El billete de Teo')
  paragraph('Tras cruzar el viaducto, el tren llega a la estación bajo la cantina. Ayuda a Lía a detenerlo y abre la puerta del primer coche.')
  if(!prefs.finals)paragraph('Puedes jugar este adelanto del desenlace sin cambiar tu campaña.')
  button(prefs.arrivalDone?'Volver al andén':prefs.arrivalRoute?'Continuar en el andén':'Bajar al andén',()=>choose(arrivalStart+(prefs.arrivalDone?0:prefs.arrivalRoute),'arrival'),'play',true)
  for(let i=0;i<arrivalTrials.length;i++){
    const b=button(num(i+1)+'   ·   '+arrivalTrials[i][0],()=>choose(arrivalStart+i,'arrival'))
    b.disabled=!prefs.arrivalDone&&i>prefs.arrivalRoute
  }
  if(prefs.arrivalRecord)paragraph('Récord del andén   ·   '+prefs.arrivalRecord+' puntos')
}
function choose(level:number,from=''){
  selected=level;returnTo=from
  const story=from==='story'
  const guard=level===trials.length
  const arrival=level>=arrivalStart,trip=level>=platform&&!arrival
  const item=arrival?arrivalTrials[level-arrivalStart]:level<-1?gardenTrials[level-gardenStart]:level===-1?archiveTrial:trip?expedition[level-platform]:trials[level]
  const start=prefs.story.complete?0:prefs.story.cursor
  if(story){
    open('mode','Historia   /   '+(start===credits?'Final':num(start+1)+' de '+credits),stopName(route[start]))
    paragraph(start===credits?'Queda una última carta para Sae.':start?chapterName(start).split('   /   ')[0]+'   ·   '+item[1]:'Es tu primer turno de guardia. Un eclipse ha dejado a cuarenta y dos pasajeros varados frente a la cantina. La primera señal llega desde el taller.')
    if(prefs.story.complete)paragraph('Al jugar empezarás desde el prólogo con tus récords y desbloqueos intactos.')
    else if(!start)paragraph('Usa la pinza para sujetar piezas. Con el mouse, mantén pulsado el botón izquierdo y arrastra.')
  }else{
  open('mode',arrival?'Andén 03   /   '+item[0]:level<-1?'El jardín de Ona   /   '+item[0]:level===-1?'Prólogo   /   El ala de Nim':guard?'Turno de guardia':(trip?'Trayecto '+num(level-platform+1):'Prueba '+num(level+1))+'   /   '+item[0],'Elige tu control')
  const context=from==='helios'?'Esta grabación de Helio comienza en la fase elegida y llega hasta el despertar.':briefing(level)
  if(context)paragraph(context)
  if(!guard)paragraph(item[1])
  if(level===-1)paragraph('Sujeta cada pieza con una pinza y muévela sin soltarla. Al restaurar el taller pasarás a la primera prueba. Se conservarán tus capítulos desbloqueados.')
  if(terraceLevels.includes(level))paragraph(game.reserves&(1<<terraceLevels.indexOf(level))?'Reserva recuperada.':'Al terminar, atrapa la reserva verde para abrir otro desenlace.')
  }
  button('Jugar con cámara',()=>prepare(false),'camera',true)
  button('Jugar con mouse',()=>void launch('mouse'),'mouse')
  paragraph('Con cámara, tus manos controlan la acción y tu mirada cambia la perspectiva. El vídeo se procesa solo en este equipo.')
}
let settingsTab:Tab='Partida'
function settings(tab:Tab='Partida'){
  settingsTab=tab
  open('settings','Orun   /   Preferencias','Ajustes')
  const run=prefs.story
  const current=run.complete?'Historia completa':!run.started?'Historia sin iniciar':chapterName(run.cursor)
  renderOptions(opts,tab,prefs,current+'   ·   '+run.cursor+' de '+credits+' etapas completadas',{
    change:()=>{apply();save()},
    tab:next=>{settings(next);$('#options .tabs [aria-pressed=true]').focus({preventScroll:true})},
    fullscreen,
    check:()=>{
      sound.init()
      void dub.test(...extraLines.stereo)
      sound.scene(0,false)
      for(const side of [-1,1])sound.tone(490,784,.62,.19,'sine',side,side<0?0:.77)
    },
    reset:()=>{
      open('reset','Partida local','¿Reiniciar progreso?')
      paragraph('Se borrarán la historia, las decisiones, las reservas, los desbloqueos, los recuerdos y todos los récords de este navegador. Esta acción no se puede deshacer.')
      paragraph('Se conservarán tus ajustes.'+(playing?' La sesión actual se cerrará.':''))
      button('Cancelar',()=>settings('Partida'),'arrow',true).focus()
      button('Borrar todo el progreso',()=>{
        const clean=initialProgress()
        try{
          localStorage.setItem('nadir1',JSON.stringify({...prefs,...clean}))
        }catch{
          paragraph('El navegador no permitió guardar el reinicio. El progreso no cambió.')
          return
        }
        Object.assign(prefs,clean)
        leave()
        game.start(-1)
        $('#checkpoint span').textContent='Progreso reiniciado   ·   Prólogo'
      },'close').id='confirmReset'
    },
    confirmDefaults:()=>{
      open('defaults','Preferencias','¿Restaurar ajustes?')
      paragraph('La imagen, la lectura, el sonido, la cámara y la asistencia volverán a sus valores iniciales. Tu progreso se conserva.')
      button('Cancelar',()=>settings(tab),'arrow',true).focus()
      button('Restaurar ajustes',()=>{Object.assign(prefs,defaultOptions());apply();save();settings(tab)},'settings')
    }
  })
  button('Volver',back,'',true)
}
document.addEventListener('fullscreenchange',()=>{
  if(modal==='settings'&&settingsTab==='Imagen')settings('Imagen')
})
function prepare(recenter:boolean){
  calibration=recenter
  open('camera','Calibración','Frente al televisor')
  paragraph('Mira al centro de la pantalla. Encuadra los hombros y muestra una o las dos palmas a la altura del pecho.')
  const monitor=document.createElement('div')
  monitor.id='monitor';cam.hidden=false
  skeleton.width=0
  monitor.append(cam,skeleton);opts.append(monitor)
  tracker.history=[[],[]]
  paragraph('').id='sensors'
  const row=document.createElement('div')
  row.id='cameraControls'
  const status=paragraph('Esperando el permiso de cámara…')
  status.id='status'
  const practice=document.createElement('button')
  practice.id='practice';practice.textContent='Probar gestos';practice.ariaPressed='false'
  practice.onclick=()=>{
    const active=practice.ariaPressed!=='true'
    practice.ariaPressed=String(active)
    practice.textContent=active?'Volver a centrar':'Probar gestos'
    tracker.stable=0
  }
  row.append(status,practice)
  opts.append(row)
  const b=button('Centrar y jugar',calibrate,'camera',true)
  b.disabled=true;b.id='center'
  if(recenter&&tracker.ready){tracker.stable=0}
  else void tracker.connect()
}
tracker.onError=()=>{
  if(!playing&&!touring&&modal!=='camera')return
  if(touring)tourCamera=false
  open('error','Seguimiento','Cámara no disponible')
  paragraph(tracker.error)
  button('Reintentar',()=>prepare(playing),'camera',true)
  button('Usar mouse',switchMouse,'mouse')
}
function switchMouse(){
  if(touring){keyboardTour();return}
  tracker.stop()
  if(playing){game.mode='mouse';game.dominant=1;game.reset();close()}
  else void launch('mouse')
}
function calibrate(){
  if(!tracker.ready||modal!=='camera')return
  tracker.calibrate()
  if(touring){
    tourCamera=true;pitch=bothTime=0
    toggleBeam(true);app.classList.add('handTour')
    $('#tourCam').textContent='Usar mouse'
    close();return
  }
  if(calibration){game.reset();bothTime=0;gestureLocked=true;close()}
  else void launch('camera')
}
function pause(){
  if(!playing)return
  open('pause',reel?'Historia   /   Cinemática':game.story?chapterName(route.indexOf(game.level)):game.landing?'Andén 03   /   '+game.trial[0]:game.garden?'El jardín de Ona   /   '+game.trial[0]:game.archive?'Prólogo   /   El ala de Nim':game.guard?'Oleada '+(game.wave+1):(game.aboard?'Tramo '+num(game.section+1):'Prueba '+num(game.level+1))+'   /   '+game.trial[0],'Pausa')
  if(reel){
    paragraph(reel.reel.place)
    paragraph(reel.beat[2]+'   ·   '+reel.beat[3])
    button('Reanudar',close,'play',true)
    button('Ajustes',()=>settings(),'settings')
    button('Volver al menú',leave,'close')
    return
  }
  paragraph(game.archive?'Taller del Ocaso   ·   '+game.progress+' de 5':game.score+' puntos   ·   '+game.progress+' de '+game.trial[2]+(game.danger?'   ·   Vidas '+game.health:''))
  paragraph(game.archive?game.hint||game.dialogue:locationName(game.level)+'   ·   '+game.trial[1]+' '+(game.landing||game.garden||game.aboard||game.exterior?'':game.saber?'El filo también rompe las botellas.':'Cada mano puede levantar un objeto. Toca un farol con la palma para cambiar su color.'))
  button('Reanudar',close,'play',true)
  if(!game.story||game.state!=='won'&&(!game.archive||game.progress<5))button(game.guard?'Reiniciar turno':'Reiniciar prueba',()=>{game.start(game.level,game.guard?0:game.base);chapter=-1;close()},'trials')
  if(game.mode==='camera'){
    button('Recalibrar',()=>prepare(true),'camera')
    button('Cambiar a mouse',switchMouse,'mouse')
    paragraph('Mueve una palma arriba o abajo para elegir. Mantén la pinza para confirmar. Levanta las dos palmas para reanudar.')
  }else button('Usar cámara',()=>{game.mode='camera';prepare(true)},'camera')
  button('Ajustes',()=>settings(),'settings')
  button('Volver al menú',leave,'close')
}
function back(){
  if(modal==='reset'||modal==='defaults'){settings(settingsTab);return}
  if(['garden','express','arrival','helios'].includes(modal)){chapters();return}
  if(modal==='end'||modal==='webgl'){leave();return}
  if(modal==='camera'||modal==='error'){
    if(touring){keyboardTour();return}
    if(playing&&tracker.ready){pause();return}
    tracker.stop()
    if(playing){switchMouse();pause()}else choose(selected,returnTo)
  }else if(modal==='mode'&&returnTo==='chapters')chapters()
  else if(modal==='mode'&&returnTo==='express')express()
  else if(modal==='mode'&&returnTo==='arrival')arrivalMenu()
  else if(modal==='mode'&&returnTo==='helios')heliosMenu()
  else if(modal==='mode'&&returnTo==='garden')garden()
  else if(modal==='settings'&&playing)pause()
  else close()
}
function end(){
  if(game.story){
    const run=prefs.story
    hud.hidden=true
    run.complete=true
    prefs.storyBest=Math.max(prefs.storyBest,run.points)
    save()
    open('end','Orun   /   Fin de la historia','El último tren')
    paragraph('Los cuarenta y dos pasajeros han vuelto. En la cantina, Sae escribe su respuesta. El pequeño mensajero la llevará en el primer tren de la mañana.')
    paragraph(endings[run.choice][0]+'   ·   '+game.recovered+' de 3 reservas')
    paragraph(run.points+' puntos'+(run.best?'   ·   Mejor racha ×'+run.best:'')+'   ·   Récord '+prefs.storyBest)
    button('Volver al menú',leave,'arrow',true).focus()
    return
  }
  if(game.practice){
    open('end','Ensayo libre   /   El ojo de Helio','Helio vuelve a ver')
    paragraph('El centinela abrió las alas. El ensayo terminó y tu campaña se conserva donde la dejaste.')
    button('Repetir ensayo',()=>{game.start(18);chapter=-1;close()},'play',true)
    button('Volver al menú',leave,'close')
    return
  }
  if(game.landing){
    open('end','Andén 03   /   3 de 3','Billete de vuelta')
    paragraph(game.ending===1?'El faro sigue alumbrando el andén. «El asiento de al lado es para Nim», dice Teo. Hay una batería de repuesto en el taller.':'Ona recoge a Teo entre sus brazos. En el reverso del billete, Teo les ha escrito una dedicatoria a Nim y a ti.')
    paragraph(game.score+' puntos   ·   Récord del andén '+prefs.arrivalRecord)
    button('Subir al tren de correo',()=>{selected=platform;void launch(game.mode)},'play',true)
    button('Repetir epílogo',()=>{selected=arrivalStart;void launch(game.mode)},'trials')
    button('Volver al menú',leave,'close')
    return
  }
  if(game.garden){
    open('end','El jardín de Ona   /   4 de 4','El último compás')
    paragraph('Faltaba una nota. Desde el primer coche llega un destello, luego otro. Ona ríe. «Siempre toca el final dos veces. Es él». Bruma se queda junto a la mesa.')
    paragraph(game.score+' puntos   ·   '+game.grove.perfect+' de 6 notas a tiempo   ·   Récord '+prefs.gardenBest)
    button('Volver al viaje',()=>{selected=prefs.cleared===trials.length?0:prefs.unlocked;returnTo='';void launch(game.mode)},'play',true)
    button('Repetir historia',()=>{selected=gardenStart;void launch(game.mode)},'trials')
    button('Volver al menú',leave,'close')
    return
  }
  if(game.aboard){
    open('end','Línea fantasma   /   5 de 5','Cartas a casa')
    paragraph('«Para Sae, cuando vuelvan las luces». La carta se pliega en tus manos y despliega dos alas de cobre. El pequeño mensajero encuentra el camino hasta la cantina.')
    paragraph(game.score+' puntos   ·   Mejor racha ×'+game.best+'   ·   Récord '+prefs.postBest)
    button('Volver a la cantina',()=>{selected=0;void launch(game.mode)},'play',true)
    button('Nuevo trayecto',()=>{selected=platform;void launch(game.mode)},'trials')
    button('Volver al menú',leave,'close')
    return
  }
  if(game.guard){
    prefs.watchScore=Math.max(prefs.watchScore,game.score);save()
    open('end','Oleada '+(game.wave+1),'Fin del turno')
    paragraph(game.score+' puntos   ·   Mejor racha ×'+game.best+'   ·   Récord '+prefs.watchScore)
    button('Nuevo turno',()=>{selected=trials.length;void launch(game.mode)},'play',true)
    button('Volver al menú',leave,'close')
    return
  }
  prefs.record=Math.max(prefs.record,game.score);save()
  const ending=endings[game.ending]
  open('end','El último tren   /   '+([1,2,4].filter(b=>prefs.finals&b).length+' de 3 finales'),ending[0])
  paragraph(ending[1])
  paragraph('Ona te espera abajo. El tren se acerca al andén 03.')
  if(game.reserves!==7)paragraph('Recoge las tres reservas verdes en las pruebas 06, 10 y 18 para descubrir otra salida. Llevas '+game.recovered+' de 3.')
  paragraph(game.score+' puntos   ·   Mejor racha ×'+game.best+'   ·   Récord '+prefs.record)
  button('Bajar al andén',()=>{selected=arrivalStart;void launch(game.mode)},'play',true)
  button('Subir al tren',()=>{selected=platform;void launch(game.mode)},'trials')
  button('Turno de guardia',()=>{selected=trials.length;void launch(game.mode)},'trials')
  button('Volver a elegir',()=>{game.start(trials.length-1,game.base);chapter=-1;close()},'trials')
  button('Nuevo viaje',()=>{selected=0;void launch(game.mode)},'play',true)
  button('Volver al menú',leave,'close')
}
function fullscreen(){
  if(document.fullscreenElement)void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.().catch(()=>{})
}
function mute(){sound.init();prefs.muted=!prefs.muted;apply();save();if(modal==='settings'&&settingsTab==='Sonido')$<HTMLInputElement>('#muted').checked=prefs.muted}
$('#sound').onclick=mute
$('#full').onclick=fullscreen
$('#start').onclick=()=>choose(route[prefs.story.complete?0:prefs.story.cursor]??route[credits-1],'story')
$('#chapters').onclick=chapters
$('#explore').onclick=explore
$('#returnMenu').onclick=leave
$('#settingsBtn').onclick=()=>settings()
$('#back').onclick=back
$('#pauseBtn').onclick=pause
document.addEventListener('click',e=>{
  if((e.target as HTMLElement).closest('button')){
    sound.init();sound.tone(396,710,.134,.09,'sine');sound.tone(1190,1170,.19,.038)
  }
},true)
panel.addEventListener('click',e=>{if(e.target===panel&&modal!=='end')back()})
window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  if(reel&&!modal&&e.code==='Space'&&document.activeElement===document.body){e.preventDefault();return}
  if(touring&&!modal){
    if(e.code==='KeyL')toggleBeam(!lampOn)
    if(e.code==='KeyC'&&tourCamera)prepare(true)
    if(e.key==='Escape'){leave();return}
    if(e.code==='KeyE')inspect()
    if(e.code==='KeyR'&&renderer)renderer.rainTour=!renderer.rainTour
    if(e.code==='KeyT')$('#eclipse').click()
    if(e.code==='KeyH')app.classList.toggle('hideUI')
    keys.add(e.code)
  }
  if(e.key==='Escape'||e.code==='KeyP'){
    if(modal)back()
    else if(playing)pause()
  }
  if(e.code==='KeyF')fullscreen()
  if(e.code==='KeyM')mute()
  if(e.code==='KeyC'&&playing&&!reel&&!modal&&game.mode==='camera')prepare(true)
  if(e.key==='Tab'&&modal){
    const items=[...panel.querySelectorAll<HTMLElement>('button:not([hidden]):not(:disabled),input,select')]
    if(!items.length)return
    const idx=items.indexOf(document.activeElement as HTMLElement)
    items[(idx+items.length+(e.shiftKey?-1:1))%items.length].focus();e.preventDefault()
  }
})
window.addEventListener('resize',()=>renderer?.resize())
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(playing&&!modal)pause()
    void sound.ctx?.suspend()
  }else{tracker.lastFrame=performance.now();void sound.ctx?.resume()}
})
scene.addEventListener('webglcontextlost',e=>{e.preventDefault();if(playing)pause()})
scene.addEventListener('webglcontextrestored',()=>renderer?.resize())
const mouseHands=[blank(-1),blank(1)],pointer={x:.38,y:-.28}
const mouseView:View={x:0,y:0,z:0,gx:0,gy:0,lean:0}
let mousePressed=false,twist=0
scene.onwheel=e=>{
  if(!playing||modal||game.mode!=='mouse'||!mousePressed||!renderer?.dynamics.held)return
  e.preventDefault();twist=clamp(twist+Math.sign(e.deltaY)*.17,-1.28,1.28)
}
function pointerMove(e:PointerEvent){
  if(touring){torchPoint.x=e.clientX/innerWidth*2-1;torchPoint.y=1-2*e.clientY/innerHeight}
  if(touring&&dragging){
    yaw+=(e.clientX-mx)*2.12/innerWidth
    pitch=clamp(pitch+(e.clientY-my)*1.54/innerHeight,-1.32,1.32)
    mx=e.clientX;my=e.clientY
    return
  }
  if(!playing||modal||reel||game.mode!=='mouse')return
  pointer.x=clamp(e.clientX/innerWidth*2-1,-.99,.99)
  pointer.y=clamp(1-e.clientY/innerHeight*2,-.99,.99)
}
scene.onpointermove=pointerMove
scene.onpointerdown=e=>{if(e.button!==0||reel||modal)return;mx=e.clientX;my=e.clientY;dragging=touring;pointerMove(e);mousePressed=true;scene.setPointerCapture(e.pointerId)}
window.onpointerup=window.onpointercancel=()=>{mousePressed=dragging=false}
scene.oncontextmenu=e=>e.preventDefault()
function mouse(dt:number){
  const h=mouseHands[1],t=1-Math.exp(-dt*43)
  if(!mousePressed)twist=0
  h.x=mix(h.x,pointer.x,t);h.y=mix(h.y,pointer.y,t)
  h.active=true;h.grip=mousePressed;h.open=!mousePressed
  h.depth=mix(h.depth,mousePressed?.55:0,t)
  h.tilt=mix(h.tilt,.35-h.x*.24+twist,t)
  h.curl=h.curl.map((v,i)=>mix(v,h.grip?.95:.08+i*.072,t))
  mouseView.x=mix(mouseView.x,h.x*.19,dt*4)
  mouseView.y=mix(mouseView.y,h.y*.092,dt*4)
}
async function launch(mode:Mode){
  const current=++token
  close()
  $('#loading').hidden=false
  await new Promise(resolve=>setTimeout(resolve,40))
  try{
    if(!renderer){
      const module=await import('./render.ts')
      renderer=new module.Renderer(scene)
      renderer.low=prefs.quality==='low'
      renderer.resize()
    }
    await loadScene(renderer)
    renderer.weather.thunder=x=>sound.thunder(x)
    renderer.dynamics.clink=(x,smash)=>{
      sound.glass(x,smash)
      if(smash)renderer!.set.world.clatter.value.set(x,0,1)
      if(smash&&renderer?.dynamics.breaks.some(b=>!b.side)){
        tipTime=2.2
        tip=game.mode==='camera'?'Mantén la palma abierta en el aro para recomponerlo.':'Deja el cursor en el aro para recomponerlo.'
      }
    }
    renderer.restoredSound=(x,done,vessel)=>{
      if(vessel){
        if(done&&!dub.active)speak('mended')
        tipTime=done?1.15:1.09
        tip=done?'Recipiente recompuesto.':'El Velo reúne los fragmentos…'
      }
      sound.tone(done?523:245,done?523:784,.49,.095,'sine',x)
      if(done)for(const [j,f] of [659,784,1046].entries())sound.tone(f,f,1.1,.068,'sine',x,.086+j*.113)
      else sound.rush(219,1740,.74,x,.093)
    }
    if(current!==token)return
    let lastDrop=-120
    renderer.dynamics.drip=(x,amount)=>{
      const now=performance.now()
      if(now-lastDrop<87)return
      lastDrop=now
      const f=440+Math.random()*360
      sound.tone(f,f*2.23,.076,clamp(amount*2.2,.018,.106),'sine',x)
      sound.rush(2320,631,.087,x,.024)
    }
    renderer.dynamics.impact=(x,energy,cup)=>sound.contact(x,energy,cup)
    renderer.lanterns.strike=(side,broken,pair)=>{
      const w=renderer!.set.world
      if(broken){sound.glass(side,true);w.clatter.value.set(side,0,1);w.reaction.value=.54;return}
      sound.tone(side>0?660:440,side>0?661:441,.68,.1,'sine',side*.7)
      if(pair){
        sound.cue({x:0,y:0,cue:'chime',index:0})
        tip='El acorde de Orun   ·   +125 puntos'
        tipTime=1.84
      }
    }
    renderer.salute=()=>{
      if(dub.active)return
      if(game.terrace)speak('reserve',.24)
      else dub.say('Nim',game.trial[1],.07,.24)
      tipTime=Math.max(2.7,voiceDuration('Nim',game.terrace?extraLines.reserve[1]:game.trial[1])+.44)
      tip=game.terrace?'Nim   ·   Al terminar, atrapa la reserva verde.':'Nim   ·   '+game.trial[1]
    }
    renderer.dynamics.level=-1
    renderer.group.visible=true
    renderer.set.room.visible=true
    restoreCollection()
    game.mode=mode;game.best=0;game.dominant=1
    game.rehearsal=selected===18&&returnTo==='helios'?drill:-1
    voiceRun=-1
    if(returnTo!=='story'){
      const score=game.rehearsal>=0?0:selected===arrivalStart+prefs.arrivalRoute&&prefs.arrivalRoute&&!prefs.arrivalDone?prefs.arrivalScore:selected<-1&&selected===gardenStart+prefs.petals&&!prefs.bruma?prefs.gardenScore:selected===platform+prefs.route&&prefs.route&&!prefs.mail?prefs.postScore:selected===prefs.unlocked&&selected>0&&returnTo!=='chapters'?prefs.continueScore:0
      game.start(selected,score)
    }
    hudKey=msgKey='';$('#hint').textContent=''
    chapter=Number.NaN
    perf=0;lostTime=0;bothTime=0;gestureLocked=true
    playing=true
    home.hidden=$('#art').hidden=$('#place').hidden=true
    scene.hidden=hud.hidden=$('#pauseBtn').hidden=false
    app.classList.add('playing')
    sound.init()
    if(returnTo==='story'){
      if(prefs.story.complete)prefs.story=newRun()
      prefs.story.started=true
      save()
      beginChapter()
    }
    last=performance.now()
  }catch(e){
    sceneFailure(e)
  }finally{$('#loading').hidden=true}
}

let voiceRun=-1,announced=false
let last=performance.now(),hudKey='',msgKey='',tipTime=0,tip=''
function display(){
  const g=game,t=g.trial
  app.classList.toggle('immersive',game.archive||prefs.immersive&&game.mode==='camera'&&game.state==='live')
  const key=[g.state,g.level,g.wave,g.score,g.combo,g.health,g.progress].join('/')
  if(key!==hudKey){
    hudKey=key
    $('#objective small').textContent=g.landing?'Andén 03   /   '+num(g.stop+1)+' de 03':g.garden?'Jardín   /   '+num(g.blossom+1)+' de 04':g.archive?'Prólogo':g.aboard?'Tramo '+num(g.section+1)+' / 05':g.guard?'Oleada '+num(g.wave+1):'Prueba '+num(g.level+1)+' / '+trials.length
    if(g.story)$('#objective small').textContent='Historia   /   '+num(route.indexOf(g.level)+1)+' de '+credits
    if(g.practice)$('#objective small').textContent='Helio   /   Ensayo libre'
    $('#objective b').textContent=g.boss&&g.state==='live'?g.phase:t[0]
    $('.pips').innerHTML=Array.from({length:t[2]},(_,i)=>'<i class="'+(i<g.progress?'on':'')+'"></i>').join('')
    $('#health').textContent=g.danger?'◆'.repeat(g.health):''
    $('#score').innerHTML=String(g.score).padStart(6,'0')+(g.combo>1?'<small>Racha ×'+g.combo+'</small>':'')
  }
  $('#flash').style.opacity=String(prefs.reduced?0:g.damage)
  const intro=g.state==='intro',win=g.state==='won'
  const change=g.story||g.terrace||terraceLevels.includes(g.level+(intro?-1:1))
  const left=g.winDuration-g.since
  $('#curtain').style.opacity=String(prefs.reduced||!change?0:intro?clamp(1-g.since/.48):win?clamp(1-left/.33):0)
  const lost=lostTime>.52&&g.state==='live'
  const visible=g.state!=='live'||lost
  const goodbye=win&&g.kind==='ticket'&&g.since>=4.25
  const nextLevel=g.story?route[route.indexOf(g.level)+1]:g.level+1
  const k=g.state+g.level+String(lost)+String(g.reserves)+!!g.bonus+goodbye+g.arrival.greeted
  if(msgKey!==k){
    msgKey=k
    $('#message').hidden=!visible
    $('#message').classList.toggle('dialogue',intro||win)
    $('#message').classList.toggle('reserve',!!g.bonus)
    $('#message small').textContent=lost?'Seguimiento en espera':intro?g.speaker+'   /   '+locationName(g.level):win?'Prueba superada':g.garden?'La señal se desvanece':g.aboard?'Frenado de emergencia':'Guardia rota'
    $('#message strong').textContent=lost?'Muestra una mano':intro?t[0]:win?t[3]:'Recupera el aliento'
    $('#message p').textContent=lost?'Vuelve al encuadre para continuar.':intro?g.dialogue:win?g.kind==='choice'?endings[g.ending][0]:'+'+(g.score-g.base)+' puntos':g.guard?'Tu turno ha terminado.':'La prueba se reiniciará.'
    if(win&&!lost&&g.level>=0&&g.level<19&&!g.bonus){
      const next=locationName(nextLevel)
      if(next!==locationName(g.level))$('#message p').textContent='Destino   ·   '+next+'   /   +'+(g.score-g.base)+' puntos'
    }
    if(win&&!lost&&g.story&&!g.bonus){
      const answer=response(g)
      $('#message small').textContent=answer?.[0]??locationName(g.level)
      if(answer)$('#message p').textContent=answer[1]
    }
    if(win&&!lost&&g.guard)$('#message p').textContent=extraLines.guard.join('   ·   ')
    if(win&&!lost&&!g.story&&g.kind==='choice')$('#message p').textContent=extraLines.arrival.join('   ·   ')
    if(win&&!lost&&g.kind==='ticket'){
      $('#message p').textContent=!goodbye?'Teo   ·   Esta vez vienes con nosotros.':g.arrival.greeted?'Ona   ·   ¡Hasta el próximo turno!':g.mode==='camera'?'Levanta una palma para saludar a Teo.':'Sube el cursor sin pulsar para saludar a Teo.'
    }
    if(win&&!lost&&g.boss)$('#message p').textContent='Helio   ·   Cuarenta y dos pasajeros. Vía libre. Gracias, pequeño.'
    if(win&&!lost&&g.kind==='aria')$('#message p').textContent=extraLines.reply.join('   ·   ')
    if(win&&!lost&&g.kind==='dock')$('#message p').textContent=extraLines.mail.join('   ·   ')
    if(!lost&&g.bonus){
      $('#message small').textContent='Reserva de emergencia   /   '+g.recovered+' de 3'
      $('#message strong').textContent='Guarda la luz verde'
      $('#message p').textContent=g.mode==='camera'?'Haz una pinza sobre la reserva antes de que se apague.':'Mantén pulsada la luz verde antes de que se apague.'
    }else if(win&&!lost&&g.terrace&&g.score-g.base>0&&g.reserves&(1<<[5,9,17].indexOf(g.level))){
      if(g.story)$('#message small').textContent='Reserva a salvo   ·   '+g.recovered+' de 3'
      else $('#message p').textContent='Reserva a salvo   ·   '+g.recovered+' de 3   ·   '+locationName(nextLevel)+'   ·   +'+(g.score-g.base)+' puntos'
    }
  }
  const hint=visible?'':bothTime>.25&&!gestureLocked?'Mantén las dos manos arriba para pausar.':tipTime>0?tip:g.hint
  if($('#hint').textContent!==hint)$('#hint').textContent=hint
  $('#hint').classList.toggle('subtle',g.mode==='camera'&&prefs.immersive&&tipTime<=0&&g.since>7&&g.progress>0&&bothTime<.1&&!g.archive&&!g.garden)
}
function tick(now:number){
  requestAnimationFrame(tick)
  const elapsed=(now-last)/1000,dt=Math.min(.065,elapsed)
  last=now
  if(document.hidden)return
  if(tracker.ready)tracker.update(now,dt)
  if(modal==='camera'){
    const b=$<HTMLButtonElement>('#center')
    if(tracker.ready&&b){
      preview()
      b.disabled=!tracker.hands.some(h=>h.active)
      const readings=['Manos '+tracker.hands.filter(h=>h.active).length+'/2',tracker.eyes()?'Ojos ✓':'Sin rostro',tracker.shoulders()?'Hombros ✓':'Sin hombros'].join('   ·   ')
      if($('#sensors').textContent!==readings)$('#sensors').textContent=readings
      const practice=$('#practice').ariaPressed==='true'
      $('#status').textContent=practice?'Prueba la pinza y el puño.':tracker.stable>0?'Mantén la posición · '+Math.ceil(3-tracker.stable)+' s':b.disabled?'Buscando una mano…':'Centra el rostro o pulsa para entrar.'
      if(!practice&&tracker.stable>=2.8)calibrate()
    }else if(tracker.stream&&b)$('#status').textContent='Cargando el seguimiento local…'
  }
  sound.weather((playing||touring)&&!modal&&!prefs.muted?renderer?.weather.intensity??0:0)
  sound.update((playing||touring)&&!modal&&!reel,!touring&&game.saber,touring?0:game.level,game.mode==='mouse'?pointer.x:tracker.hands[1].x,game.aboard?game.drive:0,!!reel&&!modal)
  if(touring){if(!modal)walk(dt);return}
  if(!playing||!renderer||!$('#loading').hidden)return
  if(prefs.pauseGesture&&game.mode==='camera'&&(!modal||modal==='pause')){
    if(tracker.hands.every(h=>h.active&&h.open&&h.y>.55)){
      bothTime+=dt
      if(bothTime>1&&!gestureLocked){
        if(modal)close();else pause()
        gestureLocked=true
      }
    }else{gestureLocked=false;bothTime=0}
  }
  if(modal){
    if(game.mode==='camera'&&tracker.ready&&['pause','end','settings','reset','defaults'].includes(modal))gestureMenu.update(opts,tracker.hands,dt)
    return
  }
  if(reel){showFilm(reel,dt);return}
  if(game.mode==='mouse')mouse(dt)
  const hands=game.mode==='mouse'?mouseHands:tracker.hands
  lostTime=hands.some(h=>h.active)?0:lostTime+dt
  tipTime-=dt
  game.aspect=renderer.aspect
  if(game.archive)Object.assign(game.workshop.eye,renderer.camera.position)
  if(game.landing)Object.assign(game.arrival.eye,renderer.camera.position)
  if(game.state==='intro'&&voiceRun!==game.run){
    voiceRun=game.run
    announced=false
    game.readingTime=Math.max(4.7*prefs.reading,voiceDuration(game.speaker,game.dialogue)+.66)
    dub.say(game.speaker,game.dialogue,.24,game.speaker==='Nim'?.16:0)
    const line=response(game)
    if(line)dub.warm(line[0],line[1])
  }
  game.speaking=dub.actor
  game.articulation=dub.envelope(dt)
  if(game.state==='intro'&&dub.pending)game.since=0
  if(game.state==='won'&&dub.active)game.voiceTail=Math.max(game.voiceTail,game.since+.43)
  game.update(dt,hands)
  if(game.kind==='ticket'&&game.arrival.greeted&&!announced){
    announced=true
    speak('salute',-.22)
    game.voiceTail=Math.max(game.voiceTail,game.since+voiceDuration(...extraLines.salute)+.36)
  }
  if(chapter!==game.level){
    chapter=game.level;tipTime=0
    sound.tone(147,73,1.9,.25,'triangle')
    sound.rush(340,1200,1.2,0,.13)
    if(game.level===10){
      sound.rush(1280,100,1.52,-.5,.19)
      for(const s of [-1,1])sound.tone(113,51,.29,.17,'triangle',s*.66,1.11+s*.06)
    }
  }
  if(game.state==='finished'){
    if(game.story)beginChapter()
    else end()
    return
  }
  for(const e of game.effects){
    if(e.cue!=='win'||!game.boss)sound.cue(e)
    renderer.impact(e)
    if(game.archive&&e.cue==='latch'&&e.index===2)speak('drawer',-.17)
    if(game.boss&&e.cue==='break'){
      speak(game.progress===9?'core':'salt')
      tipTime=game.progress===9?2.4:1.9
      tip=game.progress===9?'Nim   ·   Ahí está su ojo. Abre los tres seguros.':'Lía   ·   Ya cede la coraza. ¡Rompe la sal!'
    }
    if(e.cue==='wrong'){if(game.assisted&&!dub.active&&!game.garden&&['shard','husk','cargo'].includes(game.kind))speak('assist');tipTime=.78;tip=game.kind==='rune'?'Escucha otra vez.':game.kind==='sling'?'Ajusta la curva e inténtalo otra vez.':'Vuelve a sujetarlo.'}
    if(game.story&&['awake','win','reserve'].includes(e.cue))checkpoint(prefs.story,game)
    const partScore=game.story?prefs.story.partPoints:game.score
    if(e.cue==='win'){
      const line=game.boss?extraLines.helio:game.kind==='ticket'?extraLines.ticket:
        game.kind==='aria'?extraLines.reply:game.kind==='dock'?extraLines.mail:
        game.story?response(game):game.guard?extraLines.guard:game.kind==='choice'?extraLines.arrival:undefined
      if(line){
        dub.say(line[0],line[1],.14)
        game.voiceTail=Math.max(voiceDuration(line[0],line[1])+.59,prefs.reading*3.2)
      }
    }
    if(e.cue==='awake'){speak('awake');game.restored=prefs.restored=true;save()}
    if(e.cue==='reserve'){
      prefs.reserves|=game.reserves
      prefs.highs[game.level]=Math.max(prefs.highs[game.level]||0,game.score-game.base)
      if(game.level+1===prefs.unlocked)prefs.continueScore=game.score
      save()
    }
    if(game.guard&&game.score>prefs.watchScore){prefs.watchScore=game.score;save()}
    if(e.cue==='win'&&game.landing){
      if(game.kind==='ticket'){
        prefs.arrivalDone=true
        prefs.arrivalRecord=Math.max(prefs.arrivalRecord,partScore)
      }else if(game.stop+1>=prefs.arrivalRoute){
        prefs.arrivalRoute=game.stop+1;prefs.arrivalScore=partScore
      }
      save()
    }else if(e.cue==='win'&&game.garden){
      const i=game.blossom
      prefs.gardenScores[i]=Math.max(prefs.gardenScores[i]||0,game.score-game.base)
      if(i===3){
        game.bruma=prefs.bruma=true
        prefs.gardenBest=Math.max(prefs.gardenBest,partScore)
        for(const [j,hz] of [293.66,369.99,440,369.99,293.66,440,440].entries()){
          sound.tone(hz,hz,1.4,.12,'sine',-.18+j*.06,1.25+j*.51)
          sound.tone(2*hz,2.002*hz,.68,.06,'triangle',.25,1.25+j*.51)
        }
      }else if(i+1>=prefs.petals){
        prefs.petals=i+1;prefs.gardenScore=partScore
      }
      save()
    }else if(e.cue==='win'&&game.aboard){
      const i=game.section
      prefs.post[i]=Math.max(prefs.post[i]||0,game.score-game.base)
      if(i===expedition.length-1){
        game.souvenir=prefs.mail=true
        prefs.postBest=Math.max(prefs.postBest,partScore)
        sound.depart()
      }else if(i+1>=prefs.route){
        prefs.route=i+1
        prefs.postScore=partScore
      }
      save()
    }else if(e.cue==='win'&&!game.guard&&!game.practice){
      if(game.level+1>=prefs.unlocked&&game.kind!=='choice')prefs.continueScore=game.score
      if(game.kind==='choice'){
        if(!game.story)prefs.record=Math.max(prefs.record,game.score)
        prefs.lastEnding=game.ending
        prefs.finals|=1<<game.ending
        sound.depart()
      }
      prefs.unlocked=Math.min(trials.length-1,Math.max(prefs.unlocked,game.level+1))
      prefs.cleared=Math.max(prefs.cleared,game.level+1)
      prefs.highs[game.level]=Math.max(prefs.highs[game.level]||0,game.score-game.base)
      save()
    }
  }
  game.effects.length=0
  display()
  if(prefs.quality==='auto'&&!renderer.low){
    perf=clamp(perf+(elapsed>.031?.065:-.021),0,2)
    if(perf>=1.8){renderer.low=true;renderer.resize()}
  }
  renderer.draw(game,hands,game.mode==='camera'?tracker.view:mouseView,dt,prefs.parallax*(prefs.reduced?.24:1),prefs.reduced)
  const {world}=renderer.set
  const pos=world.guidePos.value.clone().sub(renderer.camera.position)
  if(game.landing)sound.engine({x:game.progress*.56-1,y:-.8,z:-1.6},game.kind==='bell'?.108:.027,game.kind==='bell'?92-10*game.progress:44)
  else if(game.archive&&game.progress<3)sound.engine({x:game.workshop.handle.x,y:.15,z:-2.15},game.grabbed?.076:.032,game.grabbed?125:59)
  else if(game.aboard)sound.engine({x:game.track,y:-.92,z:-1.4},.019+game.drive*.088,42+game.drive*41)
  else sound.engine(pos,world.nim.visible?.054*world.guidePower.value:0,132+Math.sin(renderer.time*2.4)*8+world.greeting*72)
}
requestAnimationFrame(tick)
