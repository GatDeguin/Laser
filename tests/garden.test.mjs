import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,blank} from '../src/game.ts'
import {gardenStart,flowers,flight,melody} from '../src/garden.ts'
const dt=1/60
function story(mode,level=gardenStart){
  const game=new Game(),hand=blank(-1),second=blank(1)
  const effects=[]
  game.mode=mode
  hand.active=true
  game.start(level)
  function step(p,grip=false,n=1){
    Object.assign(hand,p,{open:!grip,grip})
    for(let i=0;i<n;i++){
      game.update(dt,[hand,second])
      effects.push(...game.effects.splice(0))
    }
  }
  return {game,hand,step,effects}
}
for(const mode of ['mouse','camera'])test('El jardín de principio a fin con una sola mano · '+mode,()=>{
  const {game:g,step,effects}=story(mode)
  const above={x:.74,y:.66}
  for(let n=0;n<4800&&g.state!=='finished';n++){
    if(g.state!=='live'||g.gap>0){step(above,g.state==='intro');continue}
    const d=g.grove
    if(g.kind==='husk')step(g.grabbed?d.stem:flowers[[1,0,2][g.progress]],true)
    if(g.kind==='dew'){
      if(!g.age)step(above)
      else step(g.grabbed?flowers[d.goal]:d.point,!d.wet)
    }
    if(g.kind==='flight'){
      const goal=flowers[flight[g.progress]]
      const pos=d.moth
      if(!d.paired)step(pos)
      else if(Math.abs(pos.x-goal.x)<.009)step(goal)
      else if(pos.y<.63)step({x:pos.x,y:.69})
      else step({x:goal.x,y:.69})
    }
    if(g.kind==='aria')step(d.phase>.84?flowers[melody[g.progress]]:above)
  }
  assert.equal(g.state,'finished')
  assert.equal(g.grove.perfect,6)
  assert.equal(g.score,345+345+490+825+6*50)
  for(const [cue,count] of [['peel',3],['water',3],['pollen',4],['song',6],['win',4]])assert.equal(effects.filter(e=>e.cue===cue).length,count)
  assert.equal(effects.some(e=>e.cue==='damage'||e.cue==='flutter'),false)
})
test('Soltar la costra antes de tiempo devuelve la anilla al inicio',()=>{
  const {game:g,step,effects}=story('camera')
  g.state='live'
  step(flowers[1],true,5)
  step({x:0,y:.32},true,12)
  assert.ok(g.grove.tension>.48)
  step({x:0,y:.32},false,51)
  assert.equal(g.progress,0)
  assert.equal(g.grabbed,0)
  assert.ok(g.grove.tension<.01)
  assert.ok(effects.some(e=>e.cue==='spring'))
})
test('Una gota perdida se repone. Sin manos se congela la caída',()=>{
  const {game:g,step,hand,effects}=story('camera',-4)
  g.state='live'
  step({x:-.32,y:.49},true,5)
  step({x:-.32,y:.49},false,15)
  const y=g.grove.point.y
  hand.active=false;step({},false,90)
  assert.equal(g.grove.point.y,y)
  hand.active=true;step({},false,90)
  assert.equal(g.progress,0)
  assert.equal(g.primed,false)
  assert.ok(effects.some(e=>e.cue==='splash'))
})
test('Bruma evita atravesar las espinas, vuelve al último cáliz y acepta un nuevo intento',()=>{
  const {game:g,step,effects}=story('camera',-3)
  g.progress=1;g.state='live'
  g.grove.moth={...flowers[0]}
  step(flowers[0],false,3)
  step({x:0,y:.31},false,22)
  assert.ok(effects.some(e=>e.cue==='flutter'))
  assert.equal(g.progress,1)
  assert.deepEqual(g.grove.moth,flowers[0])
  step(flowers[0],false,60)
  assert.equal(g.grove.paired,-1)
})
test('La canción se reinicia sin borrar los capítulos anteriores',()=>{
  const {game:g,step}=story('mouse',-2)
  g.start(-2,740)
  step({x:.82,y:-.74},false,1220)
  assert.equal(g.level,-2)
  assert.equal(g.score,740)
  assert.equal(g.run,3)
  assert.equal(g.health,3)
})
