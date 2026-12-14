import * as T from 'three'
import {group,mesh,glow,amber,ring,neon,box,weld,cyan,V} from './models.ts'
import {cardCenter} from './arrival.ts'
import {clamp,mix,type Game,type Hand,type Point} from './game.ts'

function print(){
  const sheet=document.createElement('canvas')
  sheet.width=960;sheet.height=352
  const c=sheet.getContext('2d')!
  const gold='#ffd386',ink='#133036',coral='#d45830'
  c.fillStyle=gold;c.fillRect(0,0,960,352)
  c.fillStyle=ink;c.fillRect(14,14,932,324)
  c.fillStyle=gold;c.fillRect(23,23,914,306)
  c.fillStyle=coral;c.fillRect(28,27,707,86)
  c.fillStyle=ink;c.fillRect(748,27,183,296)
  c.font='bold 61px monospace';c.fillText('ORUN',46,91)
  c.fillStyle='#fff4cc';c.font='bold 44px monospace';c.fillText('LÍNEA DEL OCASO',252,88)
  c.fillStyle=ink;c.font='bold 67px sans-serif';c.fillText('IDA Y VUELTA',42,201)
  c.fillRect(46,223,649,5)
  c.font='bold 38px monospace';c.fillText('TEO   /   COCHE 01',48,284)
  c.fillStyle=coral;c.beginPath();c.arc(610,166,42,0,Math.PI*2);c.fill()
  c.strokeStyle=ink;c.lineWidth=7;c.beginPath();c.ellipse(610,166,79,12,-.366,0,Math.PI*2);c.stroke()
  c.fillStyle=gold;c.font='bold 109px monospace';c.fillText('03',771,216)
  c.font='bold 34px monospace';c.fillText('ANDÉN',787,82)
  for(let j=0;j<32;j++)c.fillRect(774+4*j,249,1+(j*7)%3,37)
  for(let j=0;j<14464;j++){c.fillStyle=j%2?'#29140f16':'#e9d0ae24';c.fillRect(Math.random()*960,Math.random()*352,2,2)}
  const map=new T.CanvasTexture(sheet)
  map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
  return map
}

// Teo drew the two signal lamps and the sun on the reverse. The UVs for
// both sides come from the same torn paper, so the ink matches at the seams.
function dedication(){
  const page=document.createElement('canvas')
  page.width=960;page.height=352
  const c=page.getContext('2d')!
  c.fillStyle='#ffdfa2';c.fillRect(0,0,960,352)
  c.strokeStyle='#98472c';c.lineWidth=6;c.strokeRect(16,16,928,320)
  c.strokeStyle='#9d492339';c.lineWidth=2
  for(let j=0;j<5;j++){c.beginPath();c.moveTo(26,65+j*61);c.lineTo(934,65+j*61);c.stroke()}
  c.save()
  c.translate(59,50);c.rotate(-.028)
  c.fillStyle='#153939';c.font='bold 74px "Segoe Print", cursive'
  c.fillText('Para ti y para Nim',0,96,718)
  c.font='bold 48px "Segoe Print", cursive';c.fillText('Gracias por traerme a casa.',3,183,735)
  c.fillStyle='#993b21';c.font='bold 66px "Segoe Print", cursive';c.fillText('Teo',656,254)
  c.restore()
  c.save();c.translate(843,94);c.rotate(.16)
  c.strokeStyle='#b44429';c.lineWidth=7
  c.beginPath();c.arc(0,0,37,0,Math.PI*2);c.stroke()
  for(let j=0;j<9;j++){c.rotate(Math.PI*2/9);c.beginPath();c.moveTo(0,47);c.lineTo(0,61+j%4);c.stroke()}
  c.restore()
  c.lineWidth=6;c.strokeStyle='#18393f'
  for(const x of [102,176]){
    c.beginPath();c.arc(x,270,33,0,Math.PI*2);c.stroke()
    c.fillStyle='#16383a';c.beginPath();c.arc(x+7,267,13,0,Math.PI*2);c.fill()
  }
  c.beginPath();c.moveTo(207,270);c.bezierCurveTo(291,270,305,246,359,264);c.bezierCurveTo(456,313,536,242,647,286);c.stroke()
  const map=new T.CanvasTexture(page)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  map.repeat.y=-1;map.offset.y=1
  return map
}

