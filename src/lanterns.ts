import * as T from 'three'
import {group,box,mesh,sphere,ring,glow,cylinder,bronze,gold,steel,black,weld,neon,white,V} from './models.ts'
import {clamp,dist,bladePath,sweep,type Hand,type Point,type Game} from './game.ts'
import type {Dynamics} from './physics.ts'
import type {Orun} from './orun.ts'
const tau=2*Math.PI
const sunset=0xff9a30,ocean=0x32efff
function pendant(parent:T.Group,side:number){
  const pivot=group(parent)
  const frame=group(pivot)
  const lamp=group(pivot,0,-1.27)
  const enamel=neon(sunset)
  pivot.scale.setScalar(.88)
  cylinder(frame,black,.012,1.1,-.55)
  for(let j=0;j<10;j++)cylinder(frame,j%2?bronze:steel,.022,.042,-.93+j*.091)
  cylinder(frame,bronze,.048,.12,-1.03,.021)
  cylinder(frame,steel,.155,.104,-1.095,.039,12)
  ring(frame,gold,.147,.011,-1.133,true,12)
  cylinder(frame,gold,.056,.047,-1.152,.132,12)
  for(let j=0;j<12;j++){
    const rail=group(frame);rail.rotation.y=j*tau/12
    box(rail,j%3?bronze:gold,.011,.277,.014,0,-1.27,.125)
    box(rail,black,.023,.081,.033,0,-1.107,.089).rotation.x=-1.12
    sphere(rail,bronze,.013,0,-1.405,.121)
  }
  for(const y of [-1.15,-1.18,-1.361,-1.406])ring(frame,bronze,.127,.009,y,true,12)
  cylinder(frame,steel,.105,.047,-1.425,.14,12)
  ring(frame,gold,.098,.009,-1.448,true,12)
  cylinder(frame,bronze,.028,.113,-1.5,.077,12)
  sphere(frame,gold,.028,0,-1.563)
  weld(frame)
  const film=new T.MeshPhysicalMaterial({metalness:.24,clearcoat:1,clearcoatRoughness:.11,roughness:.23,color:sunset,emissive:sunset,emissiveIntensity:.46})
  const panes=Array.from({length:6},(_,i)=>{
    const panel=group(lamp);panel.rotation.y=i*tau/6
    for(const sign of [-1,1]){
      const leaf=group(panel);leaf.rotation.y=sign*tau/24
      box(leaf,film,.063,.238,.009,0,0,.119,.003)
      for(let k=-2;k<=2;k++){
        const slot=box(leaf,k%2?enamel:white,.011,.028,.005,0,.04*k,.125)
        slot.rotation.z=sign*(k%2?.43:-.43)
      }
    }
    weld(panel)
    return panel
  })
  cylinder(lamp,enamel,.089,.24,0)
  const halo=glow(lamp,sunset,.96,0,0,.152,.63)
  const bulb=new T.PointLight(sunset,.48,3.45)
  parent.add(bulb)
  const level=mesh(lamp,new T.RingGeometry(.185,.193,64),neon(ocean),0,0,.181)
  level.visible=false
  return {side,pivot,frame,lamp,bulb,panes,film,enamel,halo,level,angle:0,speed:0,time:0,lit:false,broken:false,latched:false}
}
export class Lanterns{
  lights
  world:Orun
  run=-1
  path:Point[]=[]
  strike=(side:number,broken:boolean,pair:boolean)=>{}
  constructor(parent:T.Group,world:Orun){
    this.world=world
    this.lights=[pendant(parent,-1),pendant(parent,1)]
    for(const p of this.lights)p.frame.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true})
  }
  update(g:Game,hands:Hand[],cam:T.Camera,t:number,dt:number,sim:Dynamics,reduced:boolean){
    const enabled=!g.landing&&!g.garden&&!g.archive&&!g.exterior&&!g.aboard
    const h=hands.find(k=>k.active&&k.side===g.dominant)??hands.find(k=>k.active)
    const path=g.saber&&g.state==='live'&&h?bladePath(h,g.aspect):[]
    const reset=g.run!==this.run
    if(reset){this.path=[];this.run=g.run}
    for(const [i,o] of this.lights.entries()){
      if(reset){
        o.angle=o.time=o.speed=0
        o.latched=o.lit=o.broken=false
      }
      o.pivot.visible=enabled
      const energy=this.world.fire.value[i]
      energy.setRGB(0,0,0)
      o.bulb.intensity=0
      if(!enabled)continue
      o.speed+=(-7.8*o.angle-1.07*o.speed+.115*Math.sin(1.72*t+4*i)+o.side*.37*g.damage)*dt
      o.angle=clamp(o.angle+o.speed*dt,-.57,.57)
      o.pivot.position.set(o.side*g.aspect*1.097,1.966,-1.075)
      o.pivot.rotation.z=o.angle*(reduced?.13:1)
      o.frame.rotation.y=o.lamp.rotation.y=.23*Math.sin(t*.48+i)
      o.lamp.visible=!o.broken
      if(o.broken)continue
      const pos=o.lamp.getWorldPosition(new V()),p=pos.clone().project(cam)
      const touch=g.state==='live'&&hands.some(hand=>hand.active&&hand.open&&!sim.holds(hand.side)&&dist(hand,p)<(g.mode==='camera'?.214:.149))
      if(!touch)o.latched=false
      o.time=clamp(o.time+(touch&&!o.latched?dt*1.94:-dt*4.15))
      o.level.visible=o.time>.03
      if(o.level.visible)o.level.geometry.setDrawRange(0,Math.floor(o.time*64)*6)
      if(o.time>=1){
        o.time=0;o.latched=true;o.lit=!o.lit;o.speed=-o.side*.67
        const pair=!g.tuned&&this.lights.every(a=>a.lit&&!a.broken)
        if(pair){this.world.greeting=1;g.tune()}
        this.strike(o.side,false,pair)
      }
      const center=this.world.pendant.value[i]
      center.copy(pos)
      const cut=this.path.length===path.length&&path.some((v,j)=>dist(v,this.path[j])>dt*1.09&&sweep(v,this.path[j],p)<.103)
      if(cut){
        o.broken=true;o.speed=-1.27*o.side
        for(const [j,panel] of o.panes.entries()){
          const dir=new V(Math.sin(j*tau/6),Math.cos(j*tau/3)*.5,0)
          sim.detach(panel,1.28,dir)
        }
        sim.fracture(pos,o.lit?ocean:sunset,18,1.16)
        o.lamp.visible=false
        this.strike(o.side,true,false)
        continue
      }
      const hue=o.lit?ocean:sunset
      o.bulb.color.set(hue);o.film.emissive.set(hue);o.film.color.set(hue);o.enamel.color.set(hue)
      const power=.84+.082*Math.sin(t*4.21+i)+.038*Math.cos(t*5.78+i)+.63*o.time
      o.halo.material.color.set(hue);o.halo.material.opacity=power*.67
      o.bulb.position.copy(pos)
      o.bulb.intensity=power*.73
      energy.copy(o.bulb.color).multiplyScalar(power*1.87)
    }
    this.path=path
  }
}
