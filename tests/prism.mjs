import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1536,height:864}})
const errors=[]
p.on('pageerror',e=>errors.push(String(e)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const aim=(x,y,steps=1)=>p.mouse.move(768*(1+x),432*(1-y),{steps})
const snap=async(name,ms=0)=>{
  if(ms)await p.waitForTimeout(ms)
  await p.screenshot({path:'qa/'+name+'.jpg',quality:95})
  console.log(name,await p.locator('#hint').textContent())
}
const play=async i=>{
  await p.click('#chapters')
  await p.locator('#options .chapter').nth(i).click()
  await p.getByText('Jugar con mouse').click()
  await p.waitForSelector('#scene:visible')
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
}
try{
  await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
  await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:4,unlocked:19,cleared:19,quality:'high'}))
  await p.reload()
  await play(0)
  await aim(.535,-.36);await p.waitForTimeout(260);await p.mouse.down()
  await p.waitForTimeout(212);await aim(.17,.67,18)
  await snap('subir8',420)
  await p.mouse.up()
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('recomponer'),null,{timeout:3800})
  await snap('rotura8',220)
  await aim(.17,-.56,6)
  await snap('reparar8',982)
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('recompuesto'),null,{timeout:3500})
  await snap('mesa8',330)
  await p.keyboard.press('Escape')
  await p.getByRole('button',{name:'Volver al menú'}).click()
  await play(12)
  await aim(-.68,.04);await snap('prisma6',470)
  await aim(.01,.08,11)
  await p.waitForFunction(()=>document.querySelectorAll('.pips i.on').length>0,null,{timeout:1800})
  await snap('corte6')
  assert.deepEqual(errors,[])
}catch(e){console.error(errors.slice(0,2));await snap('debug6');throw e}finally{await b.close()}
