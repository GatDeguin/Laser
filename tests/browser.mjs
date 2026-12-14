import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
await mkdir('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const url=process.env.TEST_URL||'http://127.0.0.1:5173/'
const errors=[]
async function tab(){
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-350))})
 return p
}
async function snap(p,name){
 await p.screenshot({path:'qa/'+name+'.jpg',quality:92,timeout:18000})
 console.log(name)
}
async function camera(){
 const p=await tab()
 await p.setViewportSize({width:1920,height:1080})
 if(process.env.SINGLE_WORKER)await p.addInitScript(()=>Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2}))
 await p.route('**/fixture.png',r=>r.fulfill({path:fileURLToPath(new URL('palmas.png',import.meta.url)),contentType:'image/png'}))
 await p.addInitScript(()=>{
   const NativeWorker=window.Worker
   window.Worker=class extends NativeWorker{
     constructor(...args){
       super(...args)
       this.addEventListener('message',({data})=>{
         window.testData??={hands:0,face:false,body:false}
         if(data.hands?.length===2){
           window.testData.hands=data.hands.length
           window.testData.metric=data.hands.every(d=>d.points.length===21&&d.world.length===21&&d.world.every(v=>Number.isFinite(v.z)))
           window.testData.mirrored=data.hands.every(d=>d.right===(d.points[0].x>.5))
           // Keep normal camera tests untouched. The optional gesture sequence
           // exercises release, reacquisition and aiming between visual checks.
           if(window.gesture){
             for(const hand of data.hands){
               if(hand.right&&window.gesture==='pinch'){
                 for(const points of [hand.world,hand.points])points[4]={...points[8]}
               }
               if(window.gesture==='center'){
                 for(const v of hand.points){
                   v.x+=hand.right?-.148:.148
                   v.y+=.075
                 }
               }
             }
           }
           window.testData.samples=(window.testData.samples??0)+1
         }
         if(data.face){window.testData.face=true;window.testData.eyes=(window.testData.eyes??0)+1}
         if(data.body)window.testData.body=true
       })
     }
   }
   navigator.mediaDevices.getUserMedia=async ()=>{
     const image=new Image()
     image.src='./fixture.png'
     await image.decode()
     const canvas=document.createElement('canvas')
     canvas.width=960;canvas.height=540
     const c=canvas.getContext('2d')
     const paint=()=>c.drawImage(image,0,0,960,540)
     paint();setInterval(paint,50)
     return canvas.captureStream(20)
   }
 })
 await p.goto(url)
 const tour=!!process.env.TOUR_CAMERA
 if(tour){
   await p.click('#explore')
   await p.waitForSelector('#tourUI:visible')
   await p.click('#tourCam')
 }else if(process.env.HELIO_CAMERA){
   await p.click('#chapters')
   await p.getByRole('button',{name:'Ensayar con Helio'}).click()
   await p.getByRole('button',{name:'Abrir los seguros'}).click()
 }else if(process.env.ARRIVAL_CAMERA){
   await p.click('#chapters')
   await p.getByRole('button',{name:'El billete de Teo'}).click()
   await p.getByRole('button',{name:'Bajar al andén'}).click()
 }else if(process.env.GARDEN_CAMERA){
   await p.click('#chapters');await p.click('#garden')
   await p.locator('#options .chapter').first().click()
 }else if(process.env.EXPRESS_CAMERA){
   await p.evaluate(()=>localStorage.nadir1=JSON.stringify({revision:4,route:1,quality:'high'}))
   await p.reload()
   await p.click('#chapters');await p.click('#express')
   await p.getByText('Continuar trayecto').click()
 }else if(process.env.ARCHIVE_CAMERA){await p.click('#chapters');await p.click('#archive')}
 else await p.click('#start')
 if(!tour)await p.getByText('Jugar con cámara').click()
 await p.waitForFunction(()=>window.testData?.hands===2&&window.testData.face&&window.testData.body,undefined,{timeout:120000})
 console.log('model inference',await p.evaluate(()=>window.testData))
 await p.waitForFunction(()=>document.querySelector('#handMap')?.ariaLabel==='Izq. · Palma, Der. · Palma')
 assert.ok(await p.evaluate(()=>window.testData.metric&&window.testData.mirrored))
 await snap(p,'calibration')
 if(process.env.GESTURES_CAMERA){
   await p.click('#practice')
   await p.evaluate(()=>window.gesture='pinch')
   await p.waitForFunction(()=>document.querySelector('#handMap')?.ariaLabel==='Izq. · Palma, Der. · Pinza')
   await snap(p,'pinza')
   await p.evaluate(()=>window.gesture='')
   await p.waitForFunction(()=>document.querySelector('#handMap')?.ariaLabel==='Izq. · Palma, Der. · Palma')
   await p.click('#center')
 }
 for(let j=0;j<7;j++){
   await p.waitForTimeout(1000)
   console.log('status',await p.evaluate(()=>[document.querySelector('#status')?.innerText,document.querySelector('#heading').textContent,document.querySelector('video').currentTime,document.querySelector('video').paused]))
   if(await p.isVisible('#scene'))break
 }
 await p.waitForSelector('#scene:visible')
 if(tour){
   await p.waitForSelector('.handTour')
   await p.keyboard.press('t')
   await p.waitForTimeout(1650)
   await snap(p,'ojo5')
 }else{
   if(await p.isVisible('#cinema')){
     await p.waitForTimeout(1430)
     await snap(p,'cine-camera')
     await p.evaluate(()=>window.gesture='pinch')
     await p.waitForTimeout(1600)
     assert.ok(await p.isVisible('#cinema'),'Una pinza no debe saltar la secuencia')
     await p.waitForSelector('#cinema',{state:'hidden',timeout:41500})
     await p.evaluate(()=>window.gesture='')
   }
   await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
   await snap(p,process.env.HELIO_CAMERA?'camera-helio':process.env.ARRIVAL_CAMERA?'camera-anden':process.env.GARDEN_CAMERA?'camera-garden':process.env.EXPRESS_CAMERA?'camera-via':process.env.ARCHIVE_CAMERA?'camera-ala':'camera')
 }
 if(process.env.GESTURES_CAMERA){
   await p.evaluate(()=>window.gesture='center')
   await p.waitForTimeout(830)
   await snap(p,'manos')
   await p.evaluate(()=>window.gesture='')
 }
 const rate=await p.evaluate(async()=>{
   const c=document.querySelector('#scene'),start=performance.now(),before=window.testData.samples,eyes=window.testData.eyes
   for(let i=0;i<240;i++)await new Promise(requestAnimationFrame)
   const duration=(performance.now()-start)/1000
   return {resolution:[c.width,c.height],fps:240/duration,eyesPerSec:(window.testData.eyes-eyes)/duration,handsPerSec:(window.testData.samples-before)/duration}
 })
 console.log('MediaPipe + WebGL con vídeo sintético',rate)
 assert.ok(rate.handsPerSec>0 && rate.eyesPerSec>0)
 if(tour){
   await p.click('#tourCam')
   await p.waitForSelector('.handTour',{state:'detached'})
   await p.keyboard.press('Escape')
   await p.click('#chapters');await p.locator('.chapter').first().click()
   await p.getByText('Jugar con mouse').click()
   await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
   await snap(p,'traspaseo')
 }
 await p.keyboard.press('Escape')
 await p.getByRole('button',{name:'Volver al menú'}).click()
 assert.equal(await p.locator('#cam').evaluate(el=>el.srcObject===null),true)
 await p.close()
}
async function menu(){
 const p=await tab()
 await p.goto(url)
 await snap(p,'menu')
 await p.getByText('Ajustes').click()
 await p.locator('#assist').check()
 await p.getByRole('button',{name:'Cámara',exact:true}).click()
 await p.selectOption('#response','0.6')
 await p.locator('#reach').focus()
 await p.keyboard.press('ArrowRight')
 assert.deepEqual(await p.evaluate(()=>{const {reach,response}=JSON.parse(localStorage.nadir1);return [reach,response]}),[1.05,.6])
 await p.keyboard.press('Escape')
 await p.click('#chapters');await p.locator('.chapter').first().click()
 await p.getByText('Jugar con cámara').click()
 await p.waitForSelector('#options button:has-text("Usar mouse")')
 await p.getByText('Usar mouse').click()
 await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
 await snap(p,'first')
 await p.mouse.move(390,327)
 await p.waitForFunction(()=>document.querySelector('#score').textContent==='000100')
 await p.mouse.move(872,274)
 await p.waitForFunction(()=>document.querySelector('#score').textContent.includes('000215'))
 await p.mouse.move(781,472)
 await p.waitForFunction(()=>document.querySelector('#score').textContent.includes('000345'))
 await p.mouse.move(501,224)
 await p.waitForFunction(()=>JSON.parse(localStorage.nadir1).unlocked===1)
 await p.keyboard.press('Escape')
 await p.getByRole('button',{name:'Volver al menú'}).click()
 await p.click('#chapters')
 assert.equal(await p.locator('.chapter:not(:disabled)').count(),2)
 await p.keyboard.press('Escape')
 await p.setViewportSize({width:390,height:844})
 await snap(p,'mobile')
 await p.close()
}
async function later(){
 const p=await tab()
 await p.goto(url)
 await p.evaluate(()=>localStorage.nadir1=JSON.stringify({unlocked:8,cleared:8}))
 await p.reload()
 for(const i of [11,15,18,6]){
   await p.click('#chapters')
   await p.locator('.chapter').nth(i).click()
   await p.getByText('Jugar con mouse').click()
   await p.waitForSelector('#scene:visible')
   await p.waitForFunction(()=>document.querySelector('#hint').textContent.length>0)
   await p.waitForTimeout(470)
   await snap(p,'stage'+(i+1))
   if(i===11){
     await p.mouse.move(640,360)
     await p.mouse.down()
     await p.waitForFunction(()=>document.querySelector('#message small').textContent==='Prueba superada')
     await p.mouse.up()
     await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('filo'))
     await p.waitForTimeout(420)
     await snap(p,'saber')
   }
   await p.keyboard.press('Escape')
   await p.getByRole('button',{name:'Volver al menú'}).click()
 }
 await p.close()
}
try{
 const tests={camera,menu,later}
 if(process.argv[2])await tests[process.argv[2]]()
 else for(const test of Object.values(tests))await test()
 assert.deepEqual(errors,[])
}finally{await browser.close()}
