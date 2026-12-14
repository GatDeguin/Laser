import * as T from 'three'
import {group,mesh,box,sphere,glow,neon,weld,V} from './models.ts'
import {clamp,mix,type Effect,type Game} from './game.ts'

const tau=Math.PI*2
// Small scale model inside the projector. Windows illuminate from the
// rear to the front as the current repair restores power.
export class Diorama{
  root:T.Group
  train:T.Group
  panes:T.InstancedMesh
  lamp:T.Sprite
  mist:T.Points
  pulse=0
  run=-1
  origin=new V()
  base=new V(0,-.535,-.589)
  point=new V()
  track:T.MeshBasicMaterial
  hull:T.MeshBasicMaterial
  constructor(parent:T.Group){
    const root=this.root=group(parent)
    const deck=group(root)
    const hull=this.hull=neon(0x177786),rim=neon(0x72fcff),line=this.track=neon(0x3ceae4)
    for(const [m,opacity] of [[hull,.82],[rim,.82],[line,.46]] as const){
      m.transparent=true;m.opacity=opacity;m.depthWrite=false
      if(m!==hull)m.blending=T.AdditiveBlending
    }
    for(const s of [-1,1])box(deck,line,.872,.005,.007,0,-.061,s*.041)
    for(let i=0;i<37;i++)box(deck,line,.005,.005,.117,(i-18)*.023,-.066,0)
    for(let i=-3;i<=3;i++){
      box(deck,line,.017,.055,.031,.114*i,-.097,0)
      for(const s of [-1,1])box(deck,line,.005,.057,.006,.114*i+.018*s,-.087,0).rotation.z=-s*.69
    }
    weld(deck)
    const train=this.train=group(root)
    for(let j=-1;j<=1;j++){
      const car=group(train,j*.218,0,0)
      box(car,hull,.208,.077,.079,0,0,0,.018)
      box(car,line,.149,.018,.062,0,.04,0,.007)
      for(const s of [-1,1]){
        box(car,rim,.206,.005,.005,0,-.018,s*.041)
        box(car,line,.162,.004,.006,0,.031,s*.041)
        box(car,line,.053,.012,.076,s*.055,-.042,0,.004)
      }
      if(j){
        const nose=mesh(car,new T.CylinderGeometry(.035,.04,.071,12),hull,j*.091,-.003,0)
        nose.rotation.x=Math.PI*.5
        box(car,rim,.006,.061,.068,j*.108,0,0,.002).rotation.z=j*.47
      }
    }
    weld(train)
    this.lamp=glow(train,0xffbc4b,.29,.338,-.01,.041,.83)
    sphere(train,neon(0xffdd91),.01,.341,-.01,.034)
    const panes=this.panes=new T.InstancedMesh(new T.BoxGeometry(.018,.022,.004),neon(0xffffff),21)
    train.add(panes)
    for(let j=0;j<21;j++){
      const x=(Math.floor(j/7)-1)*.218+(j%7-3)*.024
      panes.setMatrixAt(j,new T.Matrix4().makeTranslation(x,.007,.041))
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(96*3),3).setUsage(T.DynamicDrawUsage))
    const sparks=this.mist=new T.Points(geometry,new T.PointsMaterial({size:.009,color:0xffd674,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    sparks.frustumCulled=false
    parent.add(sparks)
  }
  receive(effect:Effect,p:T.Vector3){
    if(['hit','ring','wave','chime','parry','ignite','cut','breach','break'].includes(effect.cue)){
      this.pulse=1;this.origin.copy(p)
    }
  }
  update(game:Game,t:number,dt:number,reduce:boolean){
    if(this.run!==game.run){this.pulse=0;this.run=game.run}
    const won=game.state==='won'
    this.root.visible=!game.archive&&!game.landing&&!game.exterior&&!game.garden&&!game.aboard&&!game.boss&&game.kind!=='choice'&&game.state!=='lost'&&
      (game.state!=='intro'||game.speaker==='Nim')&&(!game.saber||won)
    this.mist.visible=this.root.visible&&this.pulse>0&&!reduce
    if(!this.root.visible)return
    this.pulse=clamp(this.pulse-1.35*dt)
    const lit=game.progress/game.trial[2],w=reduce?0:Math.sin(t*2.46)*.012
    this.root.position.copy(this.base)
    this.root.position.y+=w
    this.root.rotation.y=reduce?0:.21*Math.sin(t*.57)
    const clear=game.targets.some(p=>p.y<-.28&&Math.abs(p.x)<.36)
    this.root.scale.lerp(new V().setScalar(clear?.51:won?1.16:.91),1-Math.exp(-dt*10))
    const train=this.train
    train.position.x=mix(train.position.x,-.059+.118*lit,1-Math.exp(-dt*3))
    train.position.y=w*.24+.024*this.pulse
    this.hull.opacity=.73+.14*this.pulse
    this.track.opacity=.32+.17*lit+.16*this.pulse
    this.lamp.material.opacity=.53+.39*lit+.24*this.pulse
    const cold=new T.Color(0x206e7c),gold=new T.Color(0xffc05b),teal=new T.Color(0xb8ffff)
    for(let i=0;i<21;i++)this.panes.setColorAt(i,i/21<lit?gold:i===Math.floor(21*lit)?teal:cold)
    this.panes.instanceColor!.needsUpdate=true
    if(!this.mist.visible)return
    const data=this.mist.geometry.attributes.position
    for(let i=0;i<96;i++){
      const n=i/96
      const u=clamp((1-this.pulse)*1.56-.54*n)
      const r=Math.sin(Math.PI*u)
      const p=this.point.copy(this.origin).lerp(this.base,u)
      p.x+=r*(.27*Math.sign(this.origin.x||1)+.064*Math.cos(tau*(n*3+u*2)))
      p.y+=r*(.17+.07*Math.sin(tau*(n*3+u*2)))
      p.z+=r*.21
      data.setXYZ(i,p.x,p.y,p.z)
    }
    data.needsUpdate=true
  }
}
