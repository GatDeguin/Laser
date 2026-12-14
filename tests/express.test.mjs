import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,blank,platform} from '../src/game.ts'
import {expedition,notches,stops,lanes,paths,plugs} from '../src/expedition.ts'

for(const mode of ['mouse','camera']) test('Línea fantasma completa con '+mode,()=>{
  const game=new Game(),hand=blank(1)
  hand.active=true
  game.start(platform)
  game.mode=mode
  const visited=new Set()
  for(let i=0;i<10000&&game.state!=='finished';i++){
    visited.add(game.kind)
    let grip=false,q={x:0,y:0}
    const a=game.targets[0],n=game.progress
    if(a){
      if(game.kind==='throttle'){grip=true;q=game.grabbed?{x:0,y:notches[n]}:a}
      if(game.kind==='switch')q={x:paths[n]*lanes,y:0}
      if(game.kind==='ice'){q=a;grip=a.fill<.97}
      if(game.kind==='wire'){
        grip=true
        const [x,y,u,v]=plugs[n]
        if(!game.grabbed)q=a
        else if(Math.abs(a.x-u)>.135)q=Math.abs(a.y-.52)>.07?{x,y:.52}:{x:u,y:.52}
        else q={x:u,y:v}
      }
      if(game.kind==='dock')grip=a.depth>=stops[n]
    }
    Object.assign(hand,q,{grip,open:!grip})
    game.update(i%2?1/37:1/65,[hand])
    assert.equal(game.health,3,game.kind)
  }
  assert.equal(visited.size,expedition.length)
  assert.equal(game.state,'finished',game.kind)
  assert.equal(game.score,expedition.reduce((s,t)=>s+t[2]*100+(t[2]-1)*t[2]*7.5,0))
})
test('Un cambio tardío, un cortocircuito y el frenado fuera de fase consumen vidas',()=>{
  const g=new Game(),h=blank(1)
  h.active=true
  const frames=m=>{for(let i=0;i<m;i++)g.update(1/60,[h])}
  g.start(platform+1);g.state='live';frames(238)
  assert.equal(g.health,2)
  g.start(platform+3);g.state='live';frames(3)
  Object.assign(h,g.targets[0],{grip:true});frames(3)
  Object.assign(h,{x:0,y:.11});frames(39)
  assert.equal(g.health,2)
  g.start(platform+4);g.state='live';h.grip=false;frames(8);h.grip=true;frames(5)
  assert.equal(g.health,2)
  const age=g.age
  h.active=false;frames(160)
  assert.equal(g.age,age)
})
