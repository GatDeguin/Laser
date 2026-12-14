import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const url=process.env.TEST_URL||'http://127.0.0.1:5173/'
try{
  const errors=[]
  const p=await b.newPage({viewport:{width:1920,height:1080}})
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(dest,...args){
      if(dest===this.context.destination){
        const tap=window.meter=this.context.createAnalyser()
        connect.call(this,tap)
      }
      return connect.call(this,dest,...args)
    }
  })
  await p.goto(url)
  await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:2,unlocked:14,quality:'high'}))
  await p.reload()
  await p.click('#chapters')
  await p.locator('.chapter').nth(15).click()
  await p.getByText('Jugar con mouse').click()
  await p.waitForSelector('#scene:visible')
  await p.mouse.move(1350,633)
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('filo'))
  await p.waitForTimeout(1280)
  await p.screenshot({path:'qa/eclipse.jpg',quality:96})
  const bench=await p.evaluate(async()=>{
    const canvas=document.querySelector('#scene'),gl=canvas.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const data=new Float32Array(meter.fftSize)
    const times=[]
    let peak=0,last=performance.now()
    for(let i=0;i<180;i++){
      await new Promise(requestAnimationFrame)
      let now=performance.now()
      times.push(now-last)
      last=now
      meter.getFloatTimeDomainData(data)
      for(const v of data)peak=Math.max(peak,Math.abs(v))
    }
    return {fps:180000/times.reduce((a,b)=>a+b),p95frame_ms:times.sort((a,b)=>a-b)[170],peak,width:canvas.width,height:canvas.height,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)}
  })
  console.log(bench)
  assert.equal(bench.width,1920)
  assert.ok(bench.peak>.001)
  await p.keyboard.press('m')
  await p.waitForTimeout(430)
  const muted=await p.evaluate(()=>{
    const d=new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(d)
    return Math.max(...d.map(Math.abs))
  })
  console.log('Silenciado',muted)
  assert.ok(muted<.001)
  await p.keyboard.press('Escape')
  await p.getByRole('button',{name:'Ajustes'}).click()
  await p.getByRole('button',{name:'Imagen',exact:true}).click()
  await p.locator('#quality').selectOption('low')
  await p.keyboard.press('Escape')
  await p.getByText('Reanudar').click()
  await p.waitForTimeout(450)
  assert.equal(await p.locator('#scene').evaluate(c=>c.width),1024)
  assert.deepEqual(errors,[])
}finally{await b.close()}