export function pass(parent:T.Group){
  const root=group(parent)
  const map=print(),back=dedication()
  const note=new T.MeshStandardMaterial({map:back,side:T.BackSide,roughness:.85,emissiveMap:back,emissive:0x595959})
  const width=.176*16/9,height=.342
  const outline=group(root,0,-.29,-.061)
  for(const s of [-1,1]){
    box(outline,cyan,.961,.004,.004,0,s*.188)
    box(outline,cyan,.004,.378,.004,s*.481)
  }
  weld(outline)
  const pieces=[0,1,2].map(i=>{
    const sheet=group(root)
    const shape=new T.Shape()
    const notch=(j:number,k:number)=>k===0||k===3?0:.017*Math.sin(j*1.962+k*6.37)
    for(let j=0;j<=20;j++){
      const x=-width*.5+notch(j,i),y=height*(j/20-.5)
      if(!j)shape.moveTo(x,y);else shape.lineTo(x,y)
    }
    for(let j=20;j>=0;j--)shape.lineTo(width*.5+notch(j,i+1),height*(j/20-.5))
    shape.closePath()
    const geo=new T.ShapeGeometry(shape)
    const a=geo.attributes.position,b=geo.attributes.uv
    for(let j=0;j<a.count;j++)b.setXY(j,(a.getX(j)/width+i+.5)/3,a.getY(j)/height+.5)
    const paper=mesh(sheet,geo,new T.MeshStandardMaterial({map,side:T.FrontSide,metalness:.19,roughness:.72,emissiveMap:map,emissive:0x494949}))
    paper.castShadow=true
    mesh(sheet,geo,note)
    const guide=mesh(root,geo,new T.MeshBasicMaterial({color:0xffb842,transparent:true,opacity:.33,depthWrite:false,side:T.DoubleSide}))
    const halo=glow(sheet,0x2fffff,.91,0,0,-.051)
    const edge=mesh(sheet,new T.RingGeometry(.252,.258,48),cyan,0,0,-.03)
    return {sheet,guide,halo,edge,paper}
  })
  const meter=mesh(root,new T.RingGeometry(.234,.251,72,1,Math.PI/2),amber,0,-.29,.052)
  const size=new V(1,1,1)
  return (g:Game,hands:Hand[],at:(p:Point,z?:number)=>T.Vector3,t:number,reduce:boolean)=>{
    root.visible=g.kind==='ticket'
    if(!root.visible)return
    const n=g.progress,done=g.state==='won',a=g.arrival
    const hand=hands.find(h=>h.active&&h.side===g.dominant)
    const f=done?clamp(g.since*1.4):0
    const fall=done?clamp((g.since-3.91)/.91):0
    const flip=done?clamp((g.since-1.14)/.68):0
    const turn=reduce?Number(flip>.5):flip*flip*(3-2*flip)
    const u=f*f*(3-2*f)
    const offset=u*clamp(hand?.x??0,-.46,.46)*g.aspect*(1-turn)
    const lift=u*mix(clamp((hand?.y??-.29)+.456,-.11,.46),.113,turn)-1.76*fall
    const stretch=Math.min(1,g.aspect/(16/9))
    outline.visible=!done
    outline.scale.x=stretch
    meter.visible=n===3
    meter.geometry.setDrawRange(0,6*Math.ceil(72*a.offered))
    for(const [i,{sheet,guide,halo,edge,paper}] of pieces.entries()){
      const selected=n===i,held=selected&&a.active===i
      const pos=at(cardCenter(i),0)
      pos.x=(i-1)*width*stretch
      guide.visible=selected
      guide.position.copy(pos);guide.position.z=-.05
      guide.scale.x=stretch
      guide.material.opacity=reduce?.39:.365+.117*Math.sin(4*t)
      halo.visible=edge.visible=selected
      paper.material.emissive.setHex(i>n?0x181818:selected?0x656565:0x444444)
      sheet.scale.copy(size);sheet.scale.x=stretch
      if(i<n){
        sheet.position.copy(pos)
        sheet.position.x+=offset
        sheet.position.y+=lift
        sheet.position.z=.28*u
        sheet.rotation.set(-.27*u+turn*(Math.PI+.164),0,0)
      }else{
        sheet.position.copy(at(a.cards[i],held?.235:.018))
        const swing=reduce||held?0:1
        sheet.rotation.set(.22*Math.cos(t*1.83+i)*swing,.36*Math.sin(t*2.34+i)*swing,.21*Math.cos(t*2.1+i*1.7)*swing)
      }
    }
  }
}
