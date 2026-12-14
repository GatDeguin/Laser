import * as T from 'three'
import {glove,articulate,padCenter} from './glove.ts'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {clamp,mix,type Hand} from './game.ts'
const pi=Math.PI, tau=pi*2
export const V=T.Vector3
export function group(parent:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
export function mesh<G extends T.BufferGeometry,M extends T.Material>(p:T.Object3D,geo:G,mat:M,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);p.add(m);return m
}
export function cylinder(p:T.Object3D,m:T.Material,r:number,h:number,y:number,r2=r,seg=32){
  return mesh(p,new T.CylinderGeometry(r,r2,h,seg),m,0,y,0)
}
export function ring(p:T.Object3D,m:T.Material,r:number,t:number,y=0,flat=false,n=64){
  const o=mesh(p,new T.TorusGeometry(r,t,6,n),m,0,y)
  if(flat)o.rotation.x=pi/2
  return o
}
export function sphere(p:T.Object3D,m:T.Material,r:number,x=0,y=0,z=0){
  return mesh(p,new T.SphereGeometry(r,20,14),m,x,y,z)
}
export function box(p:T.Object3D,m:T.Material,w:number,h:number,d:number,x=0,y=0,z=0,round=0){
  return mesh(p,round?new RoundedBoxGeometry(w,h,d,2,round):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export const lit=(color:number,metalness=.7,roughness=.37)=>new T.MeshStandardMaterial({color,metalness,roughness})
export const neon=(color:number)=>new T.MeshBasicMaterial({color,toneMapped:false})
export const bronze=lit(0xa66b3c,.82,.35),gold=lit(0xffc06b,.88,.27),steel=lit(0x665f59,.8,.29),dark=lit(0x242328,.6,.43),leather=lit(0x221e20,.18,.52),black=lit(0x100f12,.04,.75)
export const cyan=neon(0x77ffff),amber=neon(0xffc166),white=neon(0xfff9e3),red=neon(0xff5430)
// Correlated grain and fine machining scratches on the metal, rougher weave on the gloves.
function grain(){
  const n=256,data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++){
    const line=Math.random()<.07?.69:.95
    for(let x=0;x<n;x++){
      const o=(y*n+x)*4
      data[o]=data[o+1]=data[o+2]=(170+Math.random()*83)*line+16*Math.cos((x+y)*pi)
      data[o+3]=255
    }
  }
  const tex=new T.DataTexture(data,n,n)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,2);tex.needsUpdate=true
  return tex
}
const texture=grain()
export const patina=new T.TextureLoader().load('./art/patina.png')
patina.wrapS=patina.wrapT=T.RepeatWrapping
patina.anisotropy=4
for(const mat of [leather,black,bronze,gold,steel,dark]){
  const fabric=mat===leather||mat===black
  mat.map=fabric?texture:patina
  mat.bumpMap=mat.map;mat.bumpScale=fabric?.004:.0026
  if(!fabric){
    mat.roughnessMap=patina
    mat.roughness=mat===gold?.49:mat===steel?.64:mat===bronze?.79:.94
    if(mat===steel||mat===gold){
      mat.bumpMap=texture
      mat.bumpScale=mat===gold?.00066:.00154
    }
    mat.color.multiplyScalar(1.52)
  }
}
// Batch rigid parts by material, while retaining joint pivots.
export function weld(g:T.Group){
  g.updateWorldMatrix(true,true)
  const inv=g.matrixWorld.clone().invert(),sets=new Map<T.Material,T.BufferGeometry[]>()
  g.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    const geo=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,obj.matrixWorld))
    if(!sets.has(obj.material))sets.set(obj.material,[])
    sets.get(obj.material)!.push(geo)
    obj.geometry.dispose()
  })
  g.clear()
  for(const [mat,geos] of sets){
    const geo=mergeGeometries(geos)!
    mesh(g,geo,mat)
    geos.forEach(geo=>geo.dispose())
  }
}
function haloTexture(){
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d')!,grad=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.08,.83],[.2,.44],[.42,.155],[.72,.038],[1,0]])grad.addColorStop(r,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
export const soft=haloTexture()
export function glow(p:T.Object3D,color:number,size:number,x=0,y=0,z=0,alpha=.88){
  const s=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:alpha,toneMapped:false}))
  s.position.set(x,y,z);s.scale.setScalar(size);p.add(s);return s
}
export function hilt(p:T.Object3D){
  const g=group(p)
  cylinder(g,steel,.038,.408,0)
  cylinder(g,black,.04,.221,-.018)
  for(let i=0;i<13;i++)cylinder(g,i%4?leather:bronze,.042,.011,-.122+i*.017)
  for(const [y,r,h,m] of [[-.213,.045,.044,bronze],[-.192,.047,.009,gold],[-.169,.041,.03,dark],[-.16,.043,.007,cyan],[-.142,.047,.014,gold],[.105,.046,.026,bronze],[.124,.045,.01,gold],[.145,.044,.014,cyan],[.17,.052,.03,steel],[.199,.054,.03,bronze],[.219,.058,.009,gold],[.224,.043,.008,black],[.23,.03,.008,cyan]] as const)cylinder(g,m,r,h,y)
  for(let j=0;j<12;j++){
    const l=group(g);l.rotation.y=tau*j/12
    box(l,dark,.011,.036,.006,0,.187,.052)
    box(l,gold,.009,.032,.004,0,-.214,.044)
  }
  sphere(g,amber,.014,0,.105,.045)
  weld(g)
  return g
}
const fabric=new T.MeshStandardMaterial({vertexColors:true,map:texture,bumpMap:texture,bumpScale:.003,roughness:.65,metalness:.09})
const alloy=new T.MeshStandardMaterial({vertexColors:true,map:patina,bumpMap:patina,bumpScale:.0016,roughnessMap:patina,roughness:.87,metalness:.71})
const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
function arm(p:T.Group){
  const sleeve=new T.Group()
  cylinder(sleeve,leather,.1,1,-.5,.14,28)
  for(let i=0;i<20;i++){
    const t=i/20,r=.10+t*.04
    cylinder(sleeve,i%5===0?black:leather,r+.005,.042,-t-.025,r+.009,28)
  }
  weld(sleeve)
  const seal=sphere(p,leather,.076,0,-.006)
  seal.scale.y=.89
  cylinder(p,dark,.087,.26,-.197,.11,24)
  for(const [y,r] of [[-.018,.085],[-.054,.09],[-.28,.108],[-.32,.115]]){
    cylinder(p,bronze,r+.005,.034,y)
    cylinder(p,gold,r+.006,.006,y-.014)
  }
  for(let i=0;i<12;i++){
    const band=group(p);band.rotation.y=tau*i/12
    box(band,i%3?steel:bronze,.044,.19,.009,0,-.163,.098,.004).rotation.x=-.085
    box(band,i%3?dark:cyan,.01,.079,.008,0,-.175,.104).rotation.x=-.085
  }
  for(const s of [-1,1]){
    for(let i=0;i<12;i++){
      const hinge=group(p)
      hinge.rotation.y=s*.725
      box(hinge,i%3?dark:bronze,.022,.008,.009,0,-.092-.014*i,.103+i*.001,.002)
    }
  }
  weld(p)
  sleeve.position.y=-.288
  p.add(sleeve)
  return sleeve
}
export class Avatar {
  root:T.Group
  bracer:T.Group
  fingers:T.Bone[][]
  handle=new V()
  sleeve:T.Group
  cursor:T.Group
  cross:T.Group
  cells:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>[]=[]
  field:T.Sprite
  selection:T.Group
  face:T.Group
  iris=neon(0x48fff8)
  dial:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>
  target=0
  readonly side:number
  constructor(parent:T.Group,side:number){
    this.root=group(parent);this.side=side
    this.root.scale.x=side
    this.fingers=glove(this.root,[fabric,alloy,light])
    this.bracer=group(parent)
    this.bracer.scale.set(.87,.92,.87)
    this.sleeve=arm(this.bracer)
    this.face=group(this.bracer,0,-.168,.108)
    const mount=group(this.face)
    for(const [r,z,m] of [[.061,0,leather],[.055,.008,bronze],[.048,.014,steel],[.045,.016,black]] as const){
      const part=cylinder(mount,m,r,.013,0,r,32)
      part.rotation.x=pi/2;part.position.z=z
    }
    for(let i=0;i<24;i++){
      const tick=group(mount,0,0,.023);tick.rotation.z=i*tau/24
      box(tick,i%3?steel:gold,.002,i%3?.004:.008,.003,0,.039)
    }
    for(const s of [-1,1]){
      const band=group(mount,0,s*.064,-.001)
      box(band,leather,.047,.024,.009)
      box(band,bronze,.039,.005,.007,0,0,.006)
    }
    weld(mount)
    this.dial=mesh(this.face,new T.RingGeometry(.026,.031,60,1,pi/2),this.iris,0,0,.024)
    this.dial.material.side=T.DoubleSide;this.dial.scale.x=-1
    mesh(this.face,new T.OctahedronGeometry(.014),this.iris,0,0,.027)
    this.selection=group(parent)
    for(let i=0;i<4;i++){
      const guide=mesh(this.selection,new T.RingGeometry(.135,.14,14,1,i*pi/2,.81),this.iris)
      guide.rotation.z=.36
    }
    this.selection.visible=false
    for(let j=-2;j<=2;j++){
      const node=mesh(this.bracer,new T.BoxGeometry(.009,.014,.006),neon(0xffc56a),j*.015,-.063,.096)
      this.cells.push(node)
    }
    this.field=glow(this.root,0x0fefff,.44,0,.038,.068)
    this.cursor=group(parent)
    this.cross=group(this.cursor)
    ring(this.cross,white,.033,.0026)
    for(let i=0;i<4;i++){
      const g=group(this.cross);g.rotation.z=i*pi/2
      box(g,cyan,.003,.018,.003,0,.043,0)
    }
    sphere(this.cross,white,.006)
    weld(this.cross)
    glow(this.cursor,0x36eefa,.18)
  }
  pose(h:Hand,at:T.Vector3,aspect:number,lean:number,saber:boolean,time:number,angle:number,dt:number,grip?:{p:T.Vector3,r:number,roll:number,strength:number,knob?:boolean},progress=0,restored=false){
    this.root.visible=this.bracer.visible=true
    this.iris.color.set(grip?0xffb04b:restored?0x66ffc0:0x4cefff)
    this.dial.geometry.setDrawRange(0,6*Math.round(60*clamp(grip?.strength??progress)))
    this.target=mix(this.target,grip?.strength??0,1-Math.exp(-dt*28))
    const s=this.side,tilt=h.active?h.tilt*.58:s*.36
    this.cursor.visible=h.active
    this.cursor.position.copy(at)
    this.cursor.position.z=.42
    this.cross.rotation.z=h.grip?pi*.25:0
    const center=this.root.position
    const pose=h.active?h.pose:undefined
    const hold=saber?1:this.target
    const radius=saber?.042:grip?.r??.075
    const pinch=articulate(this.fingers,h,hold,radius,pose?0:Math.sin(time*1.63+s)*.016)
    const q=new T.Quaternion()
    if(pose){
      const axis=(i:number)=>new V().fromArray(pose.axes,i)
      q.setFromRotationMatrix(new T.Matrix4().makeBasis(axis(0),axis(3),axis(6)))
    }else{
      q.setFromEuler(new T.Euler(-.23+h.depth*.21,s*.28+(h.roll??0)*.61,tilt,'ZXY'))
    }
    if(saber||grip){
      const roll=saber?angle:grip!.roll
      // Align the four knuckles along the object's axis. The contact frame
      // is independent from the wrist so the handle stays on the aim ray.
      const close=new T.Quaternion()
      if(grip?.knob){
        close.setFromEuler(new T.Euler(-.39,s*1.12,s*.75,'ZXY'))
      }else{
        close.setFromEuler(new T.Euler(-2.16,0,roll-s*pi/2,'ZXY'))
        close.multiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),s*(saber?.48:.58)))
      }
      q.slerp(close,hold)
    }
    const delta=this.root.quaternion.angleTo(q)
    const rate=pose?14+Math.min(21,delta*31):24
    this.root.quaternion.slerp(q,saber?1:1-Math.exp(-dt*rate))
    const scale=1.19+.064*hold
    this.root.scale.set(s*scale,scale,scale)
    const tip=padCenter(this.fingers[1],1)
    if(pinch>0)tip.lerp(padCenter(this.fingers[0],0),pinch*.5)
    this.cross.scale.setScalar(h.grip?.53:pose?.72:.89)
    const offset=tip.multiply(this.root.scale).applyQuaternion(this.root.quaternion)
    // Place the marker just beyond the gloved index. Limit the correction
    // when the index folds into a fist to keep the palm from jumping.
    const rest=new V(-s*.037,.158,0).applyQuaternion(this.root.quaternion)
    const detail=pose?mix(.86,.27,pose.fold):h.grip?.21:.72
    rest.lerp(offset,mix(detail,1,pinch))
    center.set(at.x-rest.x,at.y-rest.y-.024*(1-pinch),.2+h.depth*.13-clamp(rest.z,-.083,.089))
    if(!h.active)center.y+=.025*Math.sin(time*1.2+s)
    if(saber||grip){
      this.handle.set(at.x+Math.sin(angle)*.49,at.y-Math.cos(angle)*.49,.238)
      const anchor=saber?this.handle:grip!.p
      const next=new V(0,-.038,radius+.054).applyQuaternion(q)
      if(grip?.knob)next.z+=.033
      center.lerp(next.add(anchor),hold)
      if(hold>.23&&!saber)this.cursor.visible=false
    }
    const wrist=new V(0,-.099*scale,0).applyQuaternion(this.root.quaternion).add(center)
    const guess=mix(s*aspect*.82,at.x,.48-hold*.27)
    const elbowX=h.elbow?mix(guess,s*aspect*clamp(h.elbow.x*s,.25,1),.32):guess
    const elbow=new V(elbowX+lean*.27,-1.38+(h.elbow?.y??0)*.14,.82)
    const axis=wrist.clone().sub(elbow)
    this.bracer.position.copy(wrist)
    // Only the fabric sleeve extends to the elbow. The metal cuff and its
    // circular instrument have fixed dimensions, including at full reach.
    this.sleeve.scale.y=Math.max(.23,axis.length()/.92-.28)
    this.bracer.quaternion.setFromUnitVectors(new V(0,1,0),axis.normalize())
  }
}
