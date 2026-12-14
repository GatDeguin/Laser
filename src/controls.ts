import * as T from 'three'
import {box,ring,mesh,neon,sphere,group,glow,weld,black,bronze,gold,steel,white,amber,dark,red,cyan,V} from './models.ts'
import {clamp,type Game,type Point} from './game.ts'
import {notches,plugs,stops,dockWindow,paths,lanes} from './expedition.ts'
import type {Dynamics} from './physics.ts'
const tau=Math.PI*2
const lime=neon(0x53ffaf)
const shell=neon(0x041018)

function knob(parent:T.Group,c:T.Material){
  const m=group(parent),fixed=group(m)
  for(const [r,mat,z] of [[.109,steel,0],[.083,bronze,.016],[.071,c,.021],[.043,gold,.047]] as const)ring(fixed,mat,r,.012).position.z=z
  const bed=mesh(fixed,new T.CylinderGeometry(.1,.09,.04,24),black)
  bed.rotation.x=Math.PI/2
  sphere(fixed,c,.039,0,0,.048)
  weld(fixed)
  glow(m,c===cyan?0x08fffb:0xffb432,.55,0,0,.081,.72)
  return m
}
function power(parent:T.Group){
  const root=group(parent),frame=group(root)
  box(frame,bronze,.274,1.213,.136,0,.049,-.083,.026)
  box(frame,dark,.24,1.18,.14,0,.049,-.072,.015)
  box(frame,black,.054,1.03,.09,0,.049,-.02)
  for(let i=0;i<23;i++){
    const y=.043*i-.397
    for(const s of [-1,1])box(frame,i%5?gold:white,.044,.009,.012,.073*s,y,.012)
  }
  for(const y of notches)for(const s of [-1,1]){
    box(frame,steel,.07,.061,.101,.168*s,y,-.045,.01)
    box(frame,amber,.05,.007,.013,.17*s,y,.012)
  }
  const track=group(root)
  box(track,amber,.344,.016,.014,0,0,.022)
  for(const s of [-1,1])mesh(track,new T.ConeGeometry(.062,.092,4),amber,.24*s,0,.015).rotation.z=s*Math.PI/2
  const handle=knob(root,cyan)
  box(handle,bronze,.397,.081,.039,0,0,-.021,.014)
  for(const s of [-1,1]){
    box(handle,black,.12,.118,.105,.156*s,0,-.018,.026)
    box(handle,cyan,.021,.087,.113,.176*s,0,-.018)
  }
  glow(track,0xffbb25,.93,0,0,.039,.44).scale.y=.17
  weld(frame)
  return {root,track,handle}
}
function crystals(parent:T.Group){
  const root=group(parent),body=group(root)
  const faces=new T.MeshPhysicalMaterial({color:0x58ceff,metalness:.54,roughness:.14,clearcoat:1,side:T.DoubleSide,flatShading:true})
  const fragments:T.Group[]=[]
  const point=(j:number)=>{
    j=j%8
    const ang=tau*j/8
    return new V(.227*Math.cos(ang),.274*Math.sin(ang),.096*Math.sin(j*7.5))
  }
  const front=new V(.019,-.032,.18),rear=new V(-.01,.07,-.161)
  for(let j=0;j<8;j++){
    const sector=group(body),a=point(j),b=point(j+1)
    const geom=new T.BufferGeometry().setFromPoints([front,a,b,rear,b,a,a,front,rear,b,rear,front])
    geom.computeVertexNormals()
    mesh(sector,geom,faces)
    sector.add(new T.LineSegments(new T.EdgesGeometry(geom),new T.LineBasicMaterial({color:0x8dfbff})))
    fragments.push(sector)
  }
  const aura=glow(root,0x5bcfff,1,0,0,.114,.6)
  const halo=ring(root,cyan,.331,.004)
  const core=sphere(root,white,.047)
  return {root,body,fragments,aura,halo,core,faces}
}

