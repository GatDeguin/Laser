import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,blank,sweep,trials,migrateProgress} from '../src/game.ts'
import {Tracking} from '../src/tracking.ts'

function session(mode='camera'){
  const g=new Game()
  g.mode=mode
  g.start()
  const left=blank(-1),right=blank(1)
  const h=mode==='camera'?left:right
  h.active=true
  const frame=()=>g.update(1/60,[left,right])
  return {g,h,frame}
}
for(const mode of ['camera','mouse']){
  test('Campaña de principio a fin con '+mode,()=>{
    const {g,h,frame}=session(mode)
    const wins=[]
    let memo=[],lastSeen=-1
    for(let f=0;f<24000&&g.state!=='finished';f++){
      let grip=false
      const a=g.targets[0]
      if(a){
        let p=a
        if(g.kind==='dial'){grip=true;if(g.grabbed)p=g.goal}
        else if(g.kind==='locks')p=g.step?g.goal:a
        else if(g.kind==='ferry'){
          grip=true
          if(g.grabbed){
            const guide=g.route.find(q=>q.x+.065>a.x)
            p=guide?{x:guide.x+.084,y:guide.y}:g.goal
          }
        }
        else if(g.kind==='rune'){
          if(g.flash!==lastSeen&&g.flash>=0)memo.push(g.flash)
          lastSeen=g.flash
          p=g.hint.startsWith('Repite')&&!g.lock?g.targets[memo[g.step]]:{x:0,y:-.55}
        }else if(g.kind==='shard'){
          grip=true
          if(g.grabbed)p=g.goal
        }else if(g.kind==='relay')p=g.targets.find(a=>!a.hot)??a
        else if(g.kind==='sling'){
          const dir=g.progress===1?-1:1
          const angle=[.27,.5,.72][g.progress]
          if(g.grabbed)p={x:-dir*.38,y:-.14-.224*angle}
          grip=!g.step&&a.fill<.99
        }else if(g.kind==='choice'){p=g.targets[mode==='mouse'?1:0];grip=true}
        else if(g.kind==='tempo'&&!a.hot)p={x:-1,y:.91}
        else if(g.kind==='protect')p={x:a.x+(f%2?.064:-.064),y:a.y}
        else if(g.kind==='pulse')grip=!g.primed
        else if(g.kind==='core'){
          grip=g.progress<12
          if(g.grabbed)p=g.goal
        }else if(g.kind==='hilt')grip=true
        else if(g.kind==='slice')p={x:a.x+(f%2?.14:-.14),y:a.y}
        h.x=p.x;h.y=p.y
      }else{memo=[];lastSeen=-1}
      h.grip=grip;h.open=!grip
      frame()
      for(const e of g.effects){
        assert.notEqual(e.cue,'lost')
        assert.notEqual(e.cue,'wrong')
        if(e.cue==='win')wins.push(g.level)
      }
      g.effects.length=0
    }
    assert.equal(g.state,'finished',g.kind+' '+g.progress+' '+g.hint)
    assert.equal(g.ending,mode==='mouse'?1:0)
    assert.deepEqual(wins,trials.map((_,i)=>i))
    assert.equal(g.dominant,mode==='camera'?-1:1)
    assert.ok(g.score>=4300)
  })
}
test('Perder el seguimiento detiene los pulsos, y una derrota reinicia el capítulo',()=>{
  const {g,h,frame}=session()
  g.start(15,445)
  for(let i=0;i<310;i++)frame()
  const age=g.age
  h.active=false
  for(let i=0;i<360;i++)frame()
  assert.equal(g.age,age)
  h.active=true;h.x=-.99;h.y=-.82
  for(let i=0;i<900&&g.state!=='lost';i++)frame()
  assert.equal(g.state,'lost')
  for(let i=0;i<185;i++)frame()
  assert.equal(g.level,15)
  assert.equal(g.score,445)
  assert.equal(g.health,3)
})
test('La detección del filo cubre el espacio entre fotogramas',()=>{
  assert.equal(sweep({x:-1,y:0},{x:1,y:0},{x:0,y:0}),0)
  assert.equal(sweep({x:-1,y:0},{x:1,y:0},{x:0,y:.4}),.4)
})
test('Calibración, iris, cuerpo, profundidad y gestos de pinza',()=>{
  const t=new Tracking({videoWidth:640,videoHeight:480})
  const point=(x,y)=>({x,y,z:0})
  const eyes=[.448,.472,.528,.552,.46,.54].map(x=>point(x,.24))
  const body=[point(.36,.5),point(.64,.5),point(.28,.58),point(.69,.6),point(.24,.42),point(.76,.42)]
  const points=[point(.76,.42)]
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)points.push(point(.7+i*.025,.37-j*.025))
  points[4].x=points[8].x-.003
  const hands=[{right:true,points}]
  t.ingest({hands,face:eyes,body},100)
  t.calibrate()
  for(let i=0;i<15;i++)t.update(100+i*16,.016)
  assert.equal(t.hands[1].active,true)
  assert.equal(t.hands[1].grip,true)
  points[4].x=.645
  const moved=eyes.map(({x,y},i)=>point(.56+1.2*(x-.5)+(i>=4?.004:0),y+.02))
  t.ingest({hands,face:moved,body},350)
  for(let i=0;i<12;i++)t.update(350+i*16,.016)
  assert.equal(t.hands[1].open,true)
  assert.ok(t.view.x>0&&t.view.y<0&&t.view.gx>0&&t.view.z>0)
  t.update(1800,.016)
  assert.equal(t.hands[1].active,false)
})
test('Guardia combina cuatro gestos, recupera una vida por oleada y termina al perder tres',()=>{
  const {g,h,frame}=session()
  const kinds=new Set()
  g.start(trials.length)
  g.health=2
  for(let f=0;f<3600&&g.wave===0;f++){
    const a=g.targets[0]
    if(a){
      kinds.add(g.kind)
      let p=a
      if(g.kind==='tempo'&&!a.hot)p={x:-.98,y:.74}
      if(['slice','protect'].includes(g.kind))p={x:a.x+(f%2?.063:-.063),y:a.y}
      h.x=p.x;h.y=p.y
    }
    frame()
  }
  assert.equal(g.wave,1)
  assert.equal(g.health,3)
  assert.equal(kinds.size,4)
  assert.equal(g.combo,6)
  const bank=g.score
  h.x=h.y=-.99
  for(let i=0;i<2000&&g.state!=='finished';i++)frame()
  assert.equal(g.score,bank)
  assert.equal(g.state,'finished')
})
test('Dos manos activan el enlace a la vez y el gesto prematuro rompe la resonancia',()=>{
  const {g,h}=session()
  const right=blank(1)
  g.start(4)
  h.x=-.29;h.y=.02;right.active=true;right.x=.29;right.y=.02
  g.state='live'
  for(let i=0;i<38;i++)g.update(1/60,[h,right])
  assert.equal(g.progress,1)
  g.start(14)
  g.state='live'
  h.x=-.39;h.y=.09
  for(let i=0;i<60;i++)g.update(1/60,[h])
  assert.equal(g.health,2)
  assert.equal(g.progress,0)
})

