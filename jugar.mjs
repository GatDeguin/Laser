import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
const dir=fileURLToPath(new URL('./dist/',import.meta.url))
const mime={'.ogg':'audio/ogg','.js':'text/javascript','.css':'text/css','.png':'image/png','.html':'text/html;charset=utf-8','.wasm':'application/wasm','.woff2':'font/woff2','.svg':'image/svg+xml'}
const server=createServer(async(req,res)=>{
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file=resolve(dir,'.'+(path==='/'?'/index.html':path))
    if(!file.startsWith(resolve(dir)+sep))throw new Error()
    const data=await readFile(file)
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Permissions-Policy':'camera=(self), microphone=()','Cache-Control':'no-cache'})
    res.end(data)
  }catch{res.writeHead(404);res.end()}
})
let port=Number(process.env.PORT||5173)
const lastPort=port+20
server.on('error',async e=>{
  if(e.code!=='EADDRINUSE'||port>=lastPort)throw e
  const url='http://127.0.0.1:'+port+'/'
  try {
    const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(1000)})
    if(res.ok&&(await res.text())===await readFile(resolve(dir,'index.html'),'utf8')){
      openGame(url)
      return
    }
  }catch{}
  port++
  listen()
})
function listen(){server.listen(port,'127.0.0.1')}
function openGame(url){
  console.log('ORUN  |  '+url+'\nDeja abierta esta ventana mientras juegas. Para cerrar, pulsa Ctrl+C.')
  if(process.argv.includes('--abrir')&&process.platform==='win32')
    spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore',detached:true}).unref()
}
server.on('listening',()=>openGame('http://127.0.0.1:'+server.address().port+'/'))
listen()
