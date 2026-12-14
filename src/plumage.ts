import * as T from 'three'
import {group,mesh,ring,box,sphere,bronze,black,dark,steel,gold,white,lit,patina,weld} from './models.ts'
const pi=Math.PI
const enamel=lit(0x077379,.48,.23),copper=lit(0xe57029,.63,.3),ivory=lit(0xeacc96,.41,.35)
for(const m of [enamel,copper,ivory]){
  m.map=m.bumpMap=patina;m.bumpScale=.0023
}
// A chased metal feather with a laminated edge. The long axis is local Y.
function feather(m:T.Material,p:T.Group,r:number,h:number,lean:number,z:number){
  const shape=new T.Shape()
  shape.moveTo(-r*.72,0)
  shape.lineTo(-r,h*.25)
  shape.quadraticCurveTo(-r*.94,h*.72,r*lean,h)
  shape.quadraticCurveTo(r,h*.52,r,h*.29)
  shape.lineTo(r*.81,h*.063)
  shape.lineTo(.27*r,0);shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth:.021,bevelEnabled:true,bevelSegments:1,bevelThickness:.008,bevelSize:.005,curveSegments:6})
  mesh(p,geo,m,0,0,z)
}
export function wings(parent:T.Group,fire:T.MeshBasicMaterial){
  const arms=[-1,1].map(s=>{
    const pivot=group(parent,s*.263,.024,-.062)
    pivot.scale.x=s
    const spine=group(pivot)
    box(spine,bronze,.477,.141,.132,.211,.023,0,.043).rotation.z=.13
    box(spine,enamel,.36,.103,.139,.248,.021,.01,.023)
    for(let i=0;i<6;i++)box(spine,gold,.023,.094,.149,.134+i*.045,.029,.009).rotation.z=-.3
    for(const [x,r] of [[.123,.105],[.462,.098]]){
      sphere(spine,steel,r,x,.053,.041)
      ring(spine,gold,r*.77,.011).position.set(x,.053,.113)
      sphere(spine,fire,.034,x,.053,.14)
    }
    weld(spine)
    const hinge=group(pivot,.47,.052,0)
    const feathers=[]
    const variants=[.896,.82,.752,.666,.577,.444]
    for(let i=0;i<6;i++){
      const f=group(hinge,.026*i,-i*.012,-.109+i*.037)
      const len=variants[i]
      feather(gold,f,.096,len,.79,0)
      feather(i===0?copper:enamel,f,.084,len*.93,.79,.016)
      feather(i===0?ivory:bronze,f,.062,len*.82,.59,.031)
      feather(dark,f,.038,len*.73,.65,.044)
      box(f,fire,.012,len*.352,.012,.009,len*.325,.073).rotation.z=-.04
      for(let k=0;k<3;k++)box(f,ivory,.025,.012,.016,.027,len*(.575+.039*k),.069).rotation.z=.35
      ring(f,bronze,.055,.013).position.set(0,.069,.079)
      sphere(f,gold,.032,0,.069,.078)
      weld(f)
      feathers.push(f)
    }
    return {pivot,hinge,feathers,s}
  })
  return (t:number,spread:number,motion:number,dip:number)=>{
    for(const {pivot,hinge,feathers,s} of arms){
      const flap=Math.sin(t*3.13+s*.08)*motion
      pivot.rotation.z=s*(.43-.64*spread+.17*flap-.41*dip)
      pivot.rotation.y=s*(.31-.2*spread+motion*.096*Math.cos(t*2.64))
      hinge.rotation.z=.25*spread-.15*flap+.12*dip
      for(const [i,f] of feathers.entries()){
        f.rotation.z=-1.21-.363*(1-spread)-i*(.21+.102*spread)+.078*Math.sin(t*3.13-i*.54)*motion
        f.rotation.x=-.14+.068*i-.24*dip
        f.rotation.y=-.43+.09*Math.cos(t*2.4-i*.19)*motion
      }
    }
  }
}

export function plumage(parent:T.Group,fire:T.MeshBasicMaterial){
  const core=group(parent)
  sphere(core,black,.329).scale.z=.806
  for(let j=0;j<8;j++)ring(core,j%2?bronze:steel,.309+.028*Math.sin(j*.45),.016).position.z=-.18+j*.041
  for(const [r,z,m] of [[.34,.11,gold],[.317,.128,enamel],[.298,.153,gold],[.247,.186,steel],[.262,.19,copper],[.239,.224,fire]] as const){
    ring(core,m,r,.016,0,false,56).position.z=z
  }
  for(let i=0;i<36;i++){
    const tooth=group(core);tooth.rotation.z=i*pi/18
    box(tooth,i%3?black:ivory,.019,.058,.019,0,.287,.176)
    if(i%3===0)sphere(tooth,gold,.012,0,.316,.181)
    if(i%2===0)box(tooth,fire,.012,.074,.043,0,.348,.042)
  }
  weld(core)
  const plates=[]
  for(let i=0;i<9;i++){
    const mount=group(parent);mount.rotation.z=i*2*pi/9
    const casing=group(mount,0,.286,.054)
    box(casing,bronze,.166,.134,.206,0,.061,0,.023)
    feather(gold,casing,.116,.269,0,.076)
    feather(i%3?copper:ivory,casing,.096,.239,0,.095)
    feather(enamel,casing,.076,.2,0,.109)
    feather(fire,casing,.026,.154,0,.135)
    box(casing,steel,.21,.044,.042,0,.028,.154,.009)
    for(const d of [-1,1])sphere(casing,gold,.013,d*.063,.03,.183)
    // Five pieces have an additional crust from the salt storm.
    if(i%2===0)for(let j=-1;j<=1;j++){
      const shard=mesh(casing,new T.OctahedronGeometry(.071),j?ivory:gold,j*.047,.114+j*.024,.148)
      shard.scale.set(.61,1.43,.9);shard.rotation.z=-j*.284
    }
    weld(casing);plates.push(casing)
  }
  return plates
}

export function optic(parent:T.Group,fire:T.MeshBasicMaterial){
  const eye=group(parent,0,0,.199)
  const rim=group(eye)
  sphere(rim,steel,.239).scale.z=.673
  for(const [r,z,m] of [[.226,.077,bronze],[.206,.104,ivory],[.191,.122,black],[.172,.15,gold],[.151,.17,enamel]] as const)
    ring(rim,m,r,.017,0,false,48).position.z=z
  for(let i=0;i<16;i++){
    const leaf=group(rim);leaf.rotation.z=pi*i/8
    box(leaf,i%2?gold:steel,.027,.062,.026,0,.193,.129).rotation.z=.24
  }
  weld(rim)
  const shutter=group(eye,0,0,.17)
  sphere(shutter,fire,.147).scale.z=.322
  const lens=group(shutter,0,0,.04)
  sphere(lens,black,.113).scale.z=.353
  ring(lens,fire,.072,.005).position.z=.034
  sphere(lens,white,.029,-.037,.035,.037)
  sphere(lens,white,.009,-.012,.053,.038)
  sphere(lens,fire,.012,.043,-.038,.035)
  weld(lens)
  const brows=[-1,1].map(s=>{
    const brow=group(eye,s*.138,.149,.159)
    brow.rotation.z=-s*.91
    feather(bronze,brow,.055,.284,0,0)
    feather(gold,brow,.036,.251,0,.023)
    box(brow,fire,.012,.142,.012,0,.095,.047)
    weld(brow)
    return brow
  })
  return {eye,lens,shutter,brows}
}
