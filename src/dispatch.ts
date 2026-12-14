import * as T from 'three'
import {group,box,mesh,ring,sphere,glow,weld,bronze,steel,gold,black,dark,amber,cyan,lit,neon,patina} from './models.ts'
import {clamp,type Game} from './game.ts'
import {dispatchSign,signalStep} from './line.ts'

function enamel(parent:T.Group,w:number,h:number,x:number,y:number,z:number){
  const panel=document.createElement('canvas')
  panel.width=768
  panel.height=Math.round(panel.width*h/w)
  const tex=new T.CanvasTexture(panel)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false})
  mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z)
  const ctx=panel.getContext('2d')!
  return {ctx,tex,H:panel.height}
}

// Brass destination indicator above the original arch. Its number never
// changes. Only the drum on the right is wired to the relays in the desk.
function indicator(parent:T.Group){
  const pivot=group(parent,0,4.94,-9.50)
  const casework=group(pivot)
  for(const side of [-1,1]){
    box(casework,bronze,.082,.54,.1,side*.93,.42,0)
    box(casework,steel,.183,.14,.21,side*1.41,0,0,.024)
    for(const d of [-1,1])box(casework,gold,.047,.205,.023,side*(1.29+d*.037),0,.108)
  }
  box(casework,bronze,2.63,.542,.173,0,0,0,.07)
  box(casework,black,2.48,.452,.03,0,0,.09,.028)
  box(casework,gold,2.21,.016,.036,0,.241,.092)
  for(let j=-1;j<=1;j++)box(casework,amber,.046,.025,.032,j*.08,-.242,.089)
  weld(casework)
  const {ctx:c,tex,H}=enamel(pivot,2.393,.391,0,0,.111)
  let previous=''
  return (label:string)=>{
    if(label===previous)return
    previous=label
    c.fillStyle='#101d20';c.fillRect(0,0,768,H)
    c.fillStyle='#e4a554';c.fillRect(7,5,162,H-10)
    c.fillStyle='#34251c';c.textAlign='center';c.textBaseline='middle'
    c.font='bold 100px monospace';c.fillText('03',88,H*.54)
    c.fillStyle=label==='VÍA LIBRE'?'#78ffd4':label==='ALERTA'?'#ff7847':'#ffdd9a'
    c.font='bold 89px monospace';c.fillText(label.split('').join(label.length<7?' ':''),468,H*.556,554)
    c.fillStyle='#080b0a87';c.fillRect(0,H*.5,768,4)
    tex.needsUpdate=true
  }
}

