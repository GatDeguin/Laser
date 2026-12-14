import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {lockPosition} from '../src/helio.ts'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1440,height:810}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,670))}})
const aim=(x,y,steps=1)=>p.mouse.move(720*(1+x),405*(1-y),{steps})
const wait=n=>p.waitForTimeout(n)
const snap=async(name,n=0)=>{
  await wait(n)
  await p.screenshot({path:'qa/'+name+'.jpg',quality:95})
  console.log(name,await p.locator('#hint').textContent())
}
const count=()=>p.locator('.pips i.on').count()
const progress=n=>p.waitForFunction(n=>document.querySelectorAll('.pips i.on').length>=n,n,{timeout:3800})
const drill=Number(process.env.DRILL||0)
try{
  await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
  await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:4,quality:'high',unlocked:4,cleared:4,highs:[200]}))
  await p.reload()
  await p.click('#chapters')
  await p.getByRole('button',{name:'Ensayar con Helio'}).click()
  await p.getByRole('button',{name:['Devolver los pulsos','Romper la sal','Abrir los seguros'][drill]}).click()
  await p.getByText('Jugar con mouse').click()
  await p.waitForSelector('#scene:visible')
  await aim(-.76,-.45)
  await snap('helio-inicio'+drill,2240)
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
  if(!drill){
    for(const [i,[x,y]] of [[.22,-.31],[-.22,.38],[.53,-.15],[-.5,-.24]].entries()){
      if(!i)await snap('helio8',124)
      await aim(x,y)
      await progress(i+1)
      if(i===1)await snap('casco8',362)
    }
  }
  if(drill<2){
    await wait(drill===0?1230:88)
    for(const [i,[x,y]] of [[.04,.18],[.40,.01],[-.28,-.06],[.12,.41],[-.39,.09]].entries()){
      for(let j=0;j<9&&await count()===i+4;j++){
        await aim(x+(j%2?.19:-.21),y+.03,7)
        await wait(63)
      }
      await progress(i+5)
      if(!i)await snap('salt8',186)
      await wait(411)
    }
    await wait(1572)
  }
  await snap('iris8',210)
  for(let i=0;i<3;i++){
    const a=lockPosition(i,0,16/9),b=lockPosition(i,1,16/9)
    await aim(a.x,a.y,6)
    await wait(167);await p.mouse.down();await wait(215)
    if(!i){
      await aim((a.x+b.x)/2,(a.y+b.y)/2,9)
      await snap('tirador8',265)
    }
    await aim(b.x,b.y,11)
    await progress(10+i)
    await p.mouse.up()
    await wait(760)
  }
  await aim(0,.058,9)
  await progress(13)
  await aim(.64,-.41,11)
  await snap('libre8',1351)
  await p.waitForFunction(()=>document.querySelector('#heading').textContent==='Helio vuelve a ver')
  const save=await p.evaluate(()=>JSON.parse(localStorage.nadir1))
  assert.equal(save.unlocked,4);assert.equal(save.cleared,4)
  assert.deepEqual(save.highs,[200]);assert.deepEqual(errors,[])
  await p.getByRole('button',{name:'Volver al menú'}).click()
}catch(e){await snap('errorHelio');throw e}finally{await b.close()}
