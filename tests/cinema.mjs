// Inspect production camera paths and the actual in-game letterbox at each cut.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5293,strictPort:true},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
  const p=await browser.newPage({viewport:{width:960,height:540}})
  p.on('pageerror',e=>{errors.push(e);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-270))})
  await p.goto('http://127.0.0.1:5293/')
  await p.evaluate(async()=>{
    const {Film,screenplay}=await import('/src/film.ts')
    const {route}=await import('/src/story.ts')
    const {Dubbing}=await import('/src/dubbing.ts')
    // Scrub only in this visual fixture. Browser playback tests use real audio.
    Dubbing.prototype.say=()=>{}
    const original=Film.prototype.pose
    const scenes=[...route,undefined].map(n=>screenplay(n,2,7)).filter(Boolean)
    window.list=scenes.flatMap(s=>s.shots.map(b=>b[0]))
    window.move=false
    window.seen=-1
    let offset=0,entry=0
    const next=Film.prototype.next
    Film.prototype.next=function(){
      if(this.index>=0&&this.index+1===this.reel.shots.length&&entry+1<scenes.length){
        offset+=this.reel.shots.length
        this.reel=scenes[++entry]
        this.index=-1
      }
      return next.call(this)
    }
    Film.prototype.pose=function(){
      this.clock=this.duration*(window.move?1:.53)
      window.move=false
      window.seen=offset+this.index
      original.call(this)
    }
  })
  await p.click('#start')
  await p.getByText('Jugar con mouse').click()
  const names=await p.evaluate(()=>window.list)
  for(const [i,name] of names.entries()){
    await p.waitForFunction(n=>window.seen===n,i,{timeout:14000})
    await p.waitForTimeout(550)
    console.log(i,name)
    await p.screenshot({path:'qa/cine-'+i+'-'+name+'.jpg',quality:89})
    await p.evaluate(()=>window.move=true)
  }
  await p.waitForSelector('#cinema',{state:'hidden'})
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