// A pair of glazed safety shutters. The old routing diagrams remain
// behind the glass during the second half of the rescue.
function shutter(parent:T.Group,side:number){
  const pivot=group(parent,side*3.12,0,-4.98)
  pivot.scale.set(.8,.96,.8)
  pivot.rotation.y=-side*.52
  const frame=group(pivot)
  const lacquer=lit(0x244444,.55,.38)
  for(const s of [-1,1]){
    const x=1.23*s
    box(frame,black,.191,5.76,.34,x,2.95,0,.028)
    box(frame,bronze,.144,5.72,.32,x,2.91,.063,.033)
    box(frame,steel,.12,5.28,.18,x,2.82,.161)
    box(frame,amber,.023,3.12,.015,x,2.46,.257)
    for(let j=0;j<7;j++){
      box(frame,bronze,.214,.106,.395,x,.48+j*.676,.064,.019)
      box(frame,gold,.037,.037,.013,x,.48+j*.676,.269)
    }
  }
  for(const y of [.26,1.42,2.95,4.48]){
    box(frame,lacquer,2.36,.26,.19,0,y,0,.032)
    box(frame,bronze,2.36,.041,.24,0,y-.14,0)
    for(let j=-8;j<=8;j++)box(frame,j%3?steel:gold,.075,.033,.018,j*.122,y,.106)
  }
  for(let j=0;j<15;j++){
    box(frame,steel,2.39,.028,.061,0,.39+j*.27,.017)
    if(j%3===0)box(frame,bronze,2.39,.017,.051,0,.445+j*.27,.018)
  }
  for(let j=-7;j<=7;j++)box(frame,lacquer,.144,.77,.107,j*.15,.874,.054)
  box(frame,bronze,1.66,.85,.216,0,2.18,.123,.072)
  box(frame,dark,1.58,.774,.135,0,2.18,.205,.037)
  for(let i=0;i<8;i++){
    const s=i<4?1:-1
    box(frame,black,.144,.16,.21,.994*s,1.87+i%4*.203,.072,.018)
    box(frame,i%3?amber:cyan,.088,.018,.036,.994*s,1.87+i%4*.203,.172)
  }
  weld(frame)
  const tint=new T.MeshBasicMaterial({color:0x102a35,transparent:true,opacity:.67,depthWrite:false,side:T.DoubleSide})
  mesh(pivot,new T.PlaneGeometry(2.38,4.28),tint,0,2.33,-.028)
  const {ctx:c,tex,H}=enamel(pivot,1.463,.679,0,2.18,.277)
  let previous=-1
  return (amount:number,step:number,progress:number,repair:number)=>{
    pivot.position.y=(1-amount)*4.89
    const key=step*100+progress+1000*repair
    if(previous===key)return
    previous=key
    c.fillStyle='#0d1c22';c.fillRect(0,0,768,H)
    c.fillStyle='#6fa59c20'
    for(let j=0;j<24;j++)c.fillRect(j*32,0,1,H)
    for(let j=0;j<12;j++)c.fillRect(0,j*32,768,1)
    c.font='bold 46px monospace';c.fillStyle='#ffc880'
    c.fillText(repair>=0?(side<0?'NIM  /  RESERVA':'HELIO  /  VISIÓN'):side<0?'03  /  OCASO':'03  /  VELO',46,67)
    c.strokeStyle='#609898';c.lineWidth=6
    c.beginPath();c.moveTo(44,93);c.lineTo(724,93);c.stroke()
    if(repair>=0){
      const f=(side<0?4-repair:repair)/4
      for(let i=0;i<4;i++){
        c.fillStyle=i>=f*4?'#223941':side<0?'#ffc65c':'#70fff1'
        c.fillRect(53+i*112,143,97,112)
      }
      c.font='bold 68px monospace'
      c.fillStyle=f>0?'#e8ffff':'#ff8352'
      c.fillText(25*Math.round(f*4)+'%',516,222)
    }else if(side<0){
      c.lineWidth=12;c.lineJoin='round'
      c.beginPath();c.moveTo(43,166);c.lineTo(272,166);c.lineTo(382,260);c.lineTo(720,260);c.stroke()
      c.strokeStyle=step>=3?'#71f5df':'#785335'
      c.beginPath();c.moveTo(220,166);c.lineTo(720,166);c.stroke()
      for(const [x,y] of [[94,166],[264,166],[474,260],[646,166]]){
        c.beginPath();c.arc(x,y,22,0,Math.PI*2)
        c.fillStyle=x===646&&step<3?'#ff8b3d':'#d4fff9';c.fill()
      }
    }else{
      for(let j=0;j<12;j++){
        const cap=3+Math.round(2*Math.sin(j*.63+progress*.28))
        for(let k=0;k<6;k++){
          c.fillStyle=k>=cap?'#214557':k>3?'#ffc461':'#6ce1d9'
          c.fillRect(55+j*56,267-25*k,40,17)
        }
      }
    }
    for(let j=0;j<12;j++){
      c.fillStyle=j<progress?'#ffc887':'#25404a'
      c.fillRect(52+j*56,312,44,12)
    }
    tex.needsUpdate=true
  }
}

