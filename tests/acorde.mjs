import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1440,height:810}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text().slice(-600));errors.push(msg.text())}})
 const shot=async name=>{await p.screenshot({path:'qa/'+name+'.jpg',quality:95});console.log(name)}
 const aim=(x,y,steps=1)=>p.mouse.move(720*(1+x),405*(1-y),{steps})
 const wait=ms=>p.waitForTimeout(ms)
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
 await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:3,unlocked:14,quality:'high',mail:true}))
 await p.reload()
 const play=async i=>{
  await p.click('#chapters')
  await p.locator('.chapter').nth(i).click()
  await p.getByText('Jugar con mouse').click()
  await p.waitForSelector('#scene:visible')
  await aim(.29,-.46)
  await p.mouse.down()
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
  await p.mouse.up()
 }
 await play(0)
 await wait(550);await shot('cantina4')
 for(const s of [-1,1]){
  await aim(.765*s,.583,6)
  await wait(1000)
 }
 await aim(.33,-.47)
 await shot('acorde')
 assert.equal(await p.locator('#score').textContent(),'000125')
 await aim(-.57,.35,16);await wait(900)
 await shot('ala')
 await p.keyboard.press('Escape')
 await p.getByRole('button',{name:'Volver al menú'}).click()
 await play(13)
 await aim(.48,.60);await wait(330)
 await aim(.945,.60,12)
 await wait(188);await shot('farol')
 await p.keyboard.press('Escape')
 await p.getByRole('button',{name:'Volver al menú'}).click()
 await p.setViewportSize({width:390,height:844})
 await shot('movil4')
 await p.setViewportSize({width:844,height:390})
 await shot('horizontal4')
 assert.deepEqual(errors,[])
}finally{await b.close()}
