// Accelerate the last interaction of each stage to cover the game's actual
// save, cinematic and rendering loop in one browser session. The gesture
// paths themselves run in game, garden, arrival, express and nim tests.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {route} from '../src/story.ts'
const server=await createServer({server:{host:'127.0.0.1',port:5294,strictPort:true},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
  const p=await browser.newPage({viewport:{width:1152,height:648}})
  p.on('pageerror',e=>{errors.push(e);console.log(e)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-420))})
  await p.goto('http://127.0.0.1:5294/')
  await p.evaluate(async()=>{
    const {Film}=await import('/src/film.ts')
    const {Game}=await import('/src/game.ts')
    const {Dubbing}=await import('/src/dubbing.ts')
    Dubbing.prototype.say=()=>{}
    const pose=Film.prototype.pose
    window.cuts=[]
    window.levels=[]
    Film.prototype.pose=function(){
      if(!this.count){window.cuts.push(this.shot);this.count=1}
      this.clock=this.duration-.01
      pose.call(this)
    }
    const update=Game.prototype.update
    Game.prototype.update=function(dt,hands){
      if(this.state==='intro'){
        window.levels.push(this.level)
        this.since=this.readingTime
        update.call(this,dt,hands)
      }else if(this.state==='live'){
        if(this.archive&&this.progress===5){update.call(this,.04,hands)}else if(this.archive){
          this.workshop.step=this.progress=5
          this.workshop.time=6.69
          this.cue('awake')
        }else{
          if(this.kind==='choice')this.ending=1
          this.progress=this.trial[2]-1
          this.hit('hit',{x:0,y:0})
        }
      }else{
        this.since=10
        update.call(this,.04,hands)
      }
      if(this.archive&&this.progress===5&&!this.effects.length)update.call(this,.04,hands)
    }
  })
  await p.click('#start')
  await p.getByText('Jugar con mouse').click()
  await p.waitForSelector('#overlay[data-page=end]:visible',{timeout:55000}).catch(async e=>{
    console.log(await p.evaluate(()=>[window.cuts,window.levels,JSON.parse(localStorage.nadir1).story]))
    throw e
  })
  const [cuts,levels,run]=await p.evaluate(()=>[window.cuts,window.levels,JSON.parse(localStorage.nadir1).story])
  console.log(cuts,levels,run)
  assert.deepEqual(levels,route)
  assert.equal(cuts.length,11)
  assert.equal(run.complete,true)
  assert.equal(run.points,3200)
  assert.equal(run.cursor,33)
  assert.equal(run.choice,1)
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
