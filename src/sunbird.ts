import * as T from 'three'
import {group,glow,mesh,ring,neon,bronze,steel,black,gold,white,box,sphere,weld,V,soft} from './models.ts'
import {clamp,mix,type Game,type Hand,type Point} from './game.ts'
import {lockPosition,pupil} from './helio.ts'
import {trainOffset} from './line.ts'
import {plumage,optic,wings} from './plumage.ts'
import type {Dynamics} from './physics.ts'

const pi=Math.PI
function ease(n:number){const v=clamp(n);return v*v*(3-2*v)}
type At=(p:Point,z?:number)=>T.Vector3
function latches(parent:T.Group){
  const root=group(parent)
  const point=neon(0xffc36c)
  const locks=[0,1,2].map(i=>{
    const g=group(root)
    const frame=group(g)
    box(frame,black,.39,.097,.046,.193,0,-.052,.021)
    for(const s of [-1,1]){
      box(frame,bronze,.411,.021,.062,.193,s*.055,-.046,.008)
      box(frame,gold,.382,.006,.012,.193,s*.051,-.012)
    }
    for(let j=0;j<9;j++)box(frame,steel,.01,.064,.019,j*.04+.023,0,-.023)
    ring(frame,bronze,.129,.016).position.x=.388
    ring(frame,black,.11,.02).position.x=.388
    weld(frame)
    const active=neon(0x58ffff),to=neon(0xffcc61)
    ring(g,to,.132,.009).position.set(.388,0,.022)
    const arrows=group(g)
    for(let k=0;k<3;k++)for(const side of [-1,1])box(arrows,point,.011,.047,.012,.144+.051*k,side*.016,.019).rotation.z=side*.71
    weld(arrows)
    const bolt=group(g,0,0,.024)
    sphere(bolt,steel,.102).scale.z=.71
    ring(bolt,gold,.101,.013)
    ring(bolt,active,.083,.008).position.z=.05
    ring(bolt,active,.051,.013).position.z=.072
    sphere(bolt,white,.024,0,0,.074)
    weld(bolt)
    const flare=glow(bolt,0x27ffff,.5,0,0,.095)
    return {g,bolt,arrows,active,to,flare,i}
  })
  const halo=mesh(root,new T.RingGeometry(.274,.288,96,1,pi/2),point)
  return (game:Game,t:number,at:At,reduce:boolean)=>{
    root.visible=game.kind==='core'&&game.state==='live'&&game.gap<.55
    if(!root.visible)return
    const n=game.progress-9
    halo.visible=n===3
    if(halo.visible){
      halo.position.copy(at(pupil,.14))
      halo.geometry.setDrawRange(0,6*Math.floor(game.hold*96))
    }
    for(const {g,bolt,arrows,active,to,flare,i} of locks){
      const done=i<n,live=i===n
      g.visible=n<3||game.gap>0
      g.position.copy(at(lockPosition(i,0,game.aspect),.065))
      const toPoint=at(lockPosition(i,1,game.aspect),.065).sub(g.position)
      g.rotation.z=Math.atan2(toPoint.y,toPoint.x)
      const f=done?1:live?game.strain:0
      g.scale.setScalar(toPoint.length()/.388)
      bolt.position.x=.388*f
      bolt.rotation.z=f*pi*.63
      active.color.setHex(done?0x80ffba:live?0x72ffff:0x36535d)
      to.color.setHex(done?0x42987a:live?0xffc65c:0x503627)
      arrows.visible=live&&f<.53
      arrows.position.x=reduce?0:.011*Math.sin(t*9)
      flare.visible=live
      flare.material.opacity=.64+.31*f+(reduce?0:.15*Math.sin(t*5.2))
    }
  }
}

