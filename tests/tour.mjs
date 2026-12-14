import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('qa',{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('pageerror',e=>errors.push(e))
 const shot=async name=>{await p.waitForTimeout(320);await p.screenshot({path:'qa/'+name+'.jpg',quality:94});console.log(name)}
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
 await p.click('#explore')
 await p.waitForSelector('#tourUI:visible')
 await shot('paseo')
 const drag=async amount=>{
   const start=amount>0?50:1300
   await p.mouse.move(start,370);await p.mouse.down()
   await p.mouse.move(start+amount*1366/2.12,370,{steps:5})
   await p.mouse.up()
 }
 await p.keyboard.press('h')
 await p.keyboard.down('w')
 await p.waitForTimeout(2000)
 await p.keyboard.up('w')
 await shot('arco')
 await drag(-1.571)
 await shot('barra')
 await drag(-1.571)
 await shot('puerta')
 await drag(-1.571)
 await shot('izquierda')
 await drag(-1.571)
 await p.keyboard.down('w')
 await p.waitForTimeout(4600)
 await p.keyboard.up('w')
 await shot('terraza')
 await p.keyboard.press('r')
 await p.waitForTimeout(2200)
 await shot('tormenta-libre')
 await p.keyboard.press('r')
 await p.keyboard.press('Escape')
 await p.click('#chapters');await p.locator('.chapter').first().click()
 await p.getByText('Jugar con mouse').click()
 await p.waitForSelector('#scene:visible')
 await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
 await p.waitForTimeout(600)
 await shot('vuelta')
 const bench=await p.evaluate(async()=>{
   const canvas=document.querySelector('#scene'),gl=canvas.getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   const t=performance.now()
   for(let i=0;i<75;i++)await new Promise(requestAnimationFrame)
   return {fps:75000/(performance.now()-t),size:[canvas.width,canvas.height],renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)}
 })
 console.log(bench)
 assert.deepEqual(errors,[])
}finally{await b.close()}
