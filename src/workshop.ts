import * as T from 'three'
import {clamp,mix,type Game,type Hand} from './game.ts'
import {group,glow,V,ring,neon,box,amber} from './models.ts'
import {workshopModel} from './foundry.ts'
import {joint,socket} from './archive.ts'
import type {stage} from './stage.ts'

const ease=(n:number)=>clamp(n)**2*(3-2*clamp(n))
export class Workshop{
  root:T.Group
  assembly:ReturnType<typeof workshopModel>
  torch=new T.SpotLight(0xffecc5,4.8,5.4,.456,.82,2)
  focus=new V()
  arc:T.Mesh
  motes:T.Sprite[]=[]
  lamps:T.Sprite[]=[]
  pulse:T.Sprite
  constructor(scene:T.Scene){
    const p=this.root=group(scene)
    const m=this.assembly=workshopModel(p)
    for(let i=0;i<2;i++)this.lamps.push(glow(m.wall,0xffab46,1.55,i?.46:-.46,.858,.082,.29))
    for(let i=0;i<14;i++)this.motes.push(glow(p,0xffc156,.071))
    this.pulse=glow(p,0x58eaff,.78)
    this.arc=ring(p,neon(0xffd477),.133,.004)
    const arrow=group(m.shutter,0,.167,-.011)
    for(const s of [-1,1])box(arrow,amber,.109,.012,.01,s*.041,.016).rotation.z=-s*.612
    this.torch.position.set(.3,.27,1.91)
    this.torch.castShadow=true
    this.torch.shadow.mapSize.set(1024,1024)
    this.torch.shadow.camera.near=.25
    this.torch.shadow.bias=-.00042
    this.torch.shadow.normalBias=.003
    p.add(this.torch,this.torch.target)
  }
  update(g:Game,hands:Hand[],set:ReturnType<typeof stage>,dt:number,t:number,reduce:boolean){
    const state=g.workshop,k=state.step,a=this.assembly
    const done=k===5
    const shift=state.rise
    const target=state.handle
    const wave=reduce?.4:.5+.5*Math.cos(4.8*t)
    const socketing=k===1||k===3
    const amount=Math.abs(state.turn)/(Math.PI*1.5*(g.assisted?.46/.75:1))
    a.wall.position.y=3.96*shift
    a.shutter.position.y=-.263+state.lift*.865
    a.sw.position.y=-.133-state.lever*.426
    a.turn.rotation.z=state.turn
    a.hatch.position.set(0,state.door*1.525,.31*ease(state.door*4))
    a.charge.scale.x=state.turn>0?1:-1
    a.charge.geometry.setDrawRange(0,Math.floor(clamp(amount)*120)*6)
    ;(a.locked.material as T.MeshBasicMaterial).color.set(k<2?0xd23306:k===2?0x21efff:0x60ffae)
    a.cell.position.copy(state.cell)
    a.cell.rotation.set(0,t*.72,k===1?state.rotation:0)
    a.fin.position.copy(state.fin)
    a.fin.rotation.z=k===3?state.rotation:0
    a.fin.visible=k<=3
    a.grip.color.set(k===0?0x67ffff:0x1e4143)
    a.pommel.color.set(k===2?0x67ffff:0x433125)
    a.port.color.set(k<1?0x76330a:k===1?0xffbe42:0x56fff7)
    a.pull.color.set(k===4?0x67ffff:k>4?0xffba4c:0x8a240c)
    a.lights.forEach((bulb,i)=> (bulb.material as T.MeshBasicMaterial).color.set(i<k?0x59ffef:i===k?0xffb84d:0x271b15))
    a.beacon.visible=k<5&&g.state==='live'&&(k!==3||state.door>.92)
    a.beacon.position.copy(target);a.beacon.position.z+=k===1?.14:k===2?.131:.089
    a.beacon.scale.setScalar((state.near?.41:.23)+.18*wave)
    a.beacon.material.opacity=state.grip?.24:.69
    a.halo.visible=this.arc.visible=socketing&&a.beacon.visible
    if(socketing){
      a.halo.position.copy(k===1?socket:joint)
      a.halo.position.z+=.119
      this.arc.position.copy(a.halo.position)
      const f=1+.14*wave-.41*state.snap
      this.arc.scale.set(f,k===1?f*1.42:f,1)
      a.halo.material.opacity=.4+wave*.38
    }
    const pull=state.grip!==0
    for(const [i,tip] of this.motes.entries()){
      tip.visible=!reduce&&pull&&socketing
      if(!tip.visible)continue
      const u=(t*.83+i/14)%1
      tip.position.lerpVectors(target,a.halo.position,u)
      tip.position.y+=Math.sin(u*Math.PI)*.27
      tip.material.opacity=Math.sin(u*Math.PI)
    }
    const h=hands.find(h=>h.active&&h.side===state.grip)||hands.find(h=>h.active&&h.side===state.near)||hands.find(h=>h.active)
    const pos=h&&g.state==='live'?state.ray(h,-.05):{x:-.64,y:.11,z:0}
    this.focus.lerp(pos,1-Math.exp(-dt*14))
    this.torch.target.position.copy(this.focus)
    this.torch.position.x=this.focus.x*.61-.43
    this.torch.position.y=this.focus.y*.55+.37
    this.torch.intensity=(3.05+1.25*Number(k>1))*(1-shift)
    const {sun,sky,fill,key,world}=set
    sun.intensity*=shift
    sky.intensity*=.49+.51*shift
    key.intensity*=.51+.49*shift
    fill.intensity*=.68
    const roomEnergy=.4+.57*Number(k>=2)
    this.lamps.forEach((s,i)=>s.material.opacity=(roomEnergy+.08*Math.sin(t*11+i))*.48)
    const nim=world.nim
    const fly=k===3?ease((state.time-.24)/1.02):k>3?1:0
    nim.visible=fly>.001
    const lift=done?ease(state.time/1.72):0
    const land=done?ease((state.time-3.58)/2.6):0
    const bob=(reduce?.004:.026)*Math.cos(t*3.3)
    const x=mix(mix(-1.93,-.991,fly),-.04,lift)+1.25*land
    const y=.037+bob+lift*(.053+.034*Math.cos(t*2))+land*.068
    const z=.366+.138*lift-land*1.55
    nim.position.set(x,y,z).sub(world.root.position)
    nim.rotation.set(k<4?.23:-.047,.29-.57*lift,.09*Math.sin(4*t)+.16*(1-fly))
    world.joints.get('NimFinR')!.visible=k>=4
    world.guidePower.value=k<4?.035:k===4?.32:1+.51*g.articulation
    world.shutter.value=k<4?.05:k===4?.31:1
    world.guidePos.value.copy(nim.position).add(world.root.position)
    this.pulse.visible=k>=4
    this.pulse.position.set(x,y-.087,z+.022)
    this.pulse.material.opacity=done?.47+.32*g.articulation:.26+.13*wave
  }
}
