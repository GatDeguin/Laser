import * as T from 'three'
import {group,box,sphere,ring,mesh,weld,amber,black,bronze,cyan,gold,white,lit,glow,steel} from './models.ts'
import {clamp,mix,dist,type Point,type Game,type Hand} from './game.ts'

const mint=lit(0x2a939b,.66,.23),ruby=lit(0xc64724,.55,.29)
export class Messenger{
  root:T.Group
  transmitter:ReturnType<typeof glow>
  wings:T.Group[]=[]
  tips:T.Group[]=[]
  eyes:T.Group[]=[]
  head:T.Group
  tail:T.Group
  seated=0
  perched=0
  constructor(scene:T.Scene){
    const bird=this.root=group(scene)
    bird.visible=false
    const chest=group(bird)
    sphere(chest,bronze,.09).scale.set(.86,1,1.44)
    sphere(chest,mint,.077,0,.041,0).scale.set(1,.84,1.68)
    for(let j=0;j<4;j++){
      ring(chest,j===1?cyan:gold,.073-j*.007,.004).position.z=-.069-.016*j
    }
    const head=this.head=group(bird,0,.07,.066)
    const mask=group(head)
    sphere(mask,gold,.078).scale.set(1.12,1,.97)
    sphere(mask,ruby,.076,0,.017,-.014).scale.set(1.21,1,.96)
    for(let j=-1;j<2;j++){
      const crest=mesh(mask,new T.OctahedronGeometry(.027),j===0?mint:bronze,j*.029,.084,-.034)
      crest.scale.set(.62,j===0?2.36:1.49,.41)
      crest.rotation.x=-.57
    }
    const bill=mesh(mask,new T.ConeGeometry(.021,.113,6),bronze,0,-.015,.114)
    bill.rotation.x=Math.PI/2+.11
    this.tail=group(bird,0,.026,-.10)
    for(let i=-2;i<=2;i++){
      const feather=group(this.tail)
      feather.rotation.y=i*.21
      const length=.135-.018*Math.abs(i)
      mesh(feather,new T.OctahedronGeometry(.029),i%2?bronze:mint,0,0,-length).scale.set(1,.34,length/.029)
      box(feather,amber,.007,.012,.03,0,0,-length*1.6)
    }
    weld(this.tail)
    for(const s of [-1,1]){
      const lens=group(head,s*.05,.006,.052)
      lens.rotation.y=s*.47
      ring(lens,bronze,.037,.008)
      sphere(lens,black,.037)
      const iris=group(lens,0,0,.026)
      ring(iris,cyan,.022,.005).position.z=.005
      sphere(iris,white,.006,-.007,.009,.012)
      this.eyes.push(iris)
      for(let i=0;i<3;i++)box(chest,bronze,.008,.054,.013,s*(.031+i*.011),-.077,.037).rotation.x=.5
      sphere(chest,amber,.019,s*.079,.028,0)
      const wing=group(bird,.076*s,.036,-.016)
      wing.scale.x=s
      const joint=group(wing)
      sphere(joint,steel,.034)
      ring(joint,cyan,.018,.004).position.z=.03
      sphere(joint,mint,.042,.047,.004,-.009).scale.set(1.93,.47,1.08)
      box(joint,gold,.118,.012,.026,.052,.009,.029,.002)
      weld(joint)
      const tip=group(wing,.108,0,0)
      for(let j=0;j<7;j++){
        const node=group(tip)
        node.rotation.y=.23*j-.12
        const long=.127-j*.008
        mesh(node,new T.OctahedronGeometry(.025),j%2?ruby:bronze,long-.013,.001*j,-.01).scale.set(long/.025,.29,1)
        box(node,j%2?gold:cyan,long*.59,.007,.005,long*1.22,.002,-.006)
      }
      weld(tip)
      this.wings.push(wing);this.tips.push(tip)
    }
    weld(mask);weld(chest)
    this.transmitter=glow(bird,0xff8127,.43,0,.02,-.08,.63)
  }
  update(g:Game,hands:Hand[],t:number,dt:number,reduce:boolean,at:(p:Point,z?:number)=>T.Vector3){
    const end=g.kind==='dock'&&g.state==='won'
    const bird=this.root
    const show=end||g.souvenir&&!g.landing&&!g.aboard&&!g.saber&&!g.exterior&&g.kind!=='choice'
    if(!show){bird.visible=false;this.seated=0;return}
    const voice=g.speaking==='Madre de Sae'?g.articulation:0
    this.transmitter.material.opacity=.51+.45*voice
    this.transmitter.scale.setScalar(.43+.24*voice)
    const home={x:-.57,y:.35}
    const hand=hands.find(h=>h.active&&h.open&&(end||dist(h,home)<.31))
    const landing=hand&&(!end||g.since>2.29)
    this.perched=landing?hand!.side:0
    const fold=end?clamp((g.since-1.08)*1.11):1
    const a=reduce?.26:1
    this.seated=mix(this.seated,landing?1:0,1-Math.exp(-dt*4.73))
    const p=landing?{x:hand.x,y:Math.min(.76,hand.y+(end?.106:.047))}:end?{x:.16*Math.sin(2*t)*a,y:.19}:home
    const target=at(p,landing?.241:end?-.74+.86*(1-fold):-.67)
    target.y+=.039*Math.sin(t*3.68)*a*(1-this.seated)
    if(!bird.visible)bird.position.copy(target)
    bird.visible=true
    bird.position.lerp(target,1-Math.exp(-dt*5.2))
    bird.scale.setScalar(fold*(end?1.77:1.13)*(1-this.seated*.29))
    bird.rotation.set(.14+.23*this.seated,.53*Math.sin(t*1.85)*a,-.081*Math.sin(t*4)*a)
    this.head.rotation.set((.16*Math.sin(t*4.32)+.19*voice)*a-.21,.43*Math.cos(t*2)*a,.18*Math.sin(t*2.4)*a)
    for(const eye of this.eyes)eye.scale.y=clamp(Math.abs((t%3.67)-1.72)*12,.03,1)
    this.tail.rotation.x=.17*Math.sin(t*5.9)*a+.43*this.seated
    for(let j=0;j<2;j++){
      const open=fold*(1-this.seated)
      this.wings[j].rotation.y=(j?1:-1)*1.16*(1-open)
      this.wings[j].rotation.z=(j?1:-1)*mix(-.22,.32+.86*Math.sin(t*24)*a,open)
      this.tips[j].rotation.z=mix(-.34,.45*Math.sin(t*24-1)*a,open)
    }
  }
}
