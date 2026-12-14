import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,blank} from '../src/game.ts'
import {pupil,lockPosition} from '../src/helio.ts'
import {ceramics} from '../src/ceramics.ts'
import * as T from 'three'

function drill(mode,aspect=16/9,side=1){
  const game=new Game()
  game.mode=mode;game.aspect=aspect
  game.rehearsal=9
  game.start(18);game.state='live'
  const h={...blank(side),active:true}
  const input=(p,closed,ticks=1)=>{
    Object.assign(h,p,{grip:closed,open:!closed})
    for(let i=0;i<ticks;i++)game.update(1/60,[h])
  }
  const aim=(i,f,grip,n)=>input(lockPosition(i,f,aspect),grip,n)
  return {game,input,aim,h}
}
for(const mode of ['camera','mouse']){
  test('Tres seguros y palma con una mano en '+mode+' terminan el ensayo, sin abrir otro capítulo',()=>{
    const {game,input,aim}=drill(mode,1.6,mode==='camera'?-1:1)
    for(let i=0;i<3;i++){
      aim(i,0,true,14)
      aim(i,1,true,36)
      assert.equal(game.progress,10+i)
      aim(i,1,false,38)
    }
    input(pupil,true,110)
    assert.equal(game.progress,12)
    input(pupil,false,99)
    assert.equal(game.state,'won')
    assert.equal(game.effects.filter(e=>e.cue==='unlock').length,3)
    assert.equal(game.effects.filter(e=>e.cue==='dawn').length,1)
    input(pupil,false,365)
    assert.equal(game.state,'finished')
    assert.equal(game.level,18)
  })
}
test('El seguro recupera el origen y la otra mano no roba la pieza al perder el seguimiento',()=>{
  const {game,h,aim}=drill('camera')
  aim(0,0,true,12)
  aim(0,.51,true,26)
  const partial=game.strain
  assert.ok(partial>.4&&partial<.66)
  for(let i=0;i<45;i++)game.update(1/60,[])
  assert.equal(game.strain,partial)
  for(let i=0;i<68;i++)game.update(1/60,[{...h,side:-1,...lockPosition(0,1,game.aspect)}])
  assert.equal(game.progress,9)
  assert.equal(game.grabbed,0)
  assert.ok(game.strain<.01)
})
test('Tirar perpendicularmente no abre el mecanismo',()=>{
  const {game,input,aim}=drill('mouse')
  aim(0,0,true,15)
  input({x:.1,y:.78},true,65)
  assert.equal(game.progress,9)
  assert.ok(game.strain<.01)
})
test('La grabación se reinicia en la fase elegida después de perder',()=>{
  const g=new Game()
  for(const phase of [0,4]){
    g.rehearsal=phase
    g.start(18);g.state='live'
    for(let i=0;i<3;i++)g.miss(pupil)
    assert.equal(g.state,'lost')
    for(let j=0;j<190;j++)g.update(1/60,[])
    assert.equal(g.progress,phase)
    assert.equal(g.state,'intro')
    assert.equal(g.health,3)
  }
})
test('Los fragmentos recompuestos respetan la altura de la taza y de las tres botellas',()=>{
  for(const [cup,scale] of [[true,1],[false,1],[false,.58],[false,1.1]]){
    const center=cup?.163:.207*scale
    const pieces=ceramics(cup,scale,center,0x2fe4c3)
    assert.equal(pieces.length,19)
    const bounds=new T.Box3()
    for(const p of pieces){
      const geo=p.mesh.geometry
      geo.computeBoundingBox()
      bounds.union(geo.boundingBox.clone().translate(p.rest))
      assert.ok(p.points.every(Number.isFinite))
      assert.ok(geo.attributes.normal.array.every(Number.isFinite))
    }
    assert.ok(Math.abs(bounds.max.y+center-(cup?.318:.71)*scale)<.001)
    assert.ok(Math.abs(bounds.min.y+center)<.005)
    assert.ok(bounds.max.x>.111&&bounds.min.x<-.111)
  }
})
