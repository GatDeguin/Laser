import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,platform,trials,terraceLevels} from '../src/game.ts'
import {dispatchSign,locationName,signalStep,trainOffset} from '../src/line.ts'

test('El tren espera en el mismo sitio al entrar desde cualquier capítulo de la historia',()=>{
  const g=new Game()
  for(let i=-5;i<trials.length;i++){
    g.start(i)
    assert.equal(trainOffset(g),trainOffset())
    assert.ok(signalStep(g)<4)
    g.progress=g.trial[2];g.since=5;g.state='won'
    if(i===19)continue
    assert.equal(trainOffset(g),trainOffset())
    assert.ok(signalStep(g)<4)
  }
})

test('Los tres desenlaces abren la señal antes de que el tren llegue al túnel',()=>{
  const g=new Game()
  for(const ending of [0,1,2]){
    g.start(19)
    g.ending=ending
    assert.equal(signalStep(g),3)
    g.state='won'
    assert.equal(signalStep(g),4)
    assert.equal(dispatchSign(g),'VÍA LIBRE')
    let pos=trainOffset(g)
    assert.equal(pos,trainOffset())
    for(let i=1;i<140;i++){
      g.since=i/20
      const x=trainOffset(g)
      assert.ok(x>=pos&&x<=8.25)
      pos=x
    }
    assert.ok(pos-2.76>5.32)
    g.state='finished';g.since=0
    assert.equal(trainOffset(g),pos)
  }
})

test('Las tres salidas a la terraza y las mamparas tienen ubicaciones distintas de la guardia y del correo',()=>{
  const g=new Game()
  for(let i=0;i<trials.length;i++){
    g.start(i)
    assert.equal(g.exterior,terraceLevels.includes(i))
    assert.equal(g.dispatch,locationName(i)==='Sala de señales')
    assert.ok(!(g.dispatch&&g.exterior))
  }
  g.start(trials.length)
  assert.ok(g.guard&&g.exterior&&!g.terrace&&!g.dispatch)
  assert.equal(signalStep(g),4)
  g.start(platform)
  assert.ok(g.aboard&&!g.exterior&&!g.dispatch)
  assert.equal(locationName(platform),'Cabina de correo')
})
