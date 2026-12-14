import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,arrivalStart,blank} from '../src/game.ts'
import {bellEnd,latch,cardCenter} from '../src/arrival.ts'

function setup(mode='mouse',start=0,aspect=16/9){
  const g=new Game(),h=blank(1)
  h.active=true
  g.mode=mode;g.aspect=aspect
  g.start(arrivalStart+start);g.state='live'
  const frame=(x,y,grip=false,frames=1)=>{
    Object.assign(h,{x,y,grip,open:!grip})
    for(let j=0;j<frames;j++){
      g.update(1/60,[h])
      if(g.state!=='live')break
    }
  }
  const aim=(p,grip=false,n=1)=>frame(p.x,p.y,grip,n)
  return {g,h,frame,aim,a:g.arrival,screen:p=>g.arrival.project(p,aspect)}
}
for(const mode of ['mouse','camera']){
  test('Cuatro impulsos alternos guían al tren con una mano · '+mode,()=>{
    const {g,a,frame,screen}=setup(mode)
    for(let i=0;i<4;i++){
      const s=i%2?-1:1
      frame(-s*.56,-.19,false,36)
      const p=screen(bellEnd(a.angle))
      for(let j=0;j<=28&&g.progress===i;j++)frame(s*(-.54+.038*j),p.y)
      frame(s*.54,-.19,false,20)
      assert.equal(g.progress,i+1)
    }
    assert.equal(g.state,'won')
  })
  test('Los tiradores funcionan en perspectiva con el ojo descentrado · '+mode,()=>{
    const {g,a,aim,screen}=setup(mode,1,1.55)
    a.eye={x:.13,y:.09,z:2.43}
    for(let i=0;i<2;i++){
      const p=screen(latch(i,0))
      aim(p,true,66)
      assert.equal(a.primed,true)
      aim(p,false,42);assert.equal(g.progress,i+1)
    }
    for(let i=0;i<2;i++){
      aim(screen(latch(i,0)),true,16)
      aim(screen(latch(i,1)),true,45)
      assert.equal(g.progress,i+3)
      aim(screen(latch(i,1)),false,42)
    }
    assert.deepEqual(a.doors,[1,1])
    assert.equal(g.state,'won')
  })
  test('El papel vuelve al viento al fallar y se puede recomponer · '+mode,()=>{
    const {a,g,aim,frame}=setup(mode,2)
    aim(a.cards[0],true,15)
    frame(.7,.2,true,32);frame(.7,.2,false,20)
    assert.equal(g.progress,0)
    for(let i=0;i<3;i++){
      aim(a.cards[i],true,17)
      aim(cardCenter(i),true,32);aim(cardCenter(i),false,36)
      assert.equal(g.progress,i+1)
    }
    frame(0,-.29,false,63)
    assert.equal(g.state,'won')
    for(let i=0;i<507;i++)g.update(1/60,[])
    assert.equal(g.state,'finished')
  })
}
test('Una mano quieta no golpea la campana y no se puntúa en el borde equivocado',()=>{
  const {g,frame}=setup()
  frame(0,-.21,false,180)
  for(let i=0;i<30;i++)frame(.5-i*.036,-.22)
  frame(-.56,-.22,false,160)
  assert.ok(g.effects.some(e=>e.cue==='dull'))
  assert.equal(g.progress,0)
})
test('Al soltar la puerta sin llegar al tope, el muelle la devuelve',()=>{
  const {g,a,aim,screen}=setup('camera',1)
  g.progress=2
  aim(screen(latch(0,0)),true,18)
  aim(screen(latch(0,.58)),true,55)
  assert.ok(a.doors[0]>.45)
  aim(screen(latch(0,.58)),false,80)
  assert.ok(a.doors[0]<.04)
  assert.equal(g.progress,2)
})

test('El saludo final responde una sola vez a la palma y conserva el resultado',()=>{
  const {a,g,frame}=setup('camera',2)
  g.progress=3
  frame(0,-.29,false,68)
  assert.equal(g.state,'won')
  const total=g.score
  const hold=(grip,n)=>{
    for(let i=0;i<n;i++)g.update(1/60,[{...blank(-1),active:true,grip,open:!grip,y:.39}])
  }
  hold(false,147)
  hold(true,136)
  assert.equal(a.greeted,false)
  hold(false,49)
  assert.equal(a.greeted,true)
  assert.equal(g.effects.filter(e=>e.cue==='greet').length,1)
  assert.equal(g.score,total)
})
test('Al recuperar la cámara no se cuenta un barrido entre posiciones antiguas',()=>{
  const {g,a,frame}=setup('camera')
  frame(-.18,-.21)
  g.update(1/60,[])
  frame(.18,-.21)
  assert.equal(a.omega,0)
})