export function sunbird(parent:T.Group){
  const g=group(parent)
  const fire=neon(0xff5b23)
  const move=wings(g,fire)
  const shell=group(g)
  const plates=plumage(shell,fire)
  const {eye,lens,shutter,brows}=optic(g,fire)
  const aura=glow(eye,0xff4c1d,1.22,0,0,.23,.43)
  const locks=latches(parent)
  const warm=new T.Color(0xff571d),ice=new T.Color(0x68ffea)
  const wake=glow(g,0xff7a15,2.04,0,0,-.42,.72)
  const charge=group(g,0,0,-.203)
  for(const n of [0,1]){
    ring(charge,bronze,.602+.047*n,.009)
    ring(charge,fire,.611+.047*n,.003)
    for(let i=0;i<24;i++){
      const pit=group(charge);pit.rotation.z=i*pi/12+n*pi/24
      box(pit,i%6?bronze:fire,.012,i%6?.026:.076,.01,0,.604+.047*n)
    }
  }
  weld(charge)
  let run=-1,seen=0,delay=0,core=0,alarm=0
  const focus=new V(),source=new V()
  function update(game:Game,hands:Hand[],dt:number,t:number,reduce:boolean,at:At,dynamics:Dynamics,spark:(p:T.Vector3)=>void){
    const k=game.kind,boss=game.boss,won=game.state==='won'
    const escort=k==='choice'&&won
    locks(game,t,at,reduce)
    g.visible=escort||boss||((k==='pulse'||k==='bolt')&&(!won||game.since<1.7))
    if(!g.visible)return
    const n=game.progress
    const fresh=game.run!==run
    if(fresh){
      run=game.run;seen=n;delay=alarm=0
      core=Number(k==='core')
      focus.set(0,0,0)
    }
    if(seen!==n){
      if(boss&&n<=4)delay=.23
      seen=n;alarm=1
    }
    delay=Math.max(0,delay-dt)
    alarm=Math.max(0,alarm-2.34*dt)
    const motion=reduce?.13:1
    const a=game.targets[0]
    const free=boss&&won
    const entering=game.state==='intro'?ease(game.since/.93):1
    const learn=free?ease(game.since/.98):escort?1:k==='core'?clamp((n-9+game.strain+game.hold)/4):0
    const ascend=free?ease((game.since-2.56)/2.95):won&&!escort?ease(game.since/1.7):0
    const open=free||escort?1:0
    core=clamp(core+(k==='core'?1:-1)*dt*1.15)
    const close=ease(core)
    const drift=Math.sin(t*.65)*.706*motion
    const y=.566+.087*Math.sin(t*2.3)*motion
    const perch=at(pupil,-.926)
    g.position.set(mix(drift,perch.x,close),mix(y,perch.y,close)+ascend*.65,-2.11+close*1.184-ascend*(escort?0:12))
    if(escort)g.position.set(trainOffset(game)-.06, .773+.15*Math.cos(t*2)*motion,-20.23)
    const fly=reduce?1:.04+.96*entering
    g.scale.setScalar(escort?1.03:mix(boss?1.37:.956,1.25,close)*fly*(won&&!boss?1-ascend:1))
    g.rotation.set(.056*Math.cos(t)*motion-.28*alarm*motion,-.269*drift,.072*motion*Math.sin(t*1.61))
    if(escort)g.rotation.y=.63
    const gaze=hands.find(h=>h.active&&h.side===game.dominant)??hands.find(h=>h.active)
    focus.lerp(new V(a&&k!=='core'?a.x:gaze?.x??0,a&&k!=='core'?a.y:gaze?.y??0,0),1-Math.exp(-7.4*dt))
    const speech=game.speaking==='Helio'?game.articulation:0
    const phase=reduce?0:Math.sin(t*3.3)
    const blink=reduce?1:clamp(10*Math.abs((t+1.03)%5.6-2.97))
    eye.rotation.y=.416*focus.x
    eye.rotation.x=-.383*focus.y+.14*(1-close)
    const eyeOpen=k==='core'?.19+.81*learn:1
    shutter.scale.y=.026+.974*blink*eyeOpen
    lens.position.x=.027*focus.x
    lens.position.y=.027*focus.y
    lens.scale.setScalar(.81+.19*learn+.064*phase-.28*alarm+.113*speech*motion)
    brows.forEach((b,i)=>b.rotation.z=(i?1:-1)*(-1.34+.58*learn-.19*alarm+.066*phase+.18*speech*motion))
    const windup=a?.kind==='bolt'||a?.kind==='pulse'?1-clamp(a.depth*3):0
    fire.color.copy(warm).lerp(ice,learn).multiplyScalar(1+.67*windup+.63*speech)
    wake.material.color.copy(fire.color)
    aura.material.color.copy(fire.color)
    aura.material.opacity=.23+.43*alarm+.17*windup+.31*speech
    wake.material.opacity=.46+.18*Math.sin(t*2)*motion+.29*open
    charge.rotation.z=-t*.29*motion
    shell.rotation.z=t*.125*motion
    charge.visible=!!boss&&!won
    move(t*(escort?1.9:1),clamp(.32+.29*close+.44*open+.27*windup+.14*phase+.14*speech),motion,alarm)
    const impactIndex=boss?Math.min(9,n-Number(delay>0)):escort?9:0
    g.updateWorldMatrix(true,false)
    plates.forEach((plate,i)=>{
      // The first four brass fins and then the five salt-encrusted fins.
      const present=!boss&&!escort||impactIndex<[5,1,8,3,6,2,9,4,7][i]
      if(!present&&plate.visible&&!fresh){
        const pos=plate.localToWorld(new V(0,.121,.051))
        const dir=pos.clone().sub(g.position).normalize()
        dynamics.detach(plate,1.27,dir)
        dynamics.fracture(pos,i%2?0xe99831:0xa5eaff,7,.84)
        spark(pos)
      }
      plate.visible=present
      plate.position.y=.289+.046*windup+.013*Math.cos(t*3+i)*motion
      plate.rotation.x=-.017-.162*windup+.114*alarm
    })
    lens.getWorldPosition(source)
  }
  const path=new T.BufferGeometry()
  const coords=new T.BufferAttribute(new Float32Array(3*153),3).setUsage(T.DynamicDrawUsage)
  path.setAttribute('position',coords)
  const pulses=new T.Points(path,new T.PointsMaterial({map:soft,size:.079,color:0x72ffef,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
  parent.add(pulses)
  pulses.frustumCulled=false
  // The last charge travels from Nim, behind the handles, into Helio.
  function relay(game:Game,nim:T.Vector3,t:number,reduce:boolean){
    const released=game.state==='won'?clamp(game.since/.99):0
    pulses.visible=game.boss&&game.kind==='core'&&released<1&&game.state!=='intro'
    if(!pulses.visible)return
    const feed=game.strain+game.hold
    pulses.material.opacity=(reduce?.23:.46+feed*.38)*(1-released)
    for(let i=0;i<coords.count;i++){
      const f=(i/coords.count+t*(reduce?.14:.48)+i*.179)%1
      const w=Math.sin(pi*f)
      const a=31*f+2*pi*(i%3)/3-4*t
      const plume=.067+.039*Math.cos(i*31.67)+feed*.04
      coords.setXYZ(i,
        mix(nim.x,source.x,f)+w*plume*Math.cos(a),
        mix(nim.y-.074,source.y,f)+w*(.583+plume*Math.sin(a)),
        mix(nim.z,source.z,f)-w*(.31+.21*Math.cos(a)))
    }
    coords.needsUpdate=true
  }
  return {g,source,update,fire,relay}
}