test('Se conservan historias, marcas y desbloqueos de ambas versiones',()=>{
  assert.equal(migrateProgress({unlocked:7}).unlocked,15)
  const old=migrateProgress({revision:2,unlocked:14,cleared:15,highs:[4,9,8,7]})
  assert.equal(old.unlocked,19);assert.equal(old.cleared,20)
  assert.deepEqual(old.highs.slice(0,5),[4,0,9,8,7])
  assert.deepEqual(migrateProgress(old),old)
})
test('Las tres reservas se cobran una sola vez y abren el tercer desenlace',()=>{
  const {g,h,frame}=session()
  for(const level of [5,9,17]){
    g.start(level);g.progress=g.trial[2]-1
    g.hit('ring',h)
    while(g.bonus&&g.state==='won'){
      Object.assign(h,{x:g.bonus.x,y:g.bonus.y,grip:true});frame()
    }
    assert.equal(g.score,350)
    g.start(level);g.progress=g.trial[2]-1;g.hit('ring',h)
    assert.equal(g.bonus,null)
  }
  assert.equal(g.reserves,7)
  g.start(19)
  h.x=0;h.y=.27
  for(let j=0;j<Math.ceil(g.readingTime*60)+1;j++)frame()
  for(let j=0;j<140&&g.state==='live';j++)frame()
  assert.equal(g.ending,2);assert.equal(g.state,'won')
})

test('La reserva espera cuando se pierde el seguimiento y caduca al recuperar la mano',()=>{
  const {g,h}=session()
  g.start(9)
  g.progress=g.trial[2]-1
  g.hit('shield',h)
  for(let j=0;j<560;j++)g.update(1/60,[])
  assert.ok(g.bonus)
  assert.equal(g.since,0)
  h.active=true;h.grip=false
  for(let j=0;j<560;j++)g.update(1/60,[h])
  assert.equal(g.level,10)
  assert.equal(g.reserves,0)
})

test('El cerrojo rechaza un trazo fuera de la ranura y permite repetir sin perder vida',()=>{
  const {g,h,frame}=session()
  g.start(13)
  g.state='live'
  Object.assign(h,{active:true,x:-.30625,y:.055})
  frame()
  assert.equal(g.step,1)
  h.x=.01;h.y=.81;frame()
  assert.equal(g.step,0);assert.equal(g.progress,0)
  h.x=-.306;h.y=.055;frame()
  h.x=.305;frame()
  assert.equal(g.progress,1)
  assert.ok(g.gap>1)
})

test('El acorde de Orun cura como máximo una vez por prueba en la cantina',()=>{
  const {g}=session()
  g.start(8)
  g.state='live';g.health=1
  g.tune();g.tune()
  assert.equal(g.health,2);assert.equal(g.score,125)
  g.start(9)
  g.state='live';g.health=2;g.tune()
  assert.equal(g.score,0);assert.equal(g.health,2)
})
