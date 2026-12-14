import {test} from 'node:test'
import assert from 'node:assert/strict'
import {arrivalStart,blank,Game,platform} from '../src/game.ts'
import {initialProgress,newRun,credits,route,checkpoint,resumeStory,restoreProgress,chapterName} from '../src/story.ts'
import {Film,screenplay} from '../src/film.ts'

test('Un solo itinerario entre taller, viaducto, jardín, andén y correo',()=>{
  assert.equal(route.length,33)
  assert.equal(new Set(route).size,33)
  assert.deepEqual(route,[-1,0,1,2,3,4,5,-5,-4,-3,-2,6,7,8,9,10,11,12,13,14,15,16,17,18,19,26,27,28,21,22,23,24,25])
  assert.ok([...route,undefined].every((_,i)=>!chapterName(i).includes('undefined')))
})
for(const choice of [0,1,2])test('Reanudar tras cada victoria, decisión '+choice,()=>{
  let prefs=initialProgress()
  const game=new Game()
  game.mode='camera'
  const hand=blank(-1)
  hand.active=true
  const itinerary=[]
  let score=0
  for(const level of route){
    const run=prefs.story
    resumeStory(game,run)
    assert.equal(game.level,level)
    assert.equal(game.score,score)
    assert.equal(game.mode,'camera')
    assert.equal(game.restored,level!==-1)
    assert.equal(game.bruma,run.cursor>=route.indexOf(6))
    itinerary.push(level)
    if(game.archive){
      game.state='live';game.progress=game.workshop.step=5
      game.workshop.time=6.69
    }else{
      if(game.kind==='choice')game.ending=choice
      game.progress=game.trial[2]-1
      game.hit('hit',{x:0,y:0})
      score+=100
    }
    checkpoint(run,game)
    if(game.bonus&&choice===2){
      game.bonus.fill=.98
      hand.grip=true
      game.since=.51
      hand.x=.12;hand.y=.21
      game.update(.04,[hand])
      checkpoint(run,game)
      score+=250
      hand.grip=false
      assert.equal(game.bonus,null)
    }
    if(!game.archive)game.since=game.winDuration
    game.update(.04,[hand])
    assert.equal(game.state,'finished')
    assert.equal(run.points,score)
    assert.equal(run.cursor,itinerary.length)
    if(level===-2)assert.equal(run.partPoints,400)
    if(game.kind==='ticket')assert.equal(run.partPoints,300)
    if(game.kind==='dock')assert.equal(run.partPoints,500)
    prefs=restoreProgress(JSON.parse(JSON.stringify(prefs)))
  }
  assert.equal(prefs.story.choice,choice)
  assert.equal(prefs.story.cells,choice===2?7:0)
  assert.equal(prefs.story.cursor,credits)
  assert.equal(prefs.story.complete,false)
})
test('Una práctica o un ensayo no adelantan Historia',()=>{
  const game=new Game(),run=newRun()
  game.start(-1,340)
  checkpoint(run,game)
  assert.deepEqual(run,newRun())
  game.story=true
  game.start(20,2800)
  checkpoint(run,game)
  assert.deepEqual(run,newRun())
  game.rehearsal=9
  game.start(18)
  run.cursor=route.indexOf(18)
  checkpoint(run,game)
  assert.equal(run.cursor,route.indexOf(18))
})
test('La migración respeta las partidas en curso y distingue adelantos de finales',()=>{
  const load=props=>restoreProgress({revision:4,...props}).story.cursor
  assert.equal(load({mail:true,bruma:true,arrivalDone:true}),0)
  assert.equal(load({restored:true}),1)
  assert.equal(route[load({unlocked:6,petals:2})],-3)
  assert.equal(route[load({unlocked:6,bruma:true})],6)
  assert.equal(route[load({unlocked:16})],16)
  assert.equal(route[load({finals:2,arrivalRoute:2})],arrivalStart+2)
  assert.equal(route[load({cleared:20,arrivalDone:true,route:1})],platform+1)
  assert.equal(load({finals:1,arrivalDone:true,mail:true}),credits)
  assert.equal(restoreProgress({revision:5,restored:true,story:newRun(),unlocked:18}).story.cursor,0)
})
test('Los planos usan su propio reparto y cambian con la elección de energía',()=>{
  assert.equal(new Set([0,1,2].map(n=>screenplay(arrivalStart,n,0).shots[0][3])).size,3)
  let scenes=0,shots=0
  for(const n of [...route,undefined]){
    const reel=screenplay(n,1,0)
    if(!reel)continue
    scenes++
    const film=new Film(reel,1)
    do{
      shots++
      film.clock=1.1
      film.pose()
      assert.ok(film.cast.trial)
      assert.ok(film.u>0&&film.u<1)
      assert.equal(film.cast.effects.length,0)
    }while(film.next())
  }
  assert.equal(scenes,11)
  assert.equal(shots,24)
})
