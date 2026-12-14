import * as T from 'three'
import {mesh} from './models.ts'

// Local station artwork and a destination board bolted to the rear wall.
export function station(root:T.Group){
  const poster=document.createElement('canvas')
  poster.width=768;poster.height=928
  const c=poster.getContext('2d')!
  c.fillStyle='#2c1411';c.fillRect(0,0,768,928)
  const gold='#d58f4c',cream='#f6c17d'
  c.fillStyle=gold;c.fillRect(12,12,744,904)
  c.fillStyle='#193738';c.fillRect(28,28,712,872)
  c.save()
  c.beginPath();c.rect(44,44,680,645);c.clip()
  const disc=(x:number,y:number,r:number,color:string)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  disc(383,406,301,'#b44b26')
  for(let i=0;i<28;i++){
    const y=136+i*15
    c.fillStyle='#da7434'
    const dx=Math.sqrt(301**2-(y-406)**2)
    c.fillRect(383-dx,y,dx*2,5)
  }
  c.strokeStyle=cream;c.lineWidth=9
  c.beginPath();c.ellipse(383,406,510,38,-.48,0,Math.PI*2);c.stroke()
  disc(134,183,33,cream)
  for(let i=0;i<22;i++){
    const x=i*36,y=474+78*Math.cos(i*.64)+44*Math.sin(i*1.67)
    c.fillStyle='#2b1918';c.fillRect(x,y,39,380);disc(x+19,y,19,'#2b1918')
    c.fillStyle=cream;c.fillRect(x+8,y+12,6,14)
  }
  c.translate(375,558);c.rotate(-.21)
  for(let i=-2;i<3;i++){
    c.fillStyle=gold;c.beginPath();c.roundRect(i*213-102,-30,207,70,20);c.fill()
    c.fillStyle='#172329';c.fillRect(i*213-93,-18,187,36)
    for(let j=-3;j<=3;j++){c.fillStyle=cream;c.fillRect(i*213+j*26-9,-12,18,22)}
  }
  c.restore()
  c.textAlign='center';c.fillStyle=cream
  c.font='bold 136px sans-serif';c.fillText('O R U N',384,822)
  c.font='bold 24px sans-serif';c.fillText('L Í N E A    D E L    O C A S O',384,868)
  for(let i=0;i<13000;i++){
    c.fillStyle=i%2?'#0004':'#d59a6138'
    c.fillRect(Math.random()*768,Math.random()*928,Math.random()*5,Math.random()*3)
  }
  const board=document.createElement('canvas')
  board.width=1024;board.height=490
  const draw=(canvas:HTMLCanvasElement,x:number,y:number,w:number,h:number)=>{
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    const m=mesh(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,4.942)
    m.rotation.y=Math.PI
    return tex
  }
  draw(poster,3.9,2.34,1.25,1.51)
  const panel=draw(board,-4.29,2.34,2.41,1.15)
  const g=board.getContext('2d')!
  let last=-1
  return (now:number,night:number)=>{
    const frame=Math.floor(now*4)
    if(frame===last)return
    last=frame
    g.fillStyle='#4e3320';g.fillRect(0,0,1024,490)
    g.fillStyle='#0e1719';g.fillRect(14,15,996,460)
    g.fillStyle='#efa84e';g.fillRect(45,125,934,4)
    g.font='bold 58px monospace';g.fillText('ANDÉN 03   /   OCASO',60,93)
    g.fillStyle='#71dbda';g.font='bold 68px monospace';g.fillText(night>.58?'VÍA CERRADA':'TREN DETENIDO',62,246)
    g.fillStyle='#366465';g.fillRect(86,345,852,9)
    for(let i=0;i<9;i++){
      g.beginPath();g.arc(86+i*106,349,18,0,Math.PI*2)
      g.fillStyle=i===1?(frame%4<2?'#ffbc57':'#f76432'):'#376160';g.fill()
    }
    g.fillStyle='#c3854c';g.font='bold 29px monospace';g.fillText('VIADUCTO    /    TÚNEL    /    ANDÉN 03',65,435)
    for(let i=0;i<490;i+=6){g.fillStyle='#0003';g.fillRect(0,i,1024,2)}
    panel.needsUpdate=true
  }
}
