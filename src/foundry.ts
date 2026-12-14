import * as T from 'three'
import {group,mesh,cylinder,ring,sphere,box,bronze,gold,steel,dark,leather,black,neon,lit,white,cyan,amber,glow,weld,patina,V} from './models.ts'
import {fuse,wing,socket} from './archive.ts'
const pi=Math.PI,tau=pi*2
// The enamel wears through on convex edges. The oxide and machining marks
// share the same grain as the metal beneath them.
function enamel(color:number,metal=.48){
  const m=lit(color,metal,.86)
  m.map=m.bumpMap=m.roughnessMap=patina
  m.bumpScale=.0047
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec3 dn=fwidth(normal);
      float worn=smoothstep(.014,.18,length(dn)) * smoothstep(.26,.52,texture2D(map,vMapUv*3.26).r);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.32,.16),worn*.8);
      roughnessFactor=mix(roughnessFactor,.28,worn);
      #include <normal_fragment_maps>
    `)
  }
  return m
}
const paint=enamel(0x227880),rust=enamel(0xd44717),ivory=enamel(0xe1bb85),iron=enamel(0x394553)
const flame=neon(0xff531d)
export function disc(p:T.Group,m:T.Material,r:number,h:number,x:number,y:number,z:number,n=48){
  const c=cylinder(p,m,r,h,0,r,n)
  c.position.set(x,y,z);c.rotation.x=pi/2
  return c
}
function screws(p:T.Group,x:number,y:number,z:number,dx:number,dy:number,r=.018){
  for(const s of [-1,1])for(const j of [-1,1]){
    const f=group(p,x+s*dx,y+j*dy,z)
    f.rotation.z=s*j*.69+dy*3
    disc(f,black,r*1.34,.006,0,0,0,12)
    disc(f,steel,r,.013,0,0,.005,6)
    box(f,black,r*1.4,.004,.006,0,0,.011)
  }
}
function pipe(p:T.Group,m:T.Material,r:number,path:number[][]){
  const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new V(x,y,z)))
  return mesh(p,new T.TubeGeometry(curve,path.length*6,r,9,false),m)
}
export function stamp(p:T.Group,title:string,x:number,y:number,z:number,w:number,h:number,ink='#f5d499',bg='#101d21'){
  const c=document.createElement('canvas');c.width=768;c.height=144
  const ctx=c.getContext('2d')!
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)
  ctx.strokeStyle=ink;ctx.lineWidth=3
  ctx.strokeRect(7,7,754,130)
  ctx.fillStyle=ink;ctx.font='600 101px "Barlow Condensed", sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(title,384,69,713)
  for(let i=0;i<3600;i++){
    ctx.fillStyle=Math.random()<.5?'#10060032':'#ffeea70a'
    ctx.fillRect(Math.random()*768,Math.random()*144,Math.random()*7,2)
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return mesh(p,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.57,emissiveMap:map,emissive:0x6f6f6f}),x,y,z)
}
function cabinet(parent:T.Group){
  const rig=group(parent)
  box(rig,iron,7.2,5.4,.21,0,0,-.963,.09)
  for(const s of [-1,1]){
    // Pipe chases and terminal banks on either side of the central iris.
    box(rig,dark,.986,2.75,.39,s*1.156,.05,-.664,.077)
    for(let j=0;j<6;j++){
      const rail=group(rig,s*(1.526+.123*j),0,-.316-.11*(j%3))
      cylinder(rail,[bronze,paint,steel][j%3],.047,3.7,0)
      for(let i=-2;i<=2;i++){
        cylinder(rail,black,.062,.102,i*.52+.05*j)
        cylinder(rail,bronze,.068,.043,i*.52+.05*j,.068,10)
      }
    }
    for(let i=0;i<4;i++){
      box(rig,i%2?steel:paint,.122,2.64,.27,s*(.63+.046*i),0,-.46+.063*i,.032)
      pipe(rig,i%2?rust:bronze,.023,[[s*(1.49+i*.076),1.67,-.08],[s*(1.44+i*.061),.918+i*.055,-.022],[s*1.18,.836+i*.04,-.031],[s*.77,.858+i*.036,-.099],[s*.54,.695+i*.058,-.247],[s*.4,.462,-.216]])
    }
    for(const y of [-.808,.776]){
      box(rig,iron,.876,.186,.184,1.09*s,y,-.201,.036)
      for(let i=0;i<17;i++){
        box(rig,black,.028,.115,.023,s*1.09+(i-8)*.045,y,-.106,.006)
        if(i%3===0)box(rig,i%2?flame:amber,.009,.078,.005,1.09*s+(i-8)*.045,y,-.093)
      }
      screws(rig,1.09*s,y,-.104,.403,.051,.012)
    }
    for(let j=0;j<4;j++){
      const d=.027*j
      pipe(rig,[black,paint,rust,black][j],.019,[[s*.74,-.51,-.072],[s*.732,-.708,-.021+d],[s*.61,-.803+d,.073],[s*.27,-.776+d,-.12],[s*.22,-1.26,-.227]])
    }
    const post=group(rig,s*1.433,.01,-.064)
    box(post,steel,.076,1.45,.135,0,0,0,.026)
    for(let i=0;i<4;i++)box(post,i%2?bronze:dark,.086,.19,.145,0,(i-1.5)*.37,0,.017)
  }
  for(const s of [-1,1]){
    box(rig,black,.83,.93,.385,1.09*s,0,-.35,.072)
    for(const k of [-1,1]){
      box(rig,paint,.078,1.37,.32,1.09*s+.338*k,0,-.104,.024)
      box(rig,gold,.011,1.22,.013,1.09*s+.345*k,0,.064)
      box(rig,paint,.65,.156,.27,1.09*s,.593*k,-.092,.035)
    }
    screws(rig,1.09*s,0,.057,.309,.626)
  }
  // Left corrugated shutter and the sprung contacts inside.
  box(rig,black,.56,1,.036,-1.09,0,-.297)
  for(const s of [-1,1]){
    box(rig,bronze,.39,.067,.24,-1.09,.24*s,-.16,.015)
    box(rig,amber,.26,.008,.009,-1.09,.24*s,-.035)
    for(let j=0;j<3;j++)box(rig,steel,.037,.128,.188,-1.25+j*.16,.309*s,-.179,.012)
  }
  // Right fuse socket and a real slot for the breaker arm.
  box(rig,paint,.612,1.136,.16,1.09,.006,-.1,.03)
  box(rig,black,.352,.47,.026,1.09,socket.y,-.012,.013)
  for(const s of [-1,1]){
    box(rig,bronze,.45,.043,.113,1.09,socket.y+s*.236,.037,.013)
    box(rig,steel,.048,.42,.093,1.09+s*.195,socket.y,.023,.013)
    box(rig,black,.069,.49,.048,1.09+s*.11,-.335,-.011,.013)
    box(rig,bronze,.012,.49,.039,1.09+s*.16,-.335,.017)
    for(let i=0;i<12;i++)box(rig,i%3?gold:ivory,i%3?.034:.081,.005,.015,1.09+s*.223,-.545+i*.038,.005)
  }
  for(let j=0;j<5;j++)box(rig,bronze,.195,.017,.021,1.09,socket.y-.08+j*.04,.003)
  stamp(rig,'01    /    RESERVA',-1.09,-.59,.047,.465,.09)
  stamp(rig,'02    /    ENLACE',1.09,.593,.055,.465,.09)
  stamp(rig,'04    /    IGNICIÓN',1.09,-.655,.049,.414,.07,'#ffce93','#752b12')
  // Recessed cradle for the missing wing.
  disc(rig,black,.76,.082,0,0,-.731)
  for(let i=0;i<7;i++){
    ring(rig,i%2?steel:bronze,.45+.031*i,.033).position.z=-.598+i*.083
  }
  for(let i=0;i<32;i++){
    const node=group(rig);node.rotation.z=i*tau/32
    box(node,bronze,.021,.304,.053,0,.304,-.612)
    if(i%4===0)box(node,amber,.012,.146,.011,0,.324,-.58)
  }
  ring(rig,cyan,.176,.006).position.z=-.59
  ring(rig,bronze,.215,.014).position.z=-.59
  disc(rig,dark,.133,.119,0,0,-.567)
  // Upper lamps, brass sill, conduit loops.
  for(const s of [-1,1]){
    const x=s*.46
    box(rig,iron,.919,.178,.223,x,.862,-.112,.035)
    box(rig,black,.74,.117,.052,x,.858,.005,.026)
    box(rig,white,.657,.039,.012,x,.849,.035,.006)
    screws(rig,x,.864,.01,.412,.033)
    for(let i=-4;i<=4;i++)box(rig,bronze,.017,.122,.027,x+.083*i,.86,.047)
    box(rig,steel,1.816,.23,.285,s*.916,-.987,.038,.044)
    for(let i=0;i<13;i++){
      const mark=box(rig,i%3===0?rust:black,.052,.082,.012,s*.916+.128*(i-6),-.947,.185)
      mark.rotation.z=.554
    }
  }
  box(rig,iron,3.29,.203,.176,0,-.888,-.125,.034)
  box(rig,bronze,3.14,.025,.103,0,-.802,-.023,.007)
  box(rig,dark,1.23,.134,.089,0,-.827,.023,.032)
  stamp(rig,'ORUN    •    TALLER     07',0,-.826,.072,.677,.105)
  screws(rig,0,-.825,.067,.556,.023,.012)
  weld(rig)
}
function mechanism(parent:T.Group){
  const shutter=group(parent,-1.09,-.263,.132)
  const mask=group(shutter)
  box(mask,iron,.593,.974,.072,0,.267,-.119,.031)
  for(let j=0;j<12;j++){
    box(mask,j===0?rust:paint,.552,.062,.066,0,-.162+j*.078,-.073,.013)
    box(mask,steel,.491,.005,.012,0,-.184+j*.078,-.034)
  }
  for(const s of [-1,1]){
    box(mask,bronze,.057,.14,.144,s*.183,0,-.034,.014)
    const chevron=box(mask,ivory,.211,.038,.018,.085*s,.575,-.026)
    chevron.rotation.z=-s*.557
  }
  stamp(mask,'B – 07',0,.326,-.033,.317,.095)
  box(mask,steel,.46,.085,.086,0,0,0,.028)
  box(mask,black,.31,.097,.085,0,0,.019,.028)
  weld(mask)
  const grip=neon(0x63faff)
  box(shutter,grip,.278,.032,.016,0,.003,.064,.007)
  const sw=group(parent,1.09,-.133,.141)
  const hand=group(sw)
  for(const s of [-1,1]){
    box(hand,bronze,.047,.074,.17,.11*s,0,-.069,.01)
    box(hand,steel,.088,.128,.065,.11*s,0,-.107,.021)
  }
  box(hand,rust,.44,.115,.083,0,0,0,.035)
  for(let i=-4;i<=4;i++)box(hand,black,.016,.08,.019,i*.042,0,.034)
  weld(hand)
  const pull=neon(0x421605)
  box(sw,pull,.278,.026,.011,0,0,.046)
  const port=neon(0x372205)
  for(const s of [-1,1]){
    box(parent,port,.292,.013,.007,1.09,socket.y+s*.228,.099)
    box(parent,port,.013,.37,.007,1.09+s*.18,socket.y,.078)
  }
  return {shutter,sw,grip,pull,port}
}
function vault(parent:T.Group){
  const hatch=group(parent)
  const hub=group(hatch)
  disc(hub,iron,.664,.119,0,0,-.2)
  disc(hub,paint,.608,.086,0,0,-.121)
  for(const [r,m,z,t] of [[.652,bronze,-.108,.019],[.618,steel,-.093,.016],[.498,gold,-.051,.008],[.473,black,-.057,.016],[.284,bronze,-.046,.014],[.249,black,-.048,.015]] as const)
    ring(hub,m,r,t,0,false,96).position.z=z
  for(let i=0;i<48;i++){
    const pad=group(hub)
    pad.rotation.z=i*tau/48
    box(pad,i%3?steel:ivory,.013,i%3?.025:.052,.026,0,.536,-.071)
    if(i%4===0){
      box(pad,iron,.113,.103,.064,0,.618,-.099,.012)
      disc(pad,black,.032,.023,0,.618,-.057,12)
      disc(pad,bronze,.025,.028,0,.618,-.045,6)
      box(pad,black,.025,.004,.006,0,.618,-.031)
    }
  }
  for(let i=0;i<6;i++){
    const plate=group(hub);plate.rotation.z=i*pi/3
    box(plate,iron,.121,.117,.034,0,.346,-.072,.014)
    box(plate,black,.078,.084,.037,0,.35,-.062,.009)
    for(let j=0;j<4;j++)box(plate,steel,.063,.008,.009,0,.318+.02*j,-.044)
  }
  weld(hub)
  const turn=group(hatch)
  const wheel=group(turn)
  disc(wheel,steel,.197,.142,0,0,-.021)
  disc(wheel,bronze,.153,.057,0,0,.063)
  disc(wheel,black,.128,.053,0,0,.087)
  disc(wheel,paint,.113,.045,0,0,.105,8)
  for(let j=0;j<5;j++){
    const spoke=group(wheel);spoke.rotation.z=tau*j/5-pi/2
    box(spoke,bronze,.059,.263,.064,0,.283,.018,.012)
    box(spoke,black,.021,.203,.008,0,.282,.051)
    disc(spoke,steel,.048,.087,0,.407,.02)
    disc(spoke,gold,.026,.016,0,.407,.063,8)
  }
  ring(wheel,rust,.41,.039,0,false,88).position.z=.021
  ring(wheel,gold,.403,.007,0,false,88).position.z=.057
  disc(wheel,bronze,.046,.15,.409,0,.12)
  disc(wheel,leather,.065,.116,.409,0,.189)
  disc(wheel,gold,.064,.019,.409,0,.237)
  stamp(wheel,'III',0,0,.131,.125,.066)
  weld(wheel)
  const pommel=neon(0x13424b)
  disc(turn,pommel,.044,.014,.409,0,.25)
  const charge=mesh(hatch,new T.RingGeometry(.557,.572,120,1,pi/2),neon(0xffbd50),0,0,-.021)
  const locked=ring(hatch,neon(0x882f09),.235,.006)
  const lights=[]
  for(let i=0;i<5;i++){
    const x=.127*(i-2)
    disc(parent,black,.041,.026,x,.714,-.083)
    lights.push(disc(parent,neon(0x332013),.026,.015,x,.714,-.058))
  }
  return {hatch,turn,pommel,charge,locked,lights}
}
export function replacement(fin:T.Group){
  const feather=group(fin)
  disc(feather,steel,.079,.12,-.204,0,0)
  disc(feather,gold,.058,.012,-.204,0,.067)
  disc(feather,cyan,.038,.021,-.204,0,.08)
  for(let i=0;i<5;i++){
    const rib=group(feather,-.174,.036-i*.018)
    rib.rotation.z=.266-i*.135
    const len=.468-i*.046
    box(rib,i%2?bronze:gold,len,.057,.064,len*.5,0,-.008*i,.019)
    box(rib,paint,len*.7,.041,.012,len*.58,0,.031-i*.008,.003)
    box(rib,cyan,len*.39,.009,.009,len*.56,0,.04-i*.008)
  }
  weld(feather)
  glow(fin,0x47f7ff,.43,-.204,0,.091,.57)
  return fin
}
export function workshopModel(parent:T.Group){
  const wall=group(parent)
  cabinet(wall)
  const hardware=mechanism(wall),lock=vault(wall)
  const cell=group(wall,fuse.x,fuse.y,fuse.z)
  const battery=group(cell)
  cylinder(battery,black,.098,.403,0,.098,10)
  for(const s of [-1,1]){
    cylinder(battery,steel,.118,.042,.154*s,.118,12)
    cylinder(battery,gold,.104,.014,.186*s)
    cylinder(battery,bronze,.067,.036,.199*s)
    cylinder(battery,white,.112,.008,.123*s)
  }
  for(let j=0;j<9;j++){
    const strip=group(battery)
    strip.rotation.y=tau*j/9
    box(strip,cyan,.055,.231,.016,0,0,.094,.004)
    box(strip,bronze,.016,.235,.015,.034,0,.097)
  }
  weld(battery)
  glow(cell,0x29faff,.733,0,0,.136,.54)
  const fin=group(wall,wing.x,wing.y,wing.z)
  replacement(fin)
  const beacon=glow(parent,0x4cefff,.42)
  const halo=glow(parent,0xffb328,.72)
  wall.traverse(p=>{
    if(p instanceof T.Mesh&&p.material.isMeshStandardMaterial)p.castShadow=p.receiveShadow=true
  })
  return {wall,cell,fin,beacon,halo,...hardware,...lock}
}
