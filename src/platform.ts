import * as T from 'three'
import {concourse} from './concourse.ts'
import {family} from './family.ts'
import {stationBell,door} from './bell.ts'
import {pass} from './ticket.ts'
import {latch} from './arrival.ts'
import {group,glow,mesh,soft,V} from './models.ts'
import type {stage} from './stage.ts'
import {mix,clamp,type Game,type Hand,type Point} from './game.ts'
import type {Dynamics} from './physics.ts'

export class Platform {
  root:T.Group
  hall
  bell
  doors
  family
  ticket
  lamps:T.Sprite[]=[]
  fog:T.Sprite[]=[]
  key=new T.PointLight(0xffba72,2.18,5.9)
  edge=new T.PointLight(0x5af5ff,1.62,4.8)
  travel=-11
  run=-1
  pulse=0
  constructor(parent:T.Scene){
    const root=this.root=group(parent)
    this.hall=concourse(root)
    this.bell=stationBell(root)
    this.doors=[-1,1].map(s=>door(this.hall.train,s))
    this.family=family(root)
    this.ticket=pass(root)
    this.key.position.set(-1.32,1.13,.9)
    this.edge.position.set(1.64,.75,.01)
    root.add(this.key,this.edge)
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        const light=glow(this.hall.train,i?0xffa437:0x5cffe8,2.24,s*(1.12+i*.93),i?.21:1.04,-1.106,.28)
        this.lamps.push(light)
      }
    }
    for(let i=0;i<29;i++){
      const puff=new T.Sprite(new T.SpriteMaterial({map:soft,blending:T.AdditiveBlending,transparent:true,depthWrite:false,color:i%3?0x6fd4de:0xffd493}))
      this.fog.push(puff);root.add(puff)
    }
    root.traverse(o=>{
      if(o instanceof T.Mesh&&o.material.isMeshStandardMaterial){
        o.receiveShadow=true
        if(o.parent?.parent!==parent&&o.position.z>-1.38&&o.geometry.attributes.position.count<37000)o.castShadow=true
      }
    })
  }
  smash(i:number,physics:Dynamics){
    const p=latch(i,0)
    for(const [k,part] of this.doors[i].pieces.entries()){
      physics.detach(part,1.4,new V(.78*Math.sin(k*1.05),.63*Math.cos(k*1.05),.55))
    }
    physics.fracture(new V().copy(p),0x9eeeff,22,1.02)
    this.pulse=1
  }
  update(g:Game,hands:Hand[],dt:number,t:number,reduce:boolean,set:ReturnType<typeof stage>,at:(p:Point,z?:number)=>T.Vector3){
    this.root.visible=g.landing
    if(!g.landing)return
    const first=g.kind==='bell',won=g.state==='won'
    const speed=reduce?.19:1
    if(this.run!==g.run){
      this.run=g.run
      this.travel=first?(reduce?-6.39:-13):0
      this.pulse=0
    }
    const target=first?[-6.39,-4.76,-2.98,-1.44,0][g.progress]:0
    this.travel=mix(this.travel,target,1-Math.exp(-(reduce?5:1.46)*dt))
    const train=this.hall.train
    train.position.x=this.travel
    train.position.y=speed*(Math.min(1,Math.abs(target-this.travel))*.016*Math.sin(21*t)+.002*Math.cos(t*3.8))
    this.hall.station.rotation.z=-t*.22
    this.bell(g,t,reduce)
    for(const side of this.doors)side.update(g,t,reduce)
    for(const [i,animate] of this.hall.commuters.entries())animate(t,g.kind==='ticket'?1:g.arrival.doors[i],reduce)
    this.ticket(g,hands,at,t,reduce)
    this.family(g,hands,dt,t,reduce)
    const home=g.kind==='ticket'&&won?clamp(g.since*.43):0
    const gust=g.kind==='unseal'&&won?Math.sin(clamp(g.since/2.8)*Math.PI):0
    this.pulse=clamp(this.pulse-1.67*dt)
    for(const [i,s] of this.lamps.entries())s.material.opacity=.19+.037*Math.sin(t*2.6+i)+.12*home
    for(const [i,p] of this.fog.entries()){
      const f=(t*speed*(.27+i%6*.021)+i*.617)%1
      const s=i%2===0?-1:1
      p.position.set(s*(1.22+Math.sin(i*7.32)*1.2+.39*f),-1.61+f*(1.2+.8*gust),-.94+f*.91)
      p.scale.setScalar(.81+f*1.75)
      p.material.opacity=Math.sin(Math.PI*f)*(.102+gust*.19)
    }
    this.edge.intensity=1.54+.099*Math.sin(t*2.8)+this.pulse*2.35
    this.key.intensity=2.11+home*1.87
    set.sky.intensity=.66;set.sun.intensity=1.36;set.key.intensity=1.07;set.fill.intensity=.74
    set.key.color.set(0xffd09e)
    set.sky.color.set(0xb2e3ff)
    set.sun.color.set(g.ending===1?0x7fc5ff:0xffbd72)
  }
}
