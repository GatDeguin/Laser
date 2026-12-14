import * as T from 'three'
import {ring,box,group,mesh,sphere,weld,bronze,steel,gold,dark,black,cyan,amber,white,red,glow,lit,neon,V} from './models.ts'
import {clamp,mix,swingEnds,type Point,type Hand,type Game} from './game.ts'

const pi=Math.PI,tau=2*pi
const enamel=lit(0x095358,.51,.19)
const ivory=lit(0xf3b86e,.55,.23)
const mint=neon(0x57ffad)
const haloMat=new T.MeshBasicMaterial({color:0x248786,transparent:true,opacity:.19,side:T.DoubleSide,depthWrite:false})

function astrolabe(parent:T.Group){
  const root=group(parent),body=group(root),axis=group(root)
  mesh(body,new T.CircleGeometry(.532,86),haloMat,0,0,-.07)
  for(const [r,w,mat] of [[.573,.016,bronze],[.55,.006,gold],[.534,.0024,amber],[.47,.01,steel],[.45,.003,gold],[.345,.007,bronze],[.294,.003,gold],[.117,.012,bronze]] as const)ring(body,mat,r,w)
  for(let i=0;i<96;i++){
    const tick=group(body)
    tick.rotation.z=i*tau/96
    box(tick,i%8===0?white:i%4===0?amber:gold,.005,i%4?.019:.044,.009,0,.506,.011)
    if(i%8===0){
      const p=mesh(tick,new T.OctahedronGeometry(.034),i%24?ivory:enamel,0,.567,.009)
      p.scale.set(.69,1.55,.6)
      box(tick,gold,.005,.098,.008,0,.398,-.01)
    }
  }
  for(let j=0;j<3;j++){
    const orbit=group(body)
    orbit.rotation.z=j*pi/3
    const disk=ring(orbit,j===1?gold:bronze,.37,.005)
    disk.scale.x=.52
    sphere(orbit,j===1?cyan:amber,.014,0,.372,.008)
  }
  sphere(axis,bronze,.115)
  sphere(axis,black,.087,0,0,.056)
  ring(axis,amber,.058,.006).position.z=.126
  sphere(axis,cyan,.032,0,0,.119)
  for(const s of [-1,1]){
    const arm=group(axis);arm.rotation.z=s<0?pi:0
    box(arm,enamel,s>0?.419:.245,.047,.028,s>0?.268:.18,0,.079,.012)
    for(const edge of [-1,1])box(arm,gold,s>0?.38:.22,.006,.014,s>0?.264:.166,edge*.022,.092)
    box(arm,s>0?cyan:amber,s>0?.32:.092,.006,.015,s>0?.261:.2,0,.098)
    ring(arm,gold,.064,.012).position.set(s>0?.458:.284,0,.099)
  }
  weld(body);weld(axis)
  return {root,axis,body}
}
function scales(parent:T.Group){
  const root=group(parent),beam=group(root),deck=group(beam),base=group(root)
  box(deck,bronze,2.35,.099,.105,0,0,-.08,.018)
  box(deck,steel,2.28,.06,.088,0,0,-.041)
  for(const s of [-1,1]){
    box(deck,gold,2.22,.009,.03,0,s*.046,-.009)
    box(deck,amber,.033,.077,.06,1.13*s,0,0)
  }
  for(let i=-24;i<=24;i++)box(deck,i%4?gold:white,.006,i%4?.016:.044,.007,i*.044,0,.007)
  const stand=mesh(base,new T.ConeGeometry(.17,.31,4),enamel,0,-.19,-.111)
  stand.rotation.y=pi/4
  ring(base,bronze,.19,.021).position.z=-.128
  ring(base,amber,.216,.003).position.z=-.134
  mesh(base,new T.OctahedronGeometry(.061),gold,0,0,.02)
  const weight=group(beam),counter=group(beam)
  for(const part of [weight,counter]){
    const top=part===weight,c=top?amber:cyan
    const s=top?1:-1
    box(part,steel,.24,.126,.138,0,.101*s,0,.021)
    box(part,top?bronze:enamel,.212,.084,.13,0,.103*s,.024,.008)
    for(const edge of [-1,1]){
      box(part,gold,.025,.15,.152,.093*edge,.096*s,0,.007)
      sphere(part,c,.016,.087*edge,.105*s,.09)
    }
    box(part,c,.134,.013,.022,0,.098*s,.091)
    weld(part)
    glow(part,top?0xffae42:0x14e8ff,.39,0,.11*s,.075,.7)
  }
  weld(deck);weld(base)
  return {root,weight,counter,beam}
}
function shields(parent:T.Group){
  return [-1,1].map(()=>{
    const root=group(parent),frame=group(root)
    const disc=mesh(root,new T.SphereGeometry(.39,40,16,0,tau,0,1.42),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      uniforms:{t:{value:0},power:{value:1}},
      vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 v;uniform float t,power;
      void main(){
        vec2 p=v.xz*14.;
        vec2 k=vec2(1.,1.73205);
        vec2 a=mod(p,k)-.5*k,b=mod(p-.5*k,k)-.5*k;
        vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
        float edge=smoothstep(.454,.498,max(q.x,dot(q,vec2(.5,.866))));
        float wave=1.-smoothstep(.0,.036,abs(length(v.xz)-fract(t*.71)*.45));
        gl_FragColor=vec4(.046,.82,1.,(.13+.49*edge+.25*wave)*power);
      }`
    }))
    disc.scale.y=.486
    disc.rotation.x=.32
    for(const s of [-1,1]){
      box(frame,bronze,.086,.044,.089,.348*s,0,0,.012)
      box(frame,cyan,.041,.058,.093,.35*s,0,0)
    }
    ring(frame,cyan,.39,.005,.017,true)
    ring(frame,steel,.367,.012,.003,true)
    weld(frame);frame.rotation.x=.32
    return {root,disc}
  })
}
function barrier(parent:T.Group){
  const root=group(parent)
  const halves=[-1,1].map(s=>{
    const plate=group(root)
    const panel=mesh(plate,new T.CylinderGeometry(.517,.55,.117,12,1,false,-pi/2,pi),steel)
    panel.rotation.set(pi/2,0,s>0?pi:0,'ZXY')
    box(plate,bronze,1.04,.019,.115,0,s*.01)
    box(plate,amber,1.01,.004,.027,0,0)
    for(const r of [.476,.401,.334,.17]){
      const arc=mesh(plate,new T.TorusGeometry(r,.012,6,48,pi),r===.401?gold:bronze,0,0,.065)
      arc.rotation.z=s<0?pi:0
    }
    for(let i=0;i<12;i++){
      const tick=group(plate)
      tick.rotation.z=pi*(i+.5)/12+(s>0?0:pi)
      box(tick,gold,.118,.019,.021,.418,0,.063)
      box(tick,i%3?bronze:amber,.043,.029,.021,.434,0,.077)
      sphere(tick,steel,.018,.316,0,.073)
    }
    box(plate,black,.98,.084,.021,0,s*.042,.067)
    box(plate,red,.96,.009,.01,0,s*.039,.082)
    weld(plate)
    return plate
  })
  const trace=group(root)
  for(let i=0;i<7;i++){
    for(const side of [-1,1])box(trace,white,.062,.007,.008,(i-3)*.1,side*.014,.095).rotation.z=-side*.48
  }
  weld(trace)
  return {root,halves,trace}
}
function carrier(parent:T.Group){
  const root=group(parent),capsule=group(root)
  box(capsule,enamel,.145,.126,.108,0,0,0,.027)
  box(capsule,cyan,.112,.038,.012,0,.01,.063)
  for(const s of [-1,1]){
    box(capsule,gold,.02,.121,.114,.06*s,0,0)
    box(capsule,bronze,.05,.067,.086,.09*s,0,0,.012)
    sphere(capsule,amber,.012,.094*s,0,.042)
  }
  weld(capsule)
  glow(capsule,0x27fdff,.294,0,0,.08,.53)
  const gates=[0,1].map(()=>[-1,1].map(s=>{
    const pillar=group(root)
    box(pillar,dark,.067,1.42,.093,0,s*.71,0)
    for(const edge of [-1,1])box(pillar,bronze,.01,1.4,.062,edge*.035,s*.71,.028)
    for(let j=0;j<16;j++)box(pillar,j%3?red:amber,.043,.019,.015,0,s*(.095+j*.084),.055)
    box(pillar,gold,.118,.071,.147,0,s*.035,0,.01)
    box(pillar,red,.08,.021,.154,0,s*.012,0)
    weld(pillar)
    glow(pillar,0xff3000,.33,0,s*.02,.086,.68)
    return pillar
  }))
  return {root,capsule,gates}
}
export class Instruments{
  dial:ReturnType<typeof astrolabe>
  balance:ReturnType<typeof scales>
  dome:ReturnType<typeof shields>
  lock:ReturnType<typeof barrier>
  ferry:ReturnType<typeof carrier>
  reserve:T.Group
  progress:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>
  constructor(parent:T.Group){
    this.dial=astrolabe(parent)
    this.balance=scales(parent)
    this.dome=shields(parent)
    this.lock=barrier(parent)
    this.ferry=carrier(parent)
    this.reserve=group(parent)
    const stone=mesh(this.reserve,new T.OctahedronGeometry(.094),mint)
    stone.scale.y=1.42
    for(const s of [-1,1])ring(this.reserve,s>0?mint:gold,.154,.005,0,false,6).rotation.y=s*.64
    glow(this.reserve,0x23ff96,.66,0,0,.11,.79)
    this.progress=mesh(parent,new T.RingGeometry(.97,1,96,1,pi/2),mint.clone())
    this.progress.material.side=T.DoubleSide
    this.progress.scale.x=-1
  }
  tick(g:Game,hands:Hand[],t:number,at:(p:Point,z?:number)=>T.Vector3){
    const a=g.targets[0],k=g.kind
    const {dial,balance,dome,lock,ferry,reserve,progress}=this
    dial.root.visible=!!a&&k==='dial'
    balance.root.visible=!!a&&k==='balance'
    lock.root.visible=!!a&&k==='locks'
    ferry.root.visible=!!a&&k==='ferry'
    progress.visible=false
    const arc=(point:Point,r:number,f:number)=>{
      progress.visible=true;progress.position.copy(at(point,.138))
      progress.scale.set(-r,r,1)
      progress.geometry.setDrawRange(0,Math.round(clamp(f)*96)*6)
    }
    if(dial.root.visible){
      dial.root.position.copy(at({x:0,y:0}))
      dial.root.scale.x=g.aspect/1.6
      dial.axis.rotation.z=g.rotation
      dial.body.rotation.z=t*.057
      arc({x:0,y:0},.651,a.fill)
    }
    if(balance.root.visible){
      balance.root.position.copy(at({x:0,y:.04}))
      balance.beam.rotation.z=g.rotation
      balance.weight.position.x=a.x*g.aspect
      balance.counter.position.x=g.velocity.x*g.aspect
      arc({x:0,y:.04},.235,a.fill)
    }
    dome.forEach(({root,disc},i)=>{
      const h=hands[i]
      root.visible=k==='shelter'&&g.state==='live'&&h.active
      if(root.visible){
        root.position.copy(at({x:h.x,y:-.235},.008))
        disc.material.uniforms.t.value=t
        disc.material.uniforms.power.value=h.open?1:.095
        root.scale.setScalar(h.open?1:.59)
      }
    })
    if(lock.root.visible){
      const [from,to]=swingEnds(g.progress)
      lock.root.position.copy(at({x:0,y:.055}))
      lock.root.rotation.z=Math.atan2(to.y-from.y,(to.x-from.x)*g.aspect)
      lock.trace.position.x=g.step?.018*Math.sin(t*15):0
      lock.halves.forEach((part,i)=>part.position.y=(2*i-1)*(.012+.055*g.strain))
    }
    if(ferry.root.visible){
      const open=(g.mode==='camera'?.262:.211)-g.progress*.025+(g.assisted?.08:0)
      ferry.capsule.position.copy(at(a,.015))
      ferry.capsule.rotation.z=.061*Math.sin(t*3)
      g.route.forEach((p,i)=>ferry.gates[i].forEach((part,j)=>part.position.copy(at({x:p.x,y:p.y+(j*2-1)*(open+.068)}))))
    }
    const point=g.bonus??g.targets.find(o=>o.kind==='choice'&&o.id===2)
    reserve.visible=!!point
    if(point){
      reserve.position.copy(at(point,.03))
      reserve.rotation.set(.17*Math.sin(t),t*1.57,.21*Math.sin(t*2))
      arc(point,.194,point.fill)
    }
  }
}

