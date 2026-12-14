import * as T from 'three'
import {memoryAt, Aim} from './walk.ts'
import {type Hand,type Point,clamp,dist} from './game.ts'
import {type Avatar,mesh,ring,cylinder,box,glow,group,neon,bronze,steel,weld,V} from './models.ts'
import type {View} from './tracking.ts'
import type {Orun} from './orun.ts'

export type WalkInput={hands:Hand[],light:boolean,collected:number,view?:View,amount:number,point:Point,hidden:boolean}
function relic(parent:T.Group,x:number,y:number,z:number){
  const root=group(parent,x,y,z)
  const cage=group(root)
  ring(cage,bronze,.153,.016,0,false,8)
  ring(cage,steel,.124,.009,0,false,48)
  for(let i=0;i<8;i++){
    const arm=group(cage);arm.rotation.z=i*Math.PI/4
    box(arm,bronze,.021,.05,.016,0,.139,0,.005)
  }
  weld(cage)
  const gem=mesh(root,new T.OctahedronGeometry(.073),neon(0x77ffff))
  gem.scale.y=1.37
  const meter=mesh(root,new T.RingGeometry(.181,.192,60,1,Math.PI/2),neon(0xffc273))
  meter.scale.x=-1;meter.material.side=T.DoubleSide
  const halo=glow(root,0x27eaff,.89,0,0,.098)
  return {root,cage,gem,meter,halo,y}
}
export class Patrol{
  markers:ReturnType<typeof relic>[]
  rig:T.Group
  aim=new Aim()
  table:T.Group
  constructor(world:Orun,cam:T.PerspectiveCamera,rig:T.Group){
    // Same physical console as in the campaign, without the loose glassware.
    this.table=group(world.root,0,.81,-2.83)
    this.table.add(rig.clone())
    const plinth=group(this.table)
    cylinder(plinth,steel,1.61,.46,-.56,1.74,64)
    for(let i=0;i<4;i++)ring(plinth,bronze,1.68+i*.03,.03,-.422-i*.114,true)
    weld(plinth)
    glow(this.table,0x47ffff,1,0,.10,0,.39)
    this.rig=group(cam)
    this.markers=memoryAt.map(([x,y,z])=>relic(world.root,x,y,z))
  }
  restore(parent:T.Group,players:Avatar[],world:Orun){
    this.table.visible=false
    world.scan.value=0
    for(const m of this.markers)m.root.visible=false
    this.aim.step(-1,0)
    for(const a of players)parent.add(a.bracer,a.root,a.cursor,a.selection)
  }
  update(input:WalkInput,players:Avatar[],world:Orun,cam:T.PerspectiveCamera,t:number,dt:number,reduce:boolean){
    const {hands,view,point}=input
    this.table.visible=true
    const distance=Math.hypot(cam.position.x,cam.position.z+.58)
    const lift=clamp((distance-2.08)/.73)
    this.table.position.y=.81*lift*lift*(3-2*lift)
    const driver=hands.find(h=>h.active&&h.grip)??hands.find(h=>h.active&&h.side===1)??hands.find(h=>h.active)
    const aim=driver??point
    const ray=new V(aim.x,aim.y,.5).unproject(cam).sub(cam.position).normalize()
    world.scan.value=input.light&&!input.hidden?1:.0
    world.cone.value.lerp(ray,1-Math.exp(-dt*18)).normalize()
    const rig=this.rig
    rig.visible=!!view&&!input.hidden
    if(view){
      const scale=.49
      rig.scale.set(scale*1.46,scale*1.46,scale)
      rig.position.set(0,0,-2.25*scale)
      for(const [i,a] of players.entries()){
        const h=hands[i]
        if(a.root.parent!==rig)rig.add(a.bracer,a.root,a.cursor,a.selection)
        const depth=.2+h.depth*.13
        const touch=new V(h.x*cam.aspect,h.y,0).multiplyScalar(1-depth/2.25)
        a.pose(h,touch,cam.aspect,view.lean,false,t,0,dt,undefined,this.aim.hold,input.collected===31)
        a.cursor.position.set(h.x*cam.aspect*.8,h.y*.8,.45)
        a.field.visible=h.active&&h===driver
        a.field.scale.setScalar(.39);a.field.material.opacity=.49
        a.cells.forEach((c,j)=>{c.visible=true;c.material.color.set(input.collected&(1<<j)?0x63ffee:0x361509)})
        a.selection.visible=false
      }
    }
    let focus=-1
    for(const [i,m] of this.markers.entries()){
      const saved=!!(input.collected&(1<<i))
      m.root.position.y=m.y+(reduce?0:.034*Math.sin(t*2.7+i))
      const pos=m.root.getWorldPosition(new V())
      const distance=pos.distanceTo(cam.position)
      m.root.visible=!input.hidden&&distance>.4&&distance<6.3
      if(!m.root.visible)continue
      const screen=pos.project(cam)
      m.root.quaternion.copy(cam.quaternion)
      const selected=distance<3.02&&screen.z<1&&screen.z>0&&dist(screen,aim)<(view?.26:.16)
      if(selected&&(!view||driver?.open))focus=i
      m.root.scale.setScalar((saved?.71:.88)*clamp(distance/1.86,.23,1)*clamp((6.3-distance)*.86))
      m.gem.rotation.y=t*.92;m.cage.rotation.z=t*.29
      m.gem.material.color.set(saved?0x81ffba:selected?0xffc978:0x8effff)
      m.halo.material.color.copy(m.gem.material.color)
      m.halo.material.opacity=selected?.96:.49+.17*Math.sin(t*3+i)
      m.meter.geometry.setDrawRange(0,selected?6*Math.floor(this.aim.hold*60):0)
    }
    return this.aim.step(focus,dt)?focus:-1
  }
}
