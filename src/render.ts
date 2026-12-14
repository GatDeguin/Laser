import * as T from 'three'
import {setupDirector} from './director.ts'
import type {Film} from './film.ts'
import {Platform} from './platform.ts'
import {latch} from './arrival.ts'
import {prism} from './prism.ts'
import {Diorama} from './diorama.ts'
import {Conservatory} from './botany.ts'
import {Patrol,type WalkInput} from './patrol.ts'
import {replacement} from './foundry.ts'
import {Workshop} from './workshop.ts'
import {Lanterns} from './lanterns.ts'
import {Cab} from './cab.ts'
import {Optics} from './optics.ts'
import {Instruments} from './instruments.ts'
import {Weather} from './atmosphere.ts'
import {Dynamics} from './physics.ts'
import {stage} from './stage.ts'
import {Avatar,mesh,group,V,box,ring,steel,bronze,cyan,white,amber,gold,red,sphere,glow,neon,soft,weld,hilt,lit,cylinder} from './models.ts'
import {clamp,mix,dist,bladeAngle,type Game,type Effect,type Target,type Point,type Hand} from './game.ts'
import type {View} from './tracking.ts'
const pi=Math.PI,tau=pi*2
const aqua=0x0aeaff,heat=0xff5325,honey=0xffaf36
class Marker {
  base:T.Group
  disc:T.Group
  frame:T.Group
  inner:T.Group
  gem:T.Group
  crystal:ReturnType<typeof prism>
  arc:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>
  halo:T.Sprite
  beam:T.Sprite
  heart:T.Mesh
  beat:T.Mesh
  innerMat=neon(0x8dffff)
  constructor(parent:T.Group){
    this.base=group(parent)
    const disc=this.disc=group(this.base)
    const frame=this.frame=group(disc)
    ring(frame,bronze,.96,.059)
    ring(frame,this.innerMat,1,.012)
    ring(frame,this.innerMat,1.19,.008)
    for(let i=0;i<36;i++){
      const slot=group(frame)
      slot.rotation.z=i*tau/36
      box(slot,i%3?this.innerMat:gold,i%3?.018:.082,i%3?.074:.17,.062,0,1.08,0)
      if(i%9===0){
        const needle=mesh(slot,new T.OctahedronGeometry(.13),gold,0,1.22)
        needle.scale.set(.63,1.63,.45)
      }
    }
    weld(frame)
    const inner=this.inner=group(disc)
    ring(inner,steel,.775,.058)
    ring(inner,this.innerMat,.694,.019)
    for(let i=0;i<6;i++){
      const n=group(inner);n.rotation.z=i*pi/3
      box(n,gold,.162,.09,.12,0,.776,0)
    }
    weld(inner)
    this.beat=ring(this.base,this.innerMat,1.08,.04)
    this.heart=sphere(disc,this.innerMat,.32)
    sphere(disc,white,.19,0,0,.229)
    const gem=this.gem=group(this.base)
    this.crystal=prism(gem)
    this.arc=mesh(this.base,new T.RingGeometry(1.31,1.398,96,1,pi/2),neon(0xffe697),0,0,.02)
    this.arc.scale.x=-1
    this.arc.material.side=T.DoubleSide
    this.halo=glow(this.base,aqua,5.2,0,0,.44)
    this.beam=glow(this.base,aqua,3,0,0,.42)
    this.beam.scale.set(6,.16,1)
  }
  show(o:Target,p:T.Vector3,t:number,age:number){
    this.base.visible=true
    this.base.position.copy(p)
    const alarm=o.kind==='pulse'||o.kind==='bolt'||o.kind==='shelter', crystal=['slice','shard','sling','protect','shelter'].includes(o.kind)
    const hot=o.hot
    const color=alarm?heat:((['rune','relay','tempo'].includes(o.kind)&&hot)||['slice','protect'].includes(o.kind)||o.kind==='choice'&&o.id>0)?honey:aqua
    this.beat.visible=o.kind==='tempo'
    if(this.beat.visible)this.beat.scale.setScalar(Math.max(1,3.45-3.8*o.depth))
    this.innerMat.color.set(hot?alarm?0xff8056:color===honey?0xffe1a2:0x8affff:0x316675)
    this.beam.material.color.set(color)
    this.halo.material.color.set(color)
    this.halo.material.opacity=hot?.83+.17*Math.sin(t*5):.09
    this.beam.visible=hot
    this.frame.rotation.z=t*.54+o.fill*2.14
    this.inner.rotation.set(t*1.36,.4,t*.85)
    this.gem.rotation.set(.25,t*2,t*.48)
    this.disc.visible=!crystal&&o.kind!=='hilt'
    this.gem.visible=crystal
    if(crystal){
      this.crystal.faces.color.set(color===honey?0xe56421:alarm?0xa83638:0x2289aa)
      this.crystal.faces.emissive.set(color)
      this.crystal.faces.emissiveIntensity=.21+.07*Math.sin(t*4.4)
      this.crystal.core.color.set(color===honey?0xffda74:alarm?0xff6148:0x88ffff)
    }
    this.heart.scale.setScalar(alarm?1.55:1)
    this.base.scale.setScalar(o.size*Math.min(1,.15+age*5)*(1+.067*Math.sin(o.fill*pi)))
    if(o.kind==='tempo'&&!hot)this.innerMat.color.set(0xff5e39)
    if(o.kind==='protect')this.halo.material.opacity=.99
    this.arc.geometry.setDrawRange(0,Math.round(clamp(o.fill)*96)*6)
  }
}
class Sparks {
  sparks:T.Points
  xyz=new Float32Array(1200*3)
  rgb=new Float32Array(1200*3)
  vel=new Float32Array(1200*3)
  life=new Float32Array(1200)
  index=0
  waves:T.Mesh[]=[]
  constructor(parent:T.Scene){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(this.xyz,3).setUsage(T.DynamicDrawUsage))
    geo.setAttribute('color',new T.BufferAttribute(this.rgb,3).setUsage(T.DynamicDrawUsage))
    this.sparks=new T.Points(geo,new T.PointsMaterial({vertexColors:true,size:.047,map:soft,depthWrite:false,transparent:true,blending:T.AdditiveBlending,toneMapped:false}))
    parent.add(this.sparks);this.sparks.frustumCulled=false
    for(let i=0;i<6;i++){
      const m=neon(0xffffff)
      m.transparent=true;m.blending=T.AdditiveBlending;m.depthWrite=false;m.side=T.DoubleSide
      const wave=mesh(parent,new T.RingGeometry(.981,1,64),m)
      wave.visible=false
      this.waves.push(wave)
    }
  }
  spawn(point:T.Vector3,color:number,count:number,speed:number,spread:boolean){
    const c=new T.Color(color)
    if(spread){
      const w=this.waves.find(w=>!w.visible)??this.waves[0]
      w.visible=true;w.position.copy(point);w.scale.setScalar(.09)
      const mat=w.material as T.MeshBasicMaterial
      mat.color.copy(c);mat.opacity=1
    }
    for(let i=0;i<count;i++){
      const k=this.index++%this.life.length,j=k*3
      point.toArray(this.xyz,j)
      const a=Math.random()*tau,r=speed*(Math.random()+.16)
      this.vel[j]=Math.sin(a)*r;this.vel[j+1]=Math.cos(a)*r;this.vel[j+2]=(Math.random()-.52)*speed
      this.life[k]=spread?.45+.68*Math.random():.1+Math.random()*.22
      const hot=1+Math.random()*2
      this.rgb[j]=hot*c.r;this.rgb[j+1]=hot*c.g;this.rgb[j+2]=hot*c.b
    }
  }
  tick(dt:number){
    for(let i=0;i<this.life.length;i++){
      if(this.life[i]<=0)continue
      const j=i*3
      this.life[i]-=dt;this.vel[j+1]-=dt*1.26
      for(let k=j;k<j+3;k++){
        this.xyz[k]+=this.vel[k]*dt
        this.rgb[k]*=clamp(this.life[i]*9)
      }
    }
    this.sparks.geometry.attributes.position.needsUpdate=this.sparks.geometry.attributes.color.needsUpdate=true
    for(const w of this.waves)if(w.visible){
      w.scale.addScalar(dt*1.6)
      if(((w.material as T.MeshBasicMaterial).opacity-=dt*1.75)<=0)w.visible=false
    }
  }
}
function saber(p:T.Group){
  const root=hilt(p),blade=group(root,0,.24)
  cylinder(blade,white,.017,1.23,.615)
  sphere(blade,white,.017,0,1.23,0)
  cylinder(blade,new T.MeshBasicMaterial({color:0x49ffff,transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending}),.026,1.23,.615)
  for(let i=0;i<20;i++)glow(blade,0x09edff,.315,0,.04+i*.061,.007,.49)
  glow(blade,0x4ffaff,.45,0,0,.03)
  const light=new T.PointLight(0x1affff,0,2.5,2)
  root.add(light);light.position.y=.51
  const trailMat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(0.07,.88,1.,.5*pow(1.-v.x,2.)*v.y);}'
  })
  const geo=new T.PlaneGeometry(1,1,10,1)
  const trail=mesh(p,geo,trailMat)
  trail.frustumCulled=false
  return {root,blade,light,trail}
}
export class Renderer {
  renderer:T.WebGLRenderer
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(48,16/9,.045,430)
  set:ReturnType<typeof stage>
  players:Avatar[]
  group:T.Group
  markers:Marker[]
  goal:T.Group
  fx:Sparks
  sword:ReturnType<typeof saber>
  lamp=new T.PointLight(0x2cffff,0,2)
  projectile:T.Group
  tail:T.Sprite[]=[]
  bounce=0
  origin=new V()
  time=0
  platform?:Platform
  patrol?:Patrol
  spare?:T.Group
  garden?:Conservatory
  diorama:Diorama
  workshop?:Workshop
  zoom=1
  aspect=16/9
  bladeLength=0
  history:T.Vector3[][]=[]
  lanterns:Lanterns
  cab?:Cab
  instruments:Instruments
  weather:Weather
  rainTour=false
  optics=new Optics()
  dynamics:Dynamics
  track:T.InstancedMesh
  nightTour=false
  response=0
  salute=()=>{}
  restoredSound=(x:number,done:boolean,vessel=false)=>{}
  beacons:T.Group[]=[]
  dwell=0
  greeted=false
  low=false
  constructor(canvas:HTMLCanvasElement){
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
    this.renderer.outputColorSpace=T.SRGBColorSpace
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFSoftShadowMap
    this.scene.background=new T.Color(0x090705)
    this.group=group(this.scene)
    this.diorama=new Diorama(this.group)
    this.set=stage(this.scene)
    this.scene.add(this.camera)
    this.lanterns=new Lanterns(this.set.room,this.set.world)
    this.weather=new Weather(this.scene,this.set.world)
    this.dynamics=new Dynamics(this.set)
    this.dynamics.mend=(p,done)=>{
      this.fx.spawn(p,done?honey:aqua,done?91:26,done?.99:.43,done)
      this.set.world.greeting=done?.92:.27
      this.restoredSound(p.x*.58,done,true)
    }
    for(let i=0;i<5;i++){
      const root=group(this.group),rim=group(root)
      for(let j=0;j<3;j++){
        const tick=mesh(rim,new T.RingGeometry(.106,.115,19,1,.19,1.44),cyan)
        tick.rotation.z=j*tau/3
      }
      weld(rim)
      ring(root,amber,.023,.004)
      glow(root,aqua,.25,0,0,.012,.63)
      this.beacons.push(root)
    }
    this.instruments=new Instruments(this.group)
    this.track=new T.InstancedMesh(new T.SphereGeometry(1,10,7),neon(0xffffff),110)
    this.track.frustumCulled=false
    this.group.add(this.track)
    this.players=[new Avatar(this.group,-1),new Avatar(this.group,1)]
    this.markers=[0,1,2].map(()=>new Marker(this.group))
    this.goal=group(this.group)
    mesh(this.goal,new T.RingGeometry(.133,.207,64),neon(0x29160f),0,0,-.006)
    for(const rad of [.142,.187,.198])ring(this.goal,amber,rad,.0028)
    for(let i=0;i<12;i++){
      const part=group(this.goal);part.rotation.z=i*tau/12
      box(part,white,.01,.038,.01,0,.162)
    }
    weld(this.goal)
    glow(this.goal,honey,.62,0,0,-.06,.36)
    this.sword=saber(this.group)
    this.group.traverse(o=>{if(o instanceof T.Mesh&&(o.material.isMeshStandardMaterial||o instanceof T.SkinnedMesh)){
      o.castShadow=true;o.receiveShadow=true
    }})
    this.projectile=group(this.group)
    sphere(this.projectile,white,.029)
    glow(this.projectile,heat,.44,0,0,.033,1)
    for(let j=0;j<12;j++)this.tail.push(glow(this.group,heat,.24-.016*j,0,0,0,.83-j*.055))
    this.scene.add(this.lamp)
    this.fx=new Sparks(this.scene)
    this.resize()
  }
  director?:ReturnType<typeof setupDirector>
  resize(){
    this.aspect=innerWidth/innerHeight
    this.renderer.shadowMap.autoUpdate=!this.low
    this.renderer.shadowMap.enabled=!this.low
    const cap=this.low?1024:2048
    this.renderer.setPixelRatio(Math.min(this.low?1:1.65,devicePixelRatio,cap/Math.max(innerWidth,innerHeight)))
    this.renderer.setSize(innerWidth,innerHeight,false)
  }
  at(p:Point,z=0){
    const eye=this.camera.position
    return new V(mix(p.x*this.aspect*this.zoom,eye.x,z/eye.z),mix(p.y*this.zoom,eye.y,z/eye.z),z)
  }
  project(v:View,amount:number,dt:number,shake:number){
    const cam=this.camera,eye=cam.position
    const x=(v.x+v.gx*.034)*amount+shake*Math.cos(this.time*74)*.014
    const y=(v.y+v.gy*.022)*amount+shake*Math.sin(this.time*82)*.013
    eye.set(x,y,2.25-v.z*amount)
    // Window anchored at z=0. Objects there stay exactly under the player's palm.
    const k=cam.near/eye.z
    cam.projectionMatrix.makePerspective((-this.aspect*this.zoom-x)*k,(this.aspect*this.zoom-x)*k,(this.zoom-y)*k,(-this.zoom-y)*k,cam.near,cam.far)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.rotation.set(0,0,0)
  }
  impact(f:Effect){
    if(['swing','tick','catch','spring'].includes(f.cue))return
    if(f.cue==='latch'||f.cue==='awake'){
      this.fx.spawn(this.at(f,.362),f.cue==='awake'?aqua:honey,92,1.23,false)
      this.response=.63
      return
    }
    const p=this.at(f,.12)
    this.set.world.link.contact.copy(p)
    this.diorama.receive(f,p)
    if(f.cue==='dawn'||f.cue==='unlock'){
      this.fx.spawn(p,f.cue==='dawn'?aqua:honey,f.cue==='dawn'?276:72,1.26,true)
      this.response=.89
      this.optics.origin.value.set(.5+.5*f.x,.5+.5*f.y)
      return
    }
    if(f.cue==='salt'){
      this.platform?.smash(f.index,this.dynamics)
      this.fx.spawn(new V().copy(latch(f.index,0)),aqua,118,1.21,true)
      this.optics.origin.value.set(.5+f.x*.5,.5+f.y*.5)
      this.response=.74
      return
    }
    if(['toll','slide','fare','piece','dull','greet'].includes(f.cue)){
      this.fx.spawn(p,f.cue==='slide'||f.cue==='piece'?aqua:honey,f.cue==='dull'?13:75,.66,true)
      this.response=f.cue==='toll'?.53:.21
      this.optics.origin.value.set(.5+f.x*.5,.5+f.y*.5)
      return
    }
    if(f.cue==='peel'){
      this.garden?.breakSalt(f.index,this.dynamics)
      this.dynamics.fracture(p,0xc5dcff,21,.67)
    }
    if(f.cue==='water'||f.cue==='splash')this.dynamics.spill(p,false)
    if(['crack','peel','water','splash','pollen','song','beat','flutter'].includes(f.cue)){
      const color=f.cue==='peel'?0xcceeff:f.cue==='song'?honey:f.cue==='flutter'?heat:aqua
      this.fx.spawn(p,color,f.cue==='beat'?12:76,.79,false)
      if(f.cue!=='beat'){
        this.response=.48
        this.set.world.reaction.value=.32
        this.optics.origin.value.set(.5+.5*f.x,.5+.5*f.y)
      }
      return
    }
    if(f.cue==='splinter'){
      this.cab?.controls.smash(this.dynamics)
      this.dynamics.fracture(p,0x97e8ff,27,1.24)
    }
    if(f.cue==='damage'&&this.cab?.root.visible){
      const marks=this.cab.controls.crack
      marks.position.copy(this.at(f,-.36))
      marks.rotation.z=this.time
      marks.visible=true
    }
    if(f.cue==='breach'){
      const lock=this.instruments.lock
      for(const [i,half] of lock.halves.entries()){
        this.dynamics.detach(half,1.66,new V(0,i?1:-1,0).applyQuaternion(lock.root.quaternion))
      }
      this.dynamics.fracture(new V(0,.04,0),0xff5023,21,1.15)
    }
    if(f.cue==='shield')this.dynamics.fracture(p,0x28efff,12,.92)
    if(f.cue==='cut'||f.cue==='shield'){
      const stone=this.markers[0]
      if(stone.base.visible&&stone.gem.visible){
        const axis=new V(0,1,0).applyQuaternion(stone.gem.quaternion)
        for(const [i,half] of stone.crystal.halves.entries()){
          this.dynamics.detach(half,.78,axis.clone().multiplyScalar(i?1:-1))
        }
      }
    }
    if(['cut','break'].includes(f.cue))this.dynamics.fracture(p,f.cue==='cut'?honey:0x7ca8ac,16)
    if(['wave','break','damage'].includes(f.cue))this.dynamics.shock(p,f.cue==='damage'?4.3:3)
    if(['damage','break','win','wave','ignite','parry','cut','shield','breach','reserve','rail','link','splinter','brake'].includes(f.cue)){
      this.set.world.reaction.value=['damage','break','win'].includes(f.cue)?1:.48
      this.response=1;this.optics.origin.value.set(.5+.5*f.x,.5+.5*f.y)
    }
    if(f.cue==='launch'){
      this.fx.spawn(this.set.robot.source,heat,42,.7,false)
      return
    }
    if((f.cue==='parry'||f.cue==='wave')&&this.set.robot.g.visible){
      this.origin.copy(p);this.bounce=.27
    }
    const alarm=['damage','wrong','lost','launch'].includes(f.cue)
    const big=['break','ignite','win','wave','reserve','breach'].includes(f.cue)
    this.fx.spawn(p,alarm?heat:f.cue==='reserve'?0x46ffa3:['ring','hit','parry','cut','shield'].includes(f.cue)?aqua:honey,big?310:88,big?2.2:1.16,true)
  }
  draw(game:Game,hands:Hand[],view:View,dt:number,amount:number,reduce:boolean,film?:Film){
    this.optics.focusPlane.value=0
    if(this.director)this.director.hub.visible=false
    const t=this.time+=dt
    if(this.patrol&&this.players[0].root.parent!==this.group)this.patrol.restore(this.group,this.players,this.set.world)
    this.zoom=game.archive?Math.max(1,1.55/this.aspect):1
    this.project(view,amount,dt,reduce?0:game.damage)
    this.camera.updateMatrixWorld()
    this.weather.update(this.set.world,dt,game,reduce)
    this.diorama.update(game,t,dt,reduce)
    if(game.archive&&!this.workshop)this.workshop=new Workshop(this.scene)
    if(this.workshop)this.workshop.root.visible=game.archive
    const hinge=this.set.world.joints.get('NimFinR')!
    hinge.visible=true
    const fixed=game.archive?game.workshop.step>=4:game.restored
    if(fixed&&!this.spare){
      this.spare=replacement(group(hinge,.136,.0,.016))
      this.spare.scale.setScalar(.668)
    }
    if(this.spare)this.spare.visible=fixed
    hinge.children[0].visible=!fixed
    this.set.deck.visible=!game.landing&&!game.archive&&!game.exterior&&!game.aboard
    this.set.world.root.visible=!game.landing&&!game.aboard
    if(game.landing&&!this.platform)this.platform=new Platform(this.scene)
    if((game.aboard||game.souvenir)&&!this.cab)this.cab=new Cab(this.scene,this.set.world)
    this.cab?.update(game,hands,dt,t,reduce,(p,z)=>this.at(p,z))
    if(game.archive&&this.cab)this.cab.bird.root.visible=false
    this.instruments.tick(game,hands,t,(p,z)=>this.at(p,z))
    this.dynamics.tick(dt,game,hands,this.camera,(p,z)=>this.at(p,z))
    this.lanterns.update(game,hands,this.camera,t,dt,this.dynamics,reduce)
    const {robot,beam,motes,lights,world,sun,sky,key,fill}=this.set
    this.beacons.forEach((glyph,i)=>{
      const field=this.dynamics.breaks[i]
      glyph.visible=!!field&&!field.side&&game.state==='live'
      if(!glyph.visible)return
      const p=this.dynamics.breakPoint(field.origin,this.camera)
      glyph.position.copy(this.at(p,.325))
      glyph.rotation.z=t*1.86
      glyph.scale.setScalar((1-field.hold*.74)*clamp(3.91-field.time)*(.92+.09*Math.sin(t*6.1)))
    })
    const attention=hands.find(h=>h.active&&(h.grip||this.dynamics.holds(h.side)))??hands.find(h=>h.active&&h.side===game.dominant)??hands.find(h=>h.active)
    const focus=attention?new V(attention.x,attention.y,reduce?.12:attention.grip?1:.57):new V()
    world.attentionPoint.value.lerp(focus,1-Math.exp(-dt*5.8))
    const dusk=world.night.value
    this.response=Math.max(0,this.response-dt*3.4)
    const lightning=world.bolt.value
    sun.position.set(-1.18+.2*Math.sin(t*.028),2.64-.82*(1-dusk),-4.34)
    sun.intensity=4.18-2.83*dusk+lightning*2.9
    sky.intensity=1.42-.61*dusk
    sky.color.set(0xffead6).lerp(new T.Color(0x9fbfff),dusk)
    sun.color.set(0xffb067).lerp(new T.Color(0x89a6ff),dusk)
    key.intensity=1.53-.5*dusk
    fill.intensity=1.12+1.2*dusk+(reduce?0:this.response*2.1)
    this.scene.environmentIntensity=1.05-.6*dusk
    beam.visible=this.set.dialLamp.visible=!game.garden
    this.set.dialLamp.rotation.y=t*.34
    this.set.dialLamp.scale.setScalar(1+.046*this.response)
    beam.scale.setScalar(1+.046*Math.sin(t*2.4)+.18*this.response)
    const total=game.trial[2]
    for(let i=0;i<lights.length;i++){
      const {base,indicator,stone,aura}=lights[i]
      base.visible=!game.landing&&!game.archive&&i<total
      const x=(i-(total-1)/2)*(total>10?.154:.183),done=i<game.progress
      const z=game.aboard?-.486:game.exterior?-.625:this.diorama.root.visible?-.81+.14*x*x:-1.52+.28*x*x
      base.position.set(x,game.aboard?-.741:-.857,z)
      stone.position.y=done?.124+.013*Math.sin(t*3+i):.056
      stone.rotation.y=t+i
      indicator.color.set(done?0xaeffff:i===game.progress?0xfcc373:0x55848b)
      aura.visible=done
    }
    if(!reduce&&game.state==='won'&&game.since<2.9&&Math.random()<dt*(game.boss||game.kind==='choice'?6:1.6)){
      const bloom=new V((Math.random()-.5)*3,Math.random()*1.33,-1.43)
      this.fx.spawn(bloom,Math.random()<.5?honey:aqua,97,1.13,false)
    }
    beam.rotation.y=t*.14
    robot.update(game,hands,dt,t,reduce,(p,z)=>this.at(p,z),this.dynamics,p=>this.fx.spawn(p,heat,57,1.1,false))
    const a=game.targets[0],incoming=a?.kind==='bolt'||a?.kind==='pulse'
    const pulse=!!incoming&&a.depth<=.32
    const returning=this.bounce>0
    if(returning){
      this.bounce-=dt
      robot.g.rotation.x-=.41*Math.sin(this.bounce/.27*pi)
      if(this.bounce<=0)this.fx.spawn(robot.source,honey,137,1.47,true)
    }
    this.projectile.visible=(returning&&robot.g.visible)||pulse
    for(const glow of this.tail)glow.visible=this.projectile.visible
    if(this.projectile.visible){
      const from=returning?this.origin:robot.source
      const to=returning?robot.source:this.at(a,mix(-1.68,.32,a.depth))
      const progress=returning?1-this.bounce/.27:a.depth/.25
      this.projectile.position.lerpVectors(from,to,clamp(progress))
      this.tail.forEach((sprite,j)=>{
        sprite.material.color.set(returning?aqua:heat)
        sprite.position.lerpVectors(from,to,clamp(progress-j*.021))
      })
    }
    const nimScreen=world.guidePos.value.clone().project(this.camera)
    const greet=!game.landing&&!game.garden&&!game.archive&&!game.aboard&&game.state==='live'&&!game.saber&&game.kind!=='choice'&&hands.some(h=>h.active&&h.open&&dist(h,nimScreen)<.173)
    this.dwell=greet?Math.min(1,this.dwell+dt):Math.max(0,this.dwell-dt)
    if(this.dwell>.44&&!this.greeted){
      this.greeted=true
      world.greeting=1
      this.salute()
      this.fx.spawn(world.guidePos.value,aqua,39,.7,false)
    }
    if(!this.dwell)this.greeted=false
    let j=0
    const dot=(p:Point,r:number,color:number)=>{
      this.track.setMatrixAt(j,new T.Matrix4().makeScale(r,r,r).setPosition(this.at(p,-.045)))
      this.track.setColorAt(j++,new T.Color(color))
    }
    const route=game.kind==='ferry'||game.aboard?[]:game.route
    const aimed=game.kind==='sling'&&game.goal&&game.route.some(p=>dist(p,game.goal!)<(game.mode==='camera'?.26:.2))
    for(const [i,p] of route.entries()){
      const line=game.kind==='thread'
      const color=aimed?0x66ffff:line&&i>game.step?0x8bafbc:line&&i<game.step?0x20ffff:0xffdb79
      dot(p,line?.032:.0135,color)
      if(line&&i){
        const a=game.route[i-1]
        for(let k=1;k<=10;k++)dot({x:mix(a.x,p.x,k/11),y:mix(a.y,p.y,k/11)},.006+Math.max(0,.005*Math.sin(t*5-.5*k)),color)
      }
    }
    if(game.grabbed&&game.kind==='shard'&&a&&game.goal){
      const target=game.goal
      for(let i=0;i<15;i++){
        const f=(i/15+t*.52)%1
        dot({x:mix(a.x,target.x,f),y:mix(a.y,target.y,f)+.088*Math.sin(f*pi)},.006+.006*Math.sin(pi*f),0xfdd077)
      }
    }
    this.track.count=j
    this.track.instanceMatrix.needsUpdate=true
    if(this.track.instanceColor)this.track.instanceColor.needsUpdate=true
    this.goal.visible=!!game.goal&&game.kind!=='core'
    if(game.goal&&this.goal.visible){
      this.goal.position.copy(this.at(game.goal,game.kind==='locks'||game.kind==='dial'?.158:0))
      this.goal.rotation.z=t*.89
    }
    this.lamp.intensity=0
    if(game.aboard&&this.cab){
      const u=this.cab.valley.uniforms
      const k=u.tunnel.value
      const hot=game.kind==='ice'?game.targets[0]?.fill??0:0
      const shift=game.state==='intro'
      this.lamp.color.set(shift?0x44ffae:game.damage>.2?heat:0x37d9ff)
      this.lamp.intensity=(shift?.49:.18)+hot*.8+u.lamp.value*2+this.response
      this.lamp.position.copy(this.at(game.targets[0]??{x:0,y:-.21},.26))
      sun.intensity*=1-k*.9
      sky.intensity*=1-k*.64
      key.intensity+=u.lamp.value*2
      fill.intensity+=u.lamp.value*3.6
    }
    this.markers.forEach((m,i)=>{
      const a=game.targets[i]
      if(!a||game.garden||game.aboard||a.kind==='core'||a.kind==='balance'||a.kind==='ferry'||a.kind==='choice'&&a.id===2){m.base.visible=false;return}
      const incoming=a.kind==='bolt'||a.kind==='pulse'
      const p=this.at(a,incoming?mix(-1.68,.32,a.depth):.015)
      if(a.kind==='locks'||a.kind==='dial')p.copy(this.at(a,.104))
      m.show(a,p,t,game.age)
      if(a.hot){
        this.lamp.position.copy(p);this.lamp.position.z+=.18
        this.lamp.color.set(incoming?heat:a.kind==='slice'?honey:aqua)
        this.lamp.intensity=.42+.26*a.fill
      }
      if(!reduce&&a.hot&&game.age>.15&&Math.random()<.61)this.fx.spawn(p,incoming?heat:aqua,2,.56,false)
    })
    if(robot.g.visible&&game.kind==='core'){
      this.lamp.position.copy(robot.source);this.lamp.position.z+=.418
      this.lamp.color.copy(robot.fire.color)
      this.lamp.intensity=.36+.27*game.hold+.64*this.response
    }
    const single=hands.find(h=>h.active&&h.side===game.dominant)??hands.find(h=>h.active)??hands[1]
    const sword=this.sword
    sword.root.visible=game.saber||game.kind==='hilt'&&game.targets.length>0
    sword.blade.visible=sword.trail.visible=game.saber
    sword.light.intensity=game.saber?.92:0
    if(game.kind==='hilt'&&game.targets.length){
      sword.root.position.copy(this.at(game.targets[0],.123))
      sword.root.rotation.set(.05,t,-.84)
    }
    for(let i=0;i<2;i++){
      const h=hands[i],model=this.players[i]
      const armed=game.saber&&h===single
      const angle=bladeAngle(h)
      const at=this.at(h,armed?.29:.2+h.depth*.13)
      const item=this.dynamics.contact(h.side)
      const option=this.dynamics.pick.get(h.side)
      const a=game.workshop
      const picked=item?{p:new V().copy(item.body.translation()),r:item.cup?.107:.1,roll:item.spin.z,strength:clamp((item.pull-.53)*2.3)}:
        game.kind==='core'&&game.grabbed===h.side&&game.targets[0]?{p:this.at(game.targets[0],.086),r:.09,roll:h.tilt*.26,strength:.87,knob:true}:
        game.kind==='unseal'&&game.grabbed===h.side?{p:new V().copy(latch(game.progress,game.arrival.doors[game.progress%2])),r:game.progress<2?.144:.054,roll:0,strength:.94,knob:game.progress<2}:
        game.archive&&a.grip===h.side?{p:new V().copy(a.handle),r:[.043,.108,.061,.048,.054][a.step]??.06,roll:a.rotation,strength:1,knob:a.step===2}:
        game.grabbed===h.side&&game.targets[0]&&!game.aboard?{p:this.at(game.targets[0],.12),r:.084,roll:h.tilt*.32,strength:.87}:undefined
      model.pose(h,at,this.aspect,view.lean,armed,t,angle,dt,picked,game.progress/game.trial[2],game.restored)
      if(game.garden&&game.grabbed===h.side)model.cross.scale.multiplyScalar(.58)
      this.optics.occluders.value[i].copy(model.root.position)
      model.selection.visible=!!option&&!item
      if(option&&model.selection.visible){
        model.selection.position.copy(option.body.translation())
        model.selection.position.z+=.138
        model.selection.scale.set(1.19,option.cup?1.4:option.center*9,1)
      }
      model.cells.forEach((cell,j)=>{
        cell.visible=game.danger&&(game.assisted||j>0&&j<4)
        cell.material.color.set(j-(game.assisted?0:1)<game.health?0xffc570:0x451800)
      })
      model.field.visible=h.active&&!armed
      model.field.material.opacity=(h.grip?.26:.062)+.03*Math.sin(t*5)
      if(model.field.visible&&h.grip&&!reduce&&game.level>=3){
        this.fx.spawn(at,aqua,2,.59,false)
      }
      const proximity=h.active&&game.targets.some(a=>dist(h,a)<.197)
      const engaged=!game.garden&&game.grabbed===h.side||this.dynamics.holds(h.side)
      const charge=engaged?.23:proximity?.15:.0
      model.field.material.opacity+=charge
      model.field.scale.setScalar(.24+charge*.38)
      model.cross.rotation.z+=proximity?Math.sin(t*4)*.16:0
      model.cross.scale.multiplyScalar(proximity?1+.09*Math.sin(6*t):1)
      model.cursor.position.copy(this.at(h,.49))
      if(game.archive&&game.workshop.step===5||game.kind==='ticket'&&game.state==='won')model.cursor.visible=false
      if(this.cab?.bird.root.visible&&this.cab.bird.perched===h.side)model.cursor.visible=false
      if(engaged&&!reduce&&!game.landing&&!game.archive){
        const center=this.at(h,.225)
        const orb=new V(Math.cos(t*9)*.114,Math.sin(t*9)*.111,Math.sin(t*14)*.042)
        this.fx.spawn(center.add(orb),aqua,3,.19,false)
      }
      if(armed){
        sword.root.position.copy(model.handle)
        sword.root.rotation.set(-.113,0,angle,'ZXY')
      }
    }
    motes.step(t,dt,this.optics.occluders.value,hands,dusk,reduce,this.set.brass,this.response,game.danger&&game.state==='live',game.progress/total)
    if(game.saber){
      this.bladeLength=Math.min(1,this.bladeLength+dt*2.25)
      sword.blade.scale.y=this.bladeLength
      sword.root.updateWorldMatrix(true,true)
      this.history.unshift([sword.root.localToWorld(new V(0,.24,0)),sword.root.localToWorld(new V(0,.24+this.bladeLength*1.23,0))])
      if(this.history.length>11)this.history.pop()
      const pos=sword.trail.geometry.attributes.position
      for(let i=0;i<=10;i++){
        const [a,b]=this.history[Math.min(i,this.history.length-1)]
        pos.setXYZ(i,b.x,b.y,b.z);pos.setXYZ(i+11,a.x,a.y,a.z)
      }
      pos.needsUpdate=true
      if(reduce)sword.trail.visible=false
    }else{this.bladeLength=0;this.history.length=0}
    this.fx.tick(dt)
    if(game.saber)world.saberPos.value.copy(sword.light.getWorldPosition(new V()))
    else world.saberPos.value.set(0,50,0)
    if((game.garden||game.bruma)&&!this.garden)this.garden=new Conservatory(this.group)
    if(this.garden){
      this.garden.sound=()=>{world.greeting=1;this.restoredSound(-.56,true)}
      this.garden.tick(game,hands,(p,z)=>this.at(p,z),dt,t,reduce)
      if(game.garden){
        this.lamp.position.copy(this.garden.fire.position)
        this.lamp.color.copy(this.garden.fire.color)
        this.lamp.intensity=.33
        this.scene.environmentIntensity=.89
      }
    }
    this.set.world.update(t,this.lamp,dt,game,false,reduce)
    robot.relay(game,world.guidePos.value,t,reduce)

    if(game.archive){
      this.scene.environmentIntensity=.54+.51*game.workshop.rise
      this.workshop!.update(game,hands,this.set,dt,t,reduce)
      this.lamp.position.set(-.57,.576,.32)
      this.lamp.color.set(0xffaa57)
      this.lamp.intensity=(game.progress>=2?.94:.43)*(1-game.workshop.rise)
    }
    this.platform?.update(game,hands,dt,t,reduce,this.set,(p,z)=>this.at(p,z))
    if(game.landing){
      this.scene.environmentIntensity=.63
      this.lamp.position.set(0,.576,.325)
      this.lamp.color.set(0xffbf83)
      this.lamp.intensity=.39+this.response*1.67
    }else this.set.key.color.set(0xfee5c7)
    this.set.sky.intensity+=lightning*2
    this.optics.ripple.value=reduce?0:this.response
    this.optics.surface.value=world.storm.value
    this.optics.table.value=Number(this.set.deck.visible)
    if(film){
      this.director??=setupDirector(this)
      this.director.frame(film,reduce)
    }
    if(this.low)this.renderer.render(this.scene,this.camera)
    else this.optics.draw(this.renderer,this.scene,this.camera,dusk,reduce?0:this.response)
  }
  tour(x:number,z:number,yaw:number,pitch:number,dt:number,reduce:boolean,input:WalkInput){
    this.optics.focusPlane.value=0
    if(this.director)this.director.hub.visible=false
    this.time+=dt
    this.weather.update(this.set.world,dt,undefined,reduce,this.rainTour)
    this.group.visible=false
    this.garden?.hide()
    if(this.platform)this.platform.root.visible=false
    if(this.workshop)this.workshop.root.visible=false
    this.set.world.root.visible=true
    this.set.world.attentionPoint.value.set(0,0,0)
    this.set.world.fire.value.forEach(color=>color.setRGB(0,0,0))
    if(this.cab){this.cab.root.visible=false;this.cab.bird.root.visible=false}
    this.set.robot.g.visible=false
    this.set.room.visible=false
    const cam=this.camera
    cam.aspect=this.aspect
    cam.fov=66
    cam.position.set(x,0,2.25-z)
    cam.rotation.set(pitch,yaw,0,'YXZ')
    cam.updateProjectionMatrix()
    if(input.view){
      const v=input.view,amount=input.amount
      const offset=new V((v.x+v.gx*.034)*amount,(v.y+v.gy*.022)*amount,-v.z*amount)
      const height=Math.tan(cam.fov*Math.PI/360)*2.25,w=cam.aspect*height
      const scale=cam.near/(2.25+offset.z)
      cam.projectionMatrix.makePerspective((-w-offset.x)*scale,(w-offset.x)*scale,(height-offset.y)*scale,(-height-offset.y)*scale,cam.near,cam.far)
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
      cam.position.add(offset.applyQuaternion(cam.quaternion))
    }
    cam.updateMatrixWorld()
    if(!this.patrol)this.patrol=new Patrol(this.set.world,cam,this.set.rig)
    const found=this.patrol.update(input,this.players,this.set.world,cam,this.time,dt,reduce)
    this.lamp.intensity=0
    this.sword.light.intensity=0
    this.set.world.saberPos.value.set(0,50,0)
    this.set.world.update(this.time,this.lamp,dt,undefined,this.nightTour,reduce)
    this.optics.ripple.value=0
    this.optics.surface.value=this.set.world.storm.value
    this.optics.table.value=0
    this.fx.tick(dt)
    if(this.low)this.renderer.render(this.scene,cam)
    else this.optics.draw(this.renderer,this.scene,cam,this.set.world.night.value,0)
    return found
  }
}