// Damped position-based cable. Two fixed endpoints and a 90 Hz constraint solve.
class Cable {
  root:T.Group
  links:T.InstancedMesh
  p: T.Vector3[]=[]
  old:T.Vector3[]=[]
  time=0
  tmp=new V()
  joint=new T.Object3D()
  constructor(parent:T.Group){
    this.root=group(parent)
    this.links=new T.InstancedMesh(new T.CylinderGeometry(.024,.024,1,10),new T.MeshStandardMaterial({roughness:.33,metalness:.42}),24)
    this.links.frustumCulled=false
    for(let i=0;i<=24;i++){
      this.p.push(new V());this.old.push(new V())
      if(i<24)this.links.setColorAt(i,new T.Color(i%4===0?0xc89b54:i%2?0x116c84:0x17c5da))
    }
    this.root.add(this.links)
  }
  tick(dt:number,a:T.Vector3,b:T.Vector3,reset:boolean){
    if(reset)for(let j=0;j<=24;j++){
      this.p[j].lerpVectors(a,b,j/24)
      this.p[j].y-=.27*Math.sin(Math.PI*j/24)
      this.old[j].copy(this.p[j])
    }
    const p=this.p,v=this.tmp
    const length=Math.max(a.distanceTo(b),1.86)/24
    this.time+=dt
    while(this.time>=1/90){
      this.time-=1/90
      for(let j=1;j<24;j++){
        v.copy(p[j]).sub(this.old[j]).multiplyScalar(.94)
        this.old[j].copy(p[j])
        p[j].add(v);p[j].y-=.00144
      }
      for(let k=0;k<10;k++){
        p[0].copy(a);p[24].copy(b)
        for(let j=0;j<24;j++){
          v.subVectors(p[j+1],p[j])
          const d=v.length()||1
          v.multiplyScalar((1-length/d)*.5)
          p[j].add(v);p[j+1].sub(v)
          p[j].y=Math.max(-.73,p[j].y)
        }
      }
    }
    p[0].copy(a);p[24].copy(b)
    for(let j=0;j<24;j++){
      const o=this.joint
      o.position.lerpVectors(p[j],p[j+1],.5)
      o.scale.y=p[j].distanceTo(p[j+1])+.01
      o.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,v.subVectors(p[j+1],p[j]).normalize())
      o.updateMatrix()
      this.links.setMatrixAt(j,o.matrix)
    }
    this.links.instanceMatrix.needsUpdate=true
  }
}
function wires(parent:T.Group){
  const root=group(parent),start=knob(root,cyan),end=knob(root,amber)
  const coil=new Cable(root),hazard=group(root)
  const bolt=mesh(hazard,new T.OctahedronGeometry(.083),red)
  for(let i=0;i<3;i++){
    const r=ring(hazard,i===2?white:red,.122+i*.008,.006,0,false,8)
    r.rotation.x=i*.6;r.rotation.y=i*.78
  }
  const arc=glow(hazard,0xff3300,.69,0,0,.14)
  return {root,start,end,coil,hazard,bolt,arc}
}
function wayfinder(parent:T.Group){
  const root=group(parent)
  const cursors=[-1,0,1].map(()=>knob(root,amber))
  const cursor=mesh(root,new T.ConeGeometry(.047,.091,4),cyan)
  return {root,cursors,cursor}
}
function brake(parent:T.Group){
  const root=group(parent),rail=group(root)
  box(rail,black,1.94,.215,.09,0,0,-.078,.041)
  for(const s of [-1,1]){
    box(rail,bronze,1.88,.027,.076,0,s*.109,-.052)
    for(let i=-16;i<=16;i++)box(rail,i%4?steel:white,.009,i%4?.041:.063,.014,i*.052,.078*s,-.019)
  }
  weld(rail)
  const band=group(root)
  box(band,amber,.98,.038,.023)
  for(const s of [-1,1])box(band,amber,.027,.186,.022,.486*s)
  const arm=knob(root,cyan)
  return {root,band,arm,rail}
}

