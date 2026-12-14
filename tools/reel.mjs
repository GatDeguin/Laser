// Local production reel. The shot list and recorder live in a separate
// Playwright context. Neither is imported by the game or distributed.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
const server=await createServer({server:{host:'127.0.0.1',port:5295,strictPort:true},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
const chunks=[]
try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.on('pageerror',e=>console.error(e))
  p.on('console',m=>{if(['log','error'].includes(m.type()))console.log(m.text().slice(0,180))})
  await p.exposeFunction('saveChunk',s=>chunks.push(Buffer.from(s,'base64')))
  await p.goto('http://127.0.0.1:5295/')
  await p.evaluate(()=>localStorage.nadir1=JSON.stringify({quality:'high',volume:.86,revision:5}))
  await p.reload()
  await p.evaluate(async()=>{
    const {Film,screenplay}=await import('/src/film.ts')
    const {route}=await import('/src/story.ts')
    const shots=[...route,undefined].flatMap(l=>screenplay(l,2,7)?.shots??[])
    const montage=['bridge','ona','guard','promise','family','radio','letters'].map(key=>shots.find(s=>s[0]===key))
    const c=document.createElement('canvas')
    c.width=1280;c.height=720
    const pen=c.getContext('2d',{alpha:false})
    const frame=document.querySelector('#scene')
    const v=c.captureStream(30)
    const connect=AudioNode.prototype.connect
    let rec,tail=Promise.resolve(),done,active=false,painted=0
    window.ready=new Promise(resolve=>done=resolve)
    AudioNode.prototype.connect=function(dest,...args){
      if(dest===this.context.destination&&!rec){
        const audio=this.context.createMediaStreamDestination()
        connect.call(this,audio)
        v.addTrack(audio.stream.getAudioTracks()[0])
        rec=new MediaRecorder(v,{mimeType:'video/mp4;codecs=avc1.42002A,mp4a.40.2',videoBitsPerSecond:7600000,audioBitsPerSecond:192000})
        rec.ondataavailable=e=>{
          tail=tail.then(async()=>{
            const a=new Uint8Array(await e.data.arrayBuffer())
            let s=''
            for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768))
            await window.saveChunk(btoa(s))
          })
        }
        rec.onstop=()=>tail.then(done)
        rec.onerror=e=>console.error(e.error)
      }
      return connect.call(this,dest,...args)
    }
    const next=Film.prototype.next
    Film.prototype.next=function(){
      if(this.index<0){
        this.reel={place:'ORUN   /   El último tren',shots:montage}
        this.choice=2
        window.film=this
      }
      const result=next.call(this)
      if(result)console.log('Plano '+this.shot+' · '+(performance.now()/1000).toFixed(2))
      return result
    }
    const wrap=pen.createLinearGradient(0,440,0,661)
    wrap.addColorStop(0,'rgba(0,0,0,0)')
    wrap.addColorStop(1,'rgba(0,0,0,.84)')
    function title(){
      pen.fillStyle='#000';pen.fillRect(0,0,1280,720)
      pen.textAlign='center';pen.fillStyle='#ffdfa7'
      pen.font='600 88px "Space Grotesk",sans-serif'
      pen.fillText('O R U N',640,352)
      pen.font='600 29px "Barlow Condensed",sans-serif'
      pen.fillText('E L   Ú L T I M O   T R E N',640,404)
    }
    function draw(){
      const f=window.film
      if(!f?.cued)return
      if(!active){active=true;rec.start(1100)}
      if(document.querySelector('#cinema').hidden){
        title()
        if(!window.ending){
          window.ending=true
          setTimeout(()=>rec.stop(),1440)
        }
        return
      }
      const now=performance.now()
      if(now-painted<28)return
      painted=now
      pen.fillStyle='black';pen.fillRect(0,0,1280,720)
      pen.globalAlpha=1-Number(document.querySelector('#matte').style.opacity)
      pen.drawImage(frame,0,0,1280,720)
      pen.fillStyle=wrap;pen.fillRect(0,440,1280,225)
      pen.fillStyle='black';pen.fillRect(0,0,1280,55);pen.fillRect(0,665,1280,55)
      pen.textAlign='center'
      pen.fillStyle='#ffdb9b'
      pen.font='600 20px "Barlow Condensed",sans-serif'
      pen.fillText(f.beat[2].toUpperCase(),640,594)
      pen.fillStyle='#fff'
      pen.font='500 22px "Space Grotesk",sans-serif'
      pen.fillText(f.beat[3],640,628,1180)
      pen.globalAlpha=1
    }
    // Draw in the same RAF callback as Three to retain its WebGL buffer.
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=cb=>raf(t=>{
      cb(t)
      if(cb.name==='tick')draw()
    })
  })
  await p.click('#start')
  await p.getByText('Jugar con mouse').click()
  await p.waitForFunction(()=>window.film?.cued,{},{timeout:17000})
  await p.evaluate(()=>Promise.race([window.ready,new Promise((_,reject)=>setTimeout(()=>reject('Capture timeout'),86000))]))
  const output=Buffer.concat(chunks)
  if(output.length<1000000)throw Error('Bad capture')
  writeFileSync(process.argv[2]??'qa/ORUN-10.mp4',output)
  console.log(output.length+' bytes')
}finally{await browser.close();await server.close()}
