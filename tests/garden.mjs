import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {flowers,flight,melody} from '../src/garden.ts'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1536,height:864}})
const errors=[]
p.on('pageerror',e=>{errors.push(String(e));console.warn(e)})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(-840))}})
const snap=async name=>{
 await p.screenshot({path:'qa/'+name+'.jpg',quality:94,timeout:13000})
 console.log(name,await p.locator('#hint').textContent())
}
const wait=ms=>p.waitForTimeout(ms)
const aim=async({x,y},steps=1)=>p.mouse.move(768*(1+x),432*(1-y),{steps})
const ready=async title=>{
 await p.waitForFunction(title=>document.querySelector('#objective b').textContent===title&&document.querySelector('#hint').textContent.length>0,title,{timeout:23000})
}
const moving=async n=>{
 await p.waitForFunction(n=>document.querySelectorAll('.pips i.on').length===n,n,{timeout:4800})
 await wait(950)
}
try{
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
 await snap('menu6')
 if(process.env.GARDEN_CHAPTER){
   await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:4,petals:3,unlocked:7}))
   await p.reload()
 }
 const start=Number(process.env.GARDEN_CHAPTER||0)
 await p.click('#chapters');await p.click('#garden')
 await snap('capitulos6')
 await p.locator('#options .chapter').nth(start).click()
 await p.getByText('Jugar con mouse').click()
 await p.waitForSelector('#scene:visible')
 if(!start){
   await wait(2000);await snap('ona6')
   await ready('Bajo la sal')
   await snap('sal6')
   for(const [n,i] of [1,0,2].entries()){
     const a=flowers[i]
     await aim(a);await wait(245);await p.mouse.down();await wait(165)
     await aim({x:a.x+.217*(i-1),y:a.y+.36},10)
     await wait(382);await p.mouse.up()
     await moving(n+1)
   }
 }
 if(start<2){
   await ready('Agua de luna')
   await snap('agua6')
   for(const [n,i] of [2,0,1].entries()){
     await aim({x:[-.32,.36,-.39][n],y:.49});await wait(210);await p.mouse.down()
     await wait(202);await aim(flowers[i],15);await wait(479)
     await p.mouse.up();await moving(n+1)
   }
   await snap('bruma6')
 }
 if(start<3){
   await ready('El primer vuelo')
   await snap('vuelo6')
   let prev={x:0,y:.485}
   for(const [n,i] of flight.entries()){
     await aim(prev);await wait(340)
     if(n){
       await aim({x:prev.x,y:.67},9);await wait(389)
       await aim({x:flowers[i].x,y:.67},12);await wait(413)
       if(n===1)await snap('espinas6')
     }
     await aim(flowers[i],10)
     await moving(n+1)
     prev=flowers[i]
   }
 }
 await ready('La canción de Teo')
 await snap('canto6')
 for(const [i,j] of melody.entries()){
   await aim({x:.73,y:-.41})
   await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('¡Ahora!'))
   await wait(176);await aim(flowers[j])
   await p.waitForFunction(n=>document.querySelectorAll('.pips i.on').length===n,i+1,{timeout:2400})
 }
 await wait(2310);await snap('teo6')
 await p.getByText('Volver al viaje',{exact:true}).waitFor()
 await snap('fin6')
 const store=await p.evaluate(()=>JSON.parse(localStorage.nadir1))
 assert.equal(store.bruma,true)
 if(!start){assert.equal(store.gardenScores.filter(Boolean).length,4);assert.equal(store.unlocked,0)}
 await p.getByText('Volver al viaje',{exact:true}).click()
 if(!start){
   await ready('Primer contacto')
   await aim({x:-.63,y:.13});await wait(1207)
   await snap('guante6')
 }
 assert.deepEqual(errors,[])
}catch(e){await snap('error6');throw e}finally{await b.close()}