export class Controls{
  power
  rock
  signal
  circuit
  brake
  arc
  crack:T.LineSegments
  last=-1
  wireKey=''
  constructor(root:T.Group){
    this.power=power(root)
    this.rock=crystals(root)
    this.circuit=wires(root)
    this.signal=wayfinder(root)
    this.brake=brake(root)
    this.arc=mesh(root,new T.RingGeometry(.141,.151,96),lime)
    const cracks:T.Vector3[]=[]
    for(let j=0;j<10;j++){
      let a=new V()
      for(let k=1;k<=6;k++){
        const phi=.63*j+.115*Math.sin(4*j+12*k),r=.065*k*(1+.34*Math.cos(2*j))
        const b=new V(Math.cos(phi)*r,Math.sin(phi)*r,0)
        cracks.push(a,b)
        if(k===4)cracks.push(b,b.clone().add(new V(Math.sin(2*j)*.13,Math.cos(2*j)*.13,0)))
        a=b
      }
    }
    this.crack=new T.LineSegments(new T.BufferGeometry().setFromPoints(cracks),new T.LineBasicMaterial({color:0xbeecff,transparent:true,opacity:.55}))
    root.add(this.crack)
  }
  smash(dynamics:Dynamics){
    const rock=this.rock
    if(!rock.root.visible)return
    rock.fragments.forEach((piece,j)=>{
      const angle=tau*(j+.5)/8
      const dir=new V(Math.cos(angle),Math.sin(angle),0).applyQuaternion(rock.body.quaternion)
      dynamics.detach(piece,1.63,dir)
    })
  }
  update(g:Game,dt:number,t:number,reduce:boolean,at:(p:Point,z?:number)=>T.Vector3){
    const {power:p,rock:r,signal:s,circuit:w,brake:b,arc}=this
    const a=g.targets[0],n=g.progress
    if(g.run!==this.last){this.crack.visible=false;this.last=g.run}
    p.root.visible=!!a&&g.kind==='throttle'
    r.root.visible=!!a&&g.kind==='ice'
    s.root.visible=!!a&&g.kind==='switch'
    w.root.visible=!!a&&g.kind==='wire'
    b.root.visible=!!a&&g.kind==='dock'
    arc.visible=false
    if(!a){this.wireKey='';return}
    const marker=at(a,.069)
    if(p.root.visible){
      p.track.position.copy(at({x:0,y:notches[n]},.04))
      p.handle.position.copy(marker)
    }
    if(s.root.visible){
      s.cursors.forEach((o,i)=>{
        o.position.copy(at({x:lanes*(i-1),y:-.413},-.085))
        o.visible=i-1===paths[n]
      })
      s.cursor.position.copy(at({x:g.track*lanes,y:-.532},.07))
      s.cursor.material=a.hot?lime:cyan
    }
    if(r.root.visible){
      r.root.position.copy(at(a,-.19))
      r.root.scale.setScalar(.61+.54*a.depth)
      r.body.rotation.set(.26*Math.sin(t),.42*Math.sin(t*.85),t*.37)
      r.fragments.forEach((o,i)=>{
        const angle=tau*(i+.5)/8
        o.position.set(Math.cos(angle),Math.sin(angle),0).multiplyScalar(.002+a.fill*.049)
      })
      r.faces.emissive.setRGB(.041*a.fill,.55*a.fill,.8*a.fill)
      r.halo.material=a.fill>.85?lime:cyan
      r.core.scale.setScalar(.46+2*a.fill)
      r.aura.material.opacity=.39+.4*a.fill
    }
    if(w.root.visible){
      const [x,y]=plugs[n]
      const key=g.run+'/'+n
      w.coil.tick(dt,at({x:x*1.44,y:y-.23},-.178),at(a,.008),this.wireKey!==key)
      this.wireKey=key
      w.start.position.copy(marker)
      w.end.position.copy(at(g.route[0],.033))
      w.hazard.position.copy(at(g.route[1]))
      w.hazard.rotation.set(.18*Math.sin(t*3),t*1.44,t*2.78)
      w.arc.material.opacity=reduce?.6:.74+.23*Math.sin(25*t)
    }
    if(b.root.visible){
      b.root.position.y=a.y
      b.rail.scale.x=g.aspect/1.77
      b.band.position.x=(stops[n]-.5)*.99*g.aspect
      b.band.scale.x=2*dockWindow(g)*.99*g.aspect
      b.arm.position.set(marker.x,0,.068)
      b.arm.scale.setScalar(a.hot?1.24:1)
    }
    if(a.fill>0){
      arc.visible=true;arc.position.copy(at(a,.169))
      arc.scale.setScalar(r.root.visible?1.94:1)
      arc.geometry.setDrawRange(0,Math.round(96*a.fill)*6)
    }
  }
}
