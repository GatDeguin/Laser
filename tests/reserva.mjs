import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
  await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:3,unlocked:9,cleared:9,quality:'high'}))
  await p.reload()
  await p.click('#chapters')
  await p.locator('.chapter').nth(9).click()
  await p.getByText('Jugar con mouse').click()
  await p.waitForSelector('#scene:visible')
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('escudo'))
  const aim=(x,y)=>p.mouse.move((1+x)*683,(1-y)*384)
  const positions=[-.39,.36,.22,-.22,.53,-.50,.04]
  for(const [i,x] of positions.entries()){
    await aim(x+.11*Math.sin(3.42*.83+i),-.47)
    await p.waitForFunction(n=>document.querySelectorAll('.pips .on').length>=n,i+1,{timeout:7600})
  }
  await p.waitForSelector('#message.reserve')
  await p.waitForTimeout(450)
  await p.screenshot({path:'qa/reserva.jpg',quality:95})
  await aim(.17,.146)
  await p.mouse.down()
  await p.waitForFunction(()=>JSON.parse(localStorage.nadir1).reserves===2,null,{timeout:3900})
  await p.mouse.up()
  const save=await p.evaluate(()=>JSON.parse(localStorage.nadir1))
  assert.equal(save.unlocked,10)
  assert.equal(save.highs[9],1265)
  assert.equal(save.continueScore,1265)
  await p.waitForFunction(()=>document.querySelector('#objective b').textContent==='Arco de luz')
  await p.waitForTimeout(1010)
  await p.screenshot({path:'qa/viaje.jpg',quality:95})
  await p.reload()
  await p.click('#chapters')
  assert.ok((await p.locator('.chapter').nth(9).textContent()).includes('◆'))
  assert.deepEqual(errors,[])
  console.log('Reserva de la prueba 10, puntuación, paso a la mesa y persistencia tras recargar correctos.')
}finally{await browser.close()}
