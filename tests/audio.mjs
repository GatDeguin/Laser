import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {durations} from '../src/durations.ts'
import {screenplay} from '../src/film.ts'
import {lineId} from '../src/voicebook.ts'

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1152,height:648}})
const errors=[]
p.on('pageerror',e=>errors.push(e.toString()))
const click=name=>p.getByRole('button',{name,exact:true}).click()
const [, ,speaker,text]=screenplay(-1,0,0).shots[0]
const seconds=durations[lineId(speaker,text)]/1000
try{
  await p.addInitScript(()=>{
    // Observe speech starts on the real mixer. The ambience is a looping buffer.
    const start=AudioBufferSourceNode.prototype.start
    window.voices=[]
    AudioBufferSourceNode.prototype.start=function(t,off,...rest){
      if(!this.loop&&this.buffer&&this.buffer.duration>1.1){
        window.voices.push([this.buffer.duration,off||0])
        window.audio=this.context
      }
      return start.apply(this,arguments)
    }
  })
  await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
  await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:5,films:false,story:{cursor:0,seen:0}}))
  await p.reload()
  await click('Ajustes')
  await click('Sonido')
  await p.locator('#voices').focus()
  await p.keyboard.press('ArrowLeft')
  await click('Probar voz y sonido estéreo')
  await p.waitForFunction(()=>window.voices.length===1)
  await p.keyboard.press('Escape')
  const launch=async()=>{
    await p.click('#start')
    await click('Jugar con mouse')
    await p.waitForSelector('#cinema:visible')
  }
  await launch()
  await p.waitForFunction(()=>window.voices.length>=2)
  assert.equal(await p.locator('#subtitles p').textContent(),text)
  assert.equal(await p.locator('#films, #skip').count(),0)
  await p.waitForTimeout(1400)
  await p.keyboard.press('Space')
  await p.mouse.click(521,240)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#overlay[data-page=pause]')
  await p.waitForTimeout(700)
  await click('Reanudar')
  await p.waitForFunction(()=>window.voices.length===3)
  const [preview,initial,resumed]=await p.evaluate(()=>window.voices)
  assert.ok(Math.abs(initial[0]-seconds)<.01&&initial[1]===0)
  assert.equal(initial[0],resumed[0])
  assert.ok(resumed[1]>.55&&resumed[1]<seconds)
  console.log('Prueba, inicio y reanudación en segundos',preview,initial,resumed)
  await p.keyboard.press('Escape')
  await click('Volver al menú')
  await p.reload()
  await launch()
  await p.waitForFunction(()=>window.voices.length===1)
  const save=await p.evaluate(()=>JSON.parse(localStorage.nadir1))
  assert.equal(save.voices,.99)
  assert.equal(save.story.seen,-1)
  assert.equal(await p.locator('#subtitles p').textContent(),text)
  assert.equal((await p.evaluate(()=>window.voices))[0][1],0)
  await p.keyboard.press('Escape')
  const decoded=await p.evaluate(async entries=>{
    const errors=[]
    while(entries.length){
      await Promise.all(entries.splice(0,6).map(async ([id,ms])=>{
        const r=await fetch('./es/'+id+'.ogg')
        const b=await window.audio.decodeAudioData(await r.arrayBuffer())
        const wave=b.getChannelData(0)
        let pow=0
        for(let i=0;i<wave.length;i++)pow+=wave[i]*wave[i]
        if(!r.ok||Math.abs(b.duration*1000-ms)>5||Math.sqrt(pow/wave.length)<.022)errors.push(id)
      }))
    }
    return errors
  },Object.entries(durations))
  assert.deepEqual(decoded,[])
  assert.deepEqual(errors,[])
  console.log('Verificadas '+Object.keys(durations).length+' voces en Chrome y repetición obligatoria tras abandonar la escena.')
}finally{await browser.close()}
