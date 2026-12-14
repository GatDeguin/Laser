import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-700));errors.push(m.text())}})
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
  await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:2,unlocked:14,cleared:15,quality:'high'}))
  await p.reload()
  const aim=(x,y,steps=1)=>p.mouse.move(720*(1+x),405*(1-y),{steps})
  const wait=ms=>p.waitForTimeout(ms)
  const shot=async n=>{await p.screenshot({path:'qa/'+n+'.jpg',quality:95}); console.log(n)}
  const enter=async i=>{
    await p.click('#chapters')
    await p.locator('.chapter').nth(i).click()
    await p.getByText('Jugar con mouse').click()
    await p.waitForSelector('#scene:visible')
    await aim(.46,-.42)
    if(i===5||i===9){
      await wait(1540)
      await shot(i===5?'ona':'lia')
    }
    await p.mouse.down()
    await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
    await p.mouse.up()
    return Date.now()
  }
  const pass=async()=>p.waitForFunction(()=>document.querySelector('#score').textContent.includes('000100'),null,{timeout:3600})
  const back=async()=>{await p.keyboard.press('Escape');await p.getByRole('button',{name:'Volver al menú'}).click()}
  for(const level of (process.argv[2]?[17,19]:[1,5,9,13,17,19])){
    const start=await enter(level)
    if(level===1){
      await wait(570);await shot('astrolabio')
      await aim(.286,0);await wait(156);await p.mouse.down();await wait(170)
      await aim(.23,.27,9);await wait(380);await p.mouse.up()
      await pass();await wait(232);await shot("enlace7")
    }else if(level===5){
      await wait(660);await shot('puente')
      for(let i=0;i<52;i++){
        const t=(Date.now()-start)/1000
        await aim(.38*Math.cos(.87*t),-.31)
        await wait(46)
      }
      await pass()
    }else if(level===9){
      await aim(-.37,-.4)
      await wait(1410);await shot('tormenta')
      await pass();await wait(428);await shot('escudo7')
    }else if(level===13){
      await wait(480);await shot('cerrojo')
      await aim(-.306,.055);await wait(255);await aim(.306,.055,12);await pass()
      await wait(130);await shot('fractura')
    }else if(level===17){
      await wait(460);await shot('cabina')
      await aim(-.54,0);await wait(169);await p.mouse.down();await wait(145)
      await aim(-.35,.19,6);await wait(362);await aim(.0,.19,9);await wait(540)
      await aim(.0,-.19,6);await wait(380);await aim(.359,-.19,10);await wait(530)
      await aim(.54,0,7);await wait(465);await p.mouse.up();await shot('paso');console.log(await p.locator('#hud').innerText())
      await pass()
    }else{
      await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:3,unlocked:19,reserves:7}))
      await p.reload()
      await enter(19)
      await wait(540);await shot('tres')
      await aim(0,.27)
      await p.mouse.down()
      await p.waitForFunction(()=>JSON.parse(localStorage.nadir1).finals===4,null,{timeout:4800})
      await p.mouse.up()
      await wait(2990)
      await shot('amanecer')
      await p.waitForSelector('#overlay:visible')
      assert.equal(await p.locator('#heading').textContent(),'Un asiento más')
      await p.getByRole('button',{name:'Bajar al andén'}).click()
      await p.waitForFunction(()=>document.querySelector('#message p').textContent.includes('El faro nos trajo'))
      assert.equal(await p.locator('#score').textContent(),'000000')
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.nadir1).lastEnding),2)
      await wait(1670)
      await shot('continuidad7')
      break
    }
    await back()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
