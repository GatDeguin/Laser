import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('qa',{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:1536,height:864}})
  const err=[]
  p.on('pageerror',e=>{console.error(e);err.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){err.push(m.text());console.error(m.text().slice(-900))}})
  const wait=n=>p.waitForTimeout(n)
  const shot=async n=>{await p.screenshot({path:'qa/'+n+'.jpg',quality:95}); console.log(n)}
  const aim=(x,y,steps=1)=>p.mouse.move((1+x)*768,(1-y)*432,{steps})
  const hint=(str,ms=13000)=>p.waitForFunction(s=>document.querySelector('#hint').textContent.includes(s),str,{timeout:ms})
  const success=n=>p.waitForFunction(j=>document.querySelectorAll('.pips .on').length===j,n,{timeout:6200})
  const enter=async n=>{
    await p.waitForFunction(i=>document.querySelector('#objective small').textContent.includes('Tramo 0'+i),n)
    await aim(.56,-.47)
    if(n===1){await wait(1700);await shot('sae')}
    await p.mouse.down()
    await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
    await p.mouse.up()
  }
  const start=+(process.argv[2]||1)
  await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
  await p.evaluate(n=>localStorage.nadir1=JSON.stringify({revision:3,unlocked:7,cleared:7,reserves:1,route:n-1,quality:'high'}),start)
  await p.reload()
  await shot('menu4')
  await p.click('#chapters');await p.click('#express')
  await p.getByText(start===1?'Subir al tren':'Continuar trayecto').click()
  await p.getByText('Jugar con mouse').click()
  await p.waitForSelector('#scene:visible')
  try{
    if(start===1){
      await enter(1)
      await wait(460);await shot('motor')
      await aim(0,-.37);await wait(140);await p.mouse.down();await wait(135)
      let n=0
      for(const y of [-.04,.228,.473]){
        await aim(0,y,12);await success(++n);await wait(916)
      }
      await p.mouse.up()
    }
    if(start<=2){
      await enter(2)
      let n=0
      for(const x of [-1,1,0,-1,0,1]){
        await aim(x*.445,-.47,9)
        if(n===0){await wait(2460);await shot('canon')}
        await success(++n)
      }
    }
    if(start<=3){
      await enter(3)
      let n=0
      for(const [x,y] of [[-.35,.27],[.37,.13],[-.08,.34],[.28,-.13],[-.45,-.07],[.11,.24]]){
        if(n===0)await wait(741)
        else await wait(1420)
        await aim(x+.04,y+.185,10);await wait(146)
        await p.mouse.down();await hint('Suelta ahora',2900)
        if(!n)await shot('hielo')
        await p.mouse.up()
        await success(++n)
        if(n===1){await wait(105);await shot('estallido')}
      }
    }
    if(start<=4){
      await enter(4);let n=0
      for(const [x,y,u,v] of [[-.43,-.19,.40,.25],[.43,-.22,-.42,.29],[-.46,.27,.41,-.21],[.44,.22,-.42,-.27]]){
        await wait(910)
        await aim(x,y);await wait(166);await p.mouse.down();await hint('Rodea')
        await aim(x,.57,10);await wait(890)
        await aim(u,.57,15);await wait(815)
        if(!n)await shot('taller')
        await aim(u,v,9);await success(++n)
        await p.mouse.up()
      }
    }
    await enter(5)
    await aim(.35,-.39)
    await wait(980);await shot('faro4')
    for(let n=1;n<=4;n++){
      await hint('Pulsa ahora',4700);await p.mouse.down();await success(n);await p.mouse.up()
      await wait(475)
    }
    await aim(-.29,.03);await wait(454);await shot('carta')
    await wait(2786);await shot('pajaro')
    await p.waitForSelector('#overlay:visible')
    const save=await p.evaluate(()=>JSON.parse(localStorage.nadir1))
    console.log(save.post)
    assert.ok(save.mail);assert.equal(save.unlocked,7);assert.equal(save.reserves,1)
    await p.getByText('Volver a la cantina').click()
    await p.waitForFunction(()=>document.querySelector('#objective small').innerText.includes('01 / 20'))
    await aim(.47,-.31);await wait(5670);await shot('regreso')
    await aim(-.56,.35,14);await wait(1180);await shot('posado')
  }catch(e){
    await shot('error4');console.error(await p.locator('#hud').innerText());throw e
  }
  assert.deepEqual(err,[])
}finally{await b.close()}
