import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1536,height:864}})
 const errors=[]
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,2000))}})
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 const snap=async(name,ms=0)=>{
   if(ms)await p.waitForTimeout(ms)
   await p.screenshot({path:'qa/'+name+'.jpg',quality:95})
   console.log(name,await p.locator('#hint').textContent())
 }
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173/')
 await snap('inicio5',360)
 await p.click('#chapters');await p.click('#archive')
 await p.getByText('Jugar con mouse').click()
 await p.waitForSelector('#scene:visible')
 const aim=async(x,y,steps=1)=>p.mouse.move(768+x*432,432-y*432,{steps})
 const grip=async(x,y)=>{
   await aim(x,y)
   await p.waitForTimeout(305)
   await p.mouse.down()
   await p.waitForTimeout(281)
 }
 const release=async n=>{
   await p.waitForTimeout(516)
   await p.mouse.up()
   await p.waitForTimeout(383)
   const got=await p.locator('.pips i.on').count()
   if(got!==n)await snap('atasco')
   assert.equal(got,n)
 }
 await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0,null,{timeout:20000})
 await aim(-1.1,-.25)
 await snap('taller5',530)
 await grip(-1.15,-.28)
 await aim(-1.15,.58,18)
 await release(1)
 await snap('caja5')
 await grip(-1,.02)
 await aim(-.42,.33,13)
 await snap('iman5',209)
 await aim(1.09,.298,25)
 await release(2)
 await grip(.44,0)
 for(let i=1;i<=55;i++){
   const th=.098*i
   await aim(.44*Math.cos(th),.44*Math.sin(th))
   await p.waitForTimeout(29)
   if(i===31)await snap('volante5')
 }
 await release(3)
 await snap('ala5',1430)
 await grip(0,.02)
 await aim(-.82,.02,24)
 await release(4)
 await grip(1.16,-.14)
 await aim(1.16,-.626,20)
 await release(5)
 await snap('nim5',1910)
 await snap('aurora5',1470)
 await p.waitForFunction(()=>document.querySelector('#objective b').textContent==='Primer contacto')
 assert.ok(await p.evaluate(()=>JSON.parse(localStorage.nadir1).restored))
 await snap('cantina5',1992)
 assert.deepEqual(errors,[])
}finally{await b.close()}