function tunnel(parent:T.Group){
  const shell=group(parent,5.32,.317,-23.60)
  const masonry=lit(0x9e5b3e,.13,.85),stone=lit(0xc48656,.13,.81)
  masonry.map=stone.map=patina
  const warm=masonry.color.clone(),honey=stone.color.clone(),night=new T.Color(0x21243e),ash=new T.Color(0x414662)
  for(const s of [-1,1]){
    box(shell,masonry,6,.721,.23,3,.36,.702*s)
    box(shell,steel,6,.092,.24,3,.046,.704*s)
  }
  for(let j=0;j<13;j++){
    const arch=group(shell,0,.719,0)
    arch.rotation.x=(j-6)*Math.PI/13
    box(arch,masonry,6,.219,.174,3,.708,0)
    box(arch,stone,.22,.267,.181,0,.722,0,.016)
    box(arch,bronze,.09,.059,.152,-.109,.607,0)
  }
  // Continuous sill ties the façade into the piers of the viaduct.
  box(shell,masonry,6.12,.402,1.99,2.94,-.209,0,.042)
  box(shell,stone,6.18,.071,2.022,2.94,-.396,0,.019)
  for(const x of [1.08,3.64,6.2]){
    box(shell,masonry,.544,1.83,1.768,x,-1.298,0,.053)
    box(shell,stone,.706,.29,1.889,x,-.518,0,.036)
    box(shell,bronze,.543,.076,1.793,x,-.746,0)
  }
  for(let j=0;j<7;j++){
    box(shell,stone,.367,1.51,.148,j*.94,.425,.876,.018)
    box(shell,masonry,.417,.174,.217,j*.94,.02,.874,.021)
    for(let k=0;k<4;k++)box(shell,bronze,.378,.013,.163,j*.94,.211+k*.192,.877)
    if(j<6){
      box(shell,dark,.56,.255,.023,j*.94+.47,.578,.827)
      for(let n=0;n<5;n++)box(shell,bronze,.546,.019,.062,j*.94+.47,.483+n*.048,.849)
    }
    box(shell,bronze,.449,.109,.207,j*.94,1.118,.89)
    box(shell,amber,.18,.047,.025,j*.94,1.124,1.002)
  }
  weld(shell)
  return (dusk:number)=>{
    stone.color.copy(honey).lerp(ash,dusk)
    masonry.color.copy(warm).lerp(night,dusk)
  }
}

function semaphore(parent:T.Group){
  const post=group(parent,3.36,.33,-23.095)
  box(post,bronze,.104,1.36,.104,0,.68,0)
  box(post,steel,.235,.324,.21,0,.14,0,.024)
  box(post,dark,.35,.81,.18,0,1.105,0,.074)
  for(const y of [.88,1.105,1.33]){
    const socket=group(post,0,y,.09)
    ring(socket,bronze,.11,.021)
    box(socket,black,.256,.022,.122,0,.117,.044)
  }
  weld(post)
  const lenses=[0x6bffd5,0xffac3b,0xff4624].map((color,i)=>{
    const lens=neon(color)
    sphere(post,lens,.091,0,.88+i*.225,.101)
    const halo=glow(post,color,1.08,0,.88+i*.225,.24)
    return {lens,halo,color}
  })
  return (step:number,t:number,reduce:boolean)=>{
    const lit=step===4?0:step===3?1:2
    lenses.forEach(({lens,halo,color},i)=>{
      lens.color.setHex(i===lit?color:0x2a2223)
      halo.visible=i===lit
      halo.material.opacity=reduce?.73:.76+.18*Math.cos(t*3.7)
    })
  }
}

export class Dispatch{
  gates?:ReturnType<typeof shutter>[]
  walls:T.Group
  sign:ReturnType<typeof indicator>
  mast:ReturnType<typeof semaphore>
  tunnel:ReturnType<typeof tunnel>
  constructor(parent:T.Group){
    this.walls=group(parent)
    this.sign=indicator(parent)
    this.mast=semaphore(parent)
    this.tunnel=tunnel(parent)
  }
  update(g:Game|undefined,t:number,reduce:boolean,dusk:number){
    this.tunnel(dusk)
    const step=signalStep(g)
    this.mast(step,t,reduce)
    this.sign(dispatchSign(g))
    this.walls.visible=!!g?.dispatch
    if(!this.walls.visible||!g)return
    if(!this.gates)this.gates=[-1,1].map(s=>shutter(this.walls,s))
    const opening=g.kind==='choice'&&g.state==='won'
    const lowering=g.level===10&&g.state==='intro'
    const a=reduce?1:clamp(g.since/1.25),slide=a*a*(3-2*a)
    const amount=opening?1-slide:lowering?slide:1
    this.walls.visible=amount>.002
    for(const gate of this.gates)gate(amount,step,Math.round(12*g.progress/g.trial[2]),g.kind==='core'?g.progress-9:-1)
  }
}
