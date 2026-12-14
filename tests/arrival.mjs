import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1536,height:864}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
p.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,400));errors.push(e.text())}})
const aim=(x,y,steps=1)=>p.mouse.move(768*(1+x),432*(1-y),{steps})
const wait=n=>p.waitForTimeout(n)
const snap=async(name,n=0)=>{
  if(n)await wait(n)
  await p.screenshot({path:'qa/'+name+'.jpg',quality:94})
  console.log(name,await p.locator('#hint').textContent())
}
const ready=async(name)=>{
  await p.waitForFunction(name=>document.querySelector('#objective b').textContent===name&&document.querySelector('#hint').textContent.length>0,name,{timeout:19000})
}
const progress=()=>p.locator('.pips i.on').count()
const check=async n=>p.waitForFunction(n=>document.querySelectorAll('.pips i.on').length>=n,n,{timeout:2800})
const grab=async(x,y,ms)=>{
  await aim(x,y);await wait(147)
  await p.mouse.down();await wait(ms)
}
const resume=Number(process.env.PLATFORM||0)
try{
  await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
  await p.evaluate(i=>localStorage.nadir1=JSON.stringify({revision:4,unlocked:7,cleared:7,highs:[201],arrivalRoute:i,quality:'high'}),resume)
  await p.reload()
  await p.click('#chapters')
  await p.getByRole('button',{name:'El billete de Teo'}).click()
  await snap('anden-menu',450)
  await p.getByRole('button',{name:resume?'Continuar en el andén':'Bajar al andén'}).click()
  await p.getByText('Jugar con mouse').click()
  await p.waitForSelector('#scene:visible')
  await aim(-.59,-.31)
  if(!resume){
    await ready('El toque de llegada')
    await snap('campana7',340)
    for(let i=0;i<4;i++){
      const s=i%2?-1:1
      for(let attempt=0;attempt<3&&await progress()===i;attempt++){
        await aim(-s*.589,-.18,6)
        await wait(577)
        await aim(s*.57,-.174,17)
        await wait(387)
      }
      await check(i+1)
      if(i===1)await snap('acerca7',683)
    }
    await snap('anden7',1820)
  }
  if(resume<2){
    await ready('La puerta de sal')
    await snap('sal7',458)
    for(let i=0;i<2;i++){
      const s=i?1:-1
      await grab(s*.18,-.11,773)
      await p.mouse.up()
      await check(i+1)
      if(i===0)await snap('salto7',163)
      await wait(780)
    }
    for(let i=0;i<2;i++){
      const s=i?1:-1
      await grab(s*.177,-.093,350)
      await aim(s*.706,-.088,15)
      await check(i+3)
      await p.mouse.up()
      await wait(920)
      if(!i)await snap('puerta7')
    }
    await snap('saludo7',1442)
  }
  await ready('Billete de vuelta')
  await snap('familia7',190)
  for(let i=0;i<3;i++){
    await grab([-.365,-.115,.66][i],[.067,.44,-.02][i],236)
    await aim((i-1)*.176,-.29,15);await wait(450)
    await p.mouse.up()
    await check(i+1)
    await wait(470)
  }
  await snap('billete7')
  await aim(0,-.29)
  await check(4)
  await snap('recibo7',1353)
  await snap('nota7',1029)
  await snap('abrazo7',2268)
  await aim(.64,.51,7)
  await p.waitForFunction(()=>document.querySelector('#message p').textContent.includes('próximo turno'),null,{timeout:2400})
  await snap('adios7',260)
  await p.waitForSelector('#overlay:visible')
  const save=await p.evaluate(()=>JSON.parse(localStorage.nadir1))
  assert.equal(save.arrivalDone,true)
  assert.equal(save.unlocked,7);assert.equal(save.highs[0],201)
  await p.getByRole('button',{name:'Volver al menú'}).click()
  await p.click('#chapters');await p.locator('.chapter').nth(0).click()
  await p.getByText('Jugar con mouse').click()
  await ready('Primer contacto')
  await snap('retorno7',390)
  assert.deepEqual(errors,[])
}catch(e){await snap('debug7');throw e}finally{await b.close()}
