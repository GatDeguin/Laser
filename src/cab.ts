import * as T from 'three'
import {group,mesh,box,cylinder,sphere,ring,glow,neon,weld,bronze,black,dark,steel,cyan,gold,red,lit,white,amber,patina,V} from './models.ts'
import {mix,clamp,type Game,type Point,type Hand} from './game.ts'
import {Valley} from './valley.ts'
import {Controls} from './controls.ts'
import type {Orun} from './orun.ts'
import {letter,flurries} from './express-fx.ts'
import {Messenger} from './messenger.ts'

const pi=Math.PI
const jade=lit(0x124046,.57,.32)
const coral=lit(0xa33918,.56,.35)
const chalk=lit(0xe0c295,.43,.39)
const green=neon(0x47ffa8)
for(const c of [jade,coral,chalk]){
  c.bumpMap=c.map=patina;c.bumpScale=.0018;c.color.multiplyScalar(1.47)
}

function windscreen(parent:T.Group){
  const frame=group(parent)
  // Split windscreen with armoured quarter lights and pneumatic seals.
  for(const s of [-1,1]){
    const spar=group(frame,2.17*s,.16,-.84)
    spar.rotation.z=.223*s
    for(const [w,d,x,z,m] of [[.286,.27,.023,0,black],[.23,.31,0,0,bronze],[.19,.36,0,0,steel],[.112,.387,0,0,jade],[.009,.022,-.072,.187,amber]] as const)
      box(spar,m,w,3.01,d,s*x,0,z,.004)
    for(let i=0;i<5;i++){
      const y=i*.47-.92
      box(spar,bronze,.262,.073,.39,0,y,0,.012)
      box(spar,dark,.17,.056,.41,0,y,0,.006)
      box(spar,i===2?cyan:gold,.084,.016,.415,0,y,0)
      for(const k of [-1,1])sphere(spar,steel,.018,.104*k,y,.191)
    }
    const brace=group(frame,1.686*s,1.028,-.82)
    brace.rotation.z=.96*s
    box(brace,black,.317,1.12,.341,0,0,0,.038)
    box(brace,bronze,.251,1.13,.363,0,0,0,.035)
    box(brace,dark,.182,1.16,.392,0,0,0,.032)
    for(let i=0;i<11;i++)box(brace,i%3?steel:amber,.114,.024,.014,0,i*.085-.395,.201)
    const tube=group(frame,2.62*s,.18,-.43)
    tube.rotation.z=.17*s
    cylinder(tube,coral,.083,3,0)
    for(let i=0;i<8;i++)cylinder(tube,i%2?black:steel,.112,.09,-1.2+.34*i)
    const wing=group(frame,1.81*s,-.724,-.78)
    wing.rotation.z=.19*s
    box(wing,black,1.77,.46,.475,0,0,0,.047)
    box(wing,bronze,1.76,.063,.491,0,.174,.012,.01)
    box(wing,steel,1.72,.04,.502,0,.136,.01)
    box(wing,jade,1.58,.31,.46,0,-.04,.036,.022)
    for(let j=-5;j<=5;j++){
      box(wing,dark,.056,.115,.05,j*.101,.006,.265,.006)
      box(wing,j%3?amber:cyan,.036,j%3?.023:.058,.017,j*.101,.018,.294)
    }
    for(let j=-3;j<=3;j++)box(wing,black,.149,.023,.021,j*.185,-.122,.276)
    const led=glow(parent,0xffa337,.76,s*1.74,.94,-.53,.43)
    led.scale.y=.17
  }
  box(frame,dark,5.25,.49,.76,0,1.476,-.84,.061)
  box(frame,bronze,4.48,.058,.768,0,1.246,-.84,.014)
  box(frame,black,2.41,.164,.84,0,1.235,-.84,.023)
  for(let i=-10;i<=10;i++){
    box(frame,steel,.086,.125,.863,i*.105,1.235,-.84)
    box(frame,i%5?gold:cyan,.043,.013,.874,i*.105,1.196,-.84)
  }
  box(frame,steel,6.1,.63,1.19,0,-1.2,-.53,.084)
  box(frame,jade,4.3,.21,.98,0,-.93,-.42,.033)
  box(frame,black,3.31,.112,.937,0,-.829,-.486,.027)
  box(frame,bronze,3.47,.029,.94,0,-.774,-.49,.006)
  box(frame,cyan,2.03,.012,.009,0,-.759,-.02)
  for(let i=-9;i<=9;i++)box(frame,i%3?gold:amber,.016,.011,.133,.085*i,-.752,-.12)
  weld(frame)
  const dials=[]
  for(const s of [-1,1]){
    const gauge=group(parent,s*1.263,-.69,-.156)
    gauge.rotation.set(-.18,-s*.12,0)
    const fixed=group(gauge)
    const back=mesh(fixed,new T.CylinderGeometry(.239,.27,.174,60),black,0,0,-.083)
    back.rotation.x=pi/2
    for(const [r,m] of [[.244,bronze],[.223,steel],[.209,gold],[.183,black]] as const)ring(fixed,m,r,.012)
    for(let i=0;i<43;i++){
      const f=group(fixed)
      f.rotation.z=2.31-i*.11
      box(f,i>=36?red:i%6?gold:s===1?amber:cyan,.006,i%6?.021:.055,.008,0,.17,.014)
      if(i%6===0)box(f,white,.018,.004,.004,0,.126,.014)
    }
    sphere(fixed,gold,.041,0,0,.035)
    for(let j=0;j<4;j++)box(fixed,j%2?steel:cyan,.031,.019,.015,.04*j-.06,-.1,.02)
    weld(fixed)
    const dial=group(gauge)
    box(dial,s>0?amber:cyan,.012,.197,.009,0,.054,.026)
    dials.push(dial)
  }
  return dials
}
function portals(root:T.Group){
  for(let j=-1;j<2;j++)for(const open of [true,false]){
    const base=group(root,j*4.18,0,0),light=open?green:red
    for(let s of [-1,1]){
      box(base,black,.285,5.5,.51,s*1.92,.013,0)
      box(base,bronze,.31,.71,.542,s*1.92,-1.4,0)
      box(base,light,.099,4.93,.533,s*1.89,-.033,0)
      if(open){
        const chevron=box(base,green,.38,1.15,.138,s*.39,.36,.32)
        chevron.rotation.z=s*.79
        const arrow=box(base,green,.38,1.15,.138,s*.39,-.64,.32)
        arrow.rotation.z=s*.79
      }
    }
    box(base,steel,4.08,.34,.58,0,2.61,0)
    box(base,light,3.92,.139,.6,0,2.49,0)
    if(!open){
      box(base,dark,3.58,5.18,.229)
      for(let k=-6;k<=6;k++)box(base,steel,3.48,.081,.256,0,k*.38,0)
      for(const s of [-1,1])box(base,red,.256,2.24,.298).rotation.z=s*.785
    }
    weld(base)
    glow(base,open?0x27ffbe:0xff3600,4.32,0,0,.48,.59)
  }
}
function terminus(p:T.Group){
  const body=group(p),lens=group(p)
  for(let j=0;j<3;j++)ring(body,j===1?bronze:steel,3.7+j*.84,.29).position.z=-j*.42
  ring(body,cyan,3.49,.033)
  ring(body,amber,5.12,.042)
  for(let j=0;j<48;j++){
    const segment=group(body)
    segment.rotation.z=pi*j/24
    box(segment,steel,.49,1.81,.4,0,4.58,-.66)
    box(segment,j%6?gold:chalk,.27,.84,.46,0,4.5,-.56)
    box(segment,j%4?amber:cyan,.112,.35,.51,0,4.48,-.53)
    if(j%8===0)box(segment,j%16?jade:coral,1.12,7.9,1.35,0,8.1,-1.86)
  }
  for(let i=0;i<8;i++){
    const arm=group(lens);arm.rotation.z=i*pi/4
    box(arm,bronze,.25,2.76,.33,0,1.99,-.78)
    box(arm,cyan,.096,2.76,.33,0,1.99,-.73)
  }
  sphere(lens,steel,1.1);sphere(lens,cyan,.87,0,0,.31)
  ring(lens,gold,1.07,.08).position.z=.47
  weld(lens);weld(body)
  glow(p,0x00e9ff,6.81,0,0,1.19,.9)
  return lens
}
export class Cab{
  root:T.Group
  cabin:T.Group
  valley:Valley
  dials:T.Group[]
  controls:Controls
  letter:ReturnType<typeof letter>
  snow:ReturnType<typeof flurries>
  bird:Messenger
  lens:T.Group
  lastRun=-1
  constructor(scene:T.Scene,world:Orun){
    this.root=group(scene)
    this.root.visible=false
    this.cabin=group(this.root)
    this.valley=new Valley(this.root,world,patina)
    this.snow=flurries(this.valley)
    this.letter=letter(this.root)
    this.dials=windscreen(this.cabin)
    portals(this.valley.gates)
    this.lens=terminus(this.valley.exit)
    this.controls=new Controls(this.root)
    this.bird=new Messenger(scene)
    this.root.traverse(o=>{
      if(o instanceof T.Mesh&&o.material.isMeshStandardMaterial){
        o.castShadow=true
        o.receiveShadow=true
      }
    })
  }
  update(g:Game,hands:Hand[],dt:number,t:number,reduce:boolean,at:(p:Point,z?:number)=>T.Vector3){
    this.root.visible=g.aboard
    this.bird.update(g,hands,t,dt,reduce,at)
    if(!g.aboard)return
    this.cabin.scale.x=g.aspect/(16/9)
    const valley=this.valley
    if(this.lastRun!==g.run){
      if(g.section===0){valley.v=0;valley.distance=0}
      this.lastRun=g.run
    }
    valley.update(g,g.state==='live'&&!hands.some(h=>h.active)?0:dt,t,reduce)
    const done=g.kind==='dock'&&g.state==='won'
    this.letter(done?g.since:-1,reduce)
    this.snow.visible=g.kind==='ice'&&!reduce
    valley.exit.visible=g.kind==='dock'
    const dist=done?8.86+4.15*Math.exp(-1.4*g.since):mix(72,13,clamp((g.progress+(g.targets[0]?.depth??0))/4))
    valley.exit.position.z=mix(valley.exit.position.z||-78,-dist,1-Math.exp(-dt*1.89))
    this.lens.rotation.z=t*.25
    this.lens.scale.setScalar(done?1-.91*clamp(g.since/2):1)
    this.dials[0].rotation.z=2.31-4.51*clamp(valley.v*.93)-.028*Math.sin(t*19)
    this.dials[1].rotation.z=2.31-4.57*(1-g.progress/g.trial[2])+.07*Math.sin(t*3.17)
    this.controls.update(g,dt,t,reduce,at)
  }
}
