import {ceramics,type Shard} from './ceramics.ts'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import {bladePath,sweep,dist,clamp,type Point,type Game,type Hand} from './game.ts'
import type {stage} from './stage.ts'

const ready=R.init()
type Stage=ReturnType<typeof stage>
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const zero=v()
const identity=new T.Quaternion()
const step=1/90
type Bottle=Stage['bottles'][number]&{shell?:Shard[],body:R.RigidBody,home:T.Vector3,center:number,grip:number,age:number,
  volume:number,slope:T.Vector3,surge:T.Vector3,fluidVelocity:T.Vector3,
  pull:number,origin:T.Vector3,tilt:number,loss:number,drive:T.Vector3,spin:T.Vector3,throw:T.Vector3,last:T.Vector3,cooldown:number}
type Chip={skin?:Shard,body:R.RigidBody,age:number,scale:T.Vector3,color:T.Color}
export class Dynamics{
  ready:Promise<void>
  world!:R.World
  deckColliders:R.Collider[]=[]
  chips:Chip[]=[]
  debris:{object:T.Group,body:R.RigidBody,age:number}[]=[]
  spills:T.Mesh<T.CircleGeometry,T.MeshStandardMaterial>[]=[]
  room:T.Group
  glass:Bottle[]=[]
  instances=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({metalness:.64,roughness:.23}),96)
  clock=0
  previous:Point[]=[]
  level=-1
  get held(){return this.glass.find(b=>b.grip)?.grip??0}
  holds(side:number){return this.glass.some(b=>b.grip===side)}
  handsLast=new Map<number,Point>()
  skipGrip=new Set<number>()
  inDialogue=false
  clink=(x:number,smash:boolean)=>{}
  impact=(x:number,energy:number,cup:boolean)=>{}
  pick=new Map<number,Bottle>()
  contact(side:number){return this.glass.find(b=>b.grip===side)}
  drip=(x:number,volume:number)=>{}
  drops:{source?:Bottle,cup:boolean,amount:number,pos:T.Vector3,vel:T.Vector3,time:number,color:T.Color}[]=[]
  fluid=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({roughness:.09,metalness:.44}),96)
  constructor(set:Stage){
    this.room=set.room
    for(let i=0;i<6;i++){
      const puddle=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshStandardMaterial({metalness:.38,roughness:.096,transparent:true,opacity:.83,depthWrite:false}))
      puddle.rotation.x=-Math.PI/2
      puddle.visible=false
      set.room.add(puddle);this.spills.push(puddle)
    }
    this.instances.frustumCulled=false
    this.fluid.frustumCulled=false;this.fluid.count=0;set.room.add(this.fluid)
    this.instances.count=0
    this.instances.castShadow=true
    set.room.add(this.instances)
    this.ready=ready.then(()=>{
      const world=this.world=new R.World({x:0,y:-9.81,z:0})
      world.timestep=step
      this.deckColliders.push(world.createCollider(R.ColliderDesc.cylinder(.16,2.19).setTranslation(0,-1.04,-.58).setFriction(.61)))
      world.createCollider(R.ColliderDesc.cuboid(9,.1,10).setTranslation(0,-1.8,0))
      for(const side of [-1,1])this.deckColliders.push(world.createCollider(R.ColliderDesc.cylinder(.024,.242).setTranslation(1.36*side,-.856,side>0?-.99:-1.25)))
      this.glass=set.bottles.map(b=>{
        const scale=b.mesh.scale.y,center=b.cup?.163:.207*scale
        const home=b.mesh.position.clone().add(v(0,center-(b.cup?.887:.88),-.58))
        const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(home.x,home.y,home.z).setCcdEnabled(true).setAngularDamping(.58))
        world.createCollider(R.ColliderDesc.roundCuboid(.083,center-.016,.083,.016).setDensity(23).setFriction(.54).setRestitution(.16),body)
        if(!b.cup)world.createCollider(R.ColliderDesc.cylinder(.146*scale,.048).setDensity(12).setTranslation(0,.354*scale,0),body)
        return {...b,body,center,home,volume:1,slope:v(),surge:v(),fluidVelocity:v(),grip:0,age:0,pull:0,origin:v(),tilt:0,loss:0,drive:v(),spin:v(),throw:v(),last:v(),cooldown:0}
      })
    })
  }
  reset(){
    this.breaks=[]
    this.previous=[];this.inDialogue=false;this.skipGrip.clear();this.handsLast.clear();this.pick.clear();this.drops=[];this.fluid.count=0
    for(const b of this.glass){
      b.grip=b.age=b.loss=b.cooldown=0;b.last.set(0,0,0)
      b.mesh.visible=true
      b.volume=1;b.slope.copy(zero);b.surge.copy(zero);b.fluidVelocity.copy(zero)
      if(b.drink){b.drink.visible=true;b.drink.quaternion.identity();b.drink.position.y=.286;b.drink.scale.setScalar(1)}
      b.body.setEnabled(true);b.body.setGravityScale(1,true)
      b.body.setTranslation(b.home,true);b.body.setRotation(identity,true)
      b.body.setLinvel(zero,true);b.body.setAngvel(zero,true);b.body.sleep()
    }
    for(const c of this.chips){c.skin?.mesh.removeFromParent();this.world.removeRigidBody(c.body)}
    this.chips=[];this.instances.count=0
    for(const p of this.spills)p.visible=false
    for(const d of this.debris){this.world.removeRigidBody(d.body);d.object.removeFromParent()}
    this.debris=[]
  }
  detach(source:T.Group,power:number,direction?:T.Vector3){
    if(this.debris.length>=12)return
    source.updateWorldMatrix(true,true)
    const bounds=new T.Box3().setFromObject(source,true)
    const center=bounds.getCenter(v()),size=bounds.getSize(v())
    if(!size.length())return
    const root=new T.Group(),model=source.clone()
    source.matrixWorld.decompose(model.position,model.quaternion,model.scale)
    model.visible=true
    model.position.sub(center)
    root.position.copy(center)
    root.add(model)
    this.room.add(root)
    const dir=direction??v(center.x>0?1:-1,.25,0)
    const side=Math.sign(Math.abs(dir.x)>.5?dir.x:dir.y)
    const body=this.world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(center.x,center.y,center.z)
      .setLinvel(dir.x*power,.65+dir.y*power,.29+Math.random()*.58)
      .setAngvel(v(4.7*side,2.2*side,3.38)).setCcdEnabled(true))
    // Fit a local convex hull to the assembly so spinning fragments can
    // settle on an edge or collide with a cup.
    const cloud:number[]=[]
    model.updateWorldMatrix(false,true)
    const p=v()
    model.traverse(child=>{
      if(!(child instanceof T.Mesh))return
      const a=child.geometry.getAttribute('position')
      for(let i=0;i<a.count;i+=3){
        p.fromBufferAttribute(a,i).applyMatrix4(child.matrixWorld)
        cloud.push(p.x,p.y,p.z)
      }
    })
    const shape=R.ColliderDesc.convexHull(new Float32Array(cloud))??R.ColliderDesc.ball(.122)
    this.world.createCollider(shape.setFriction(.62).setRestitution(.32).setDensity(12),body)
    this.debris.push({object:root,body,age:0})
  }
  // Give droplets the velocity of the rim. Only actual impacts wet the deck.
  private issue(pos:T.Vector3,vel:T.Vector3,cup:boolean,amount:number,source?:Bottle){
    if(this.drops.length>=this.fluid.instanceMatrix.count)return false
    this.drops.push({color:new T.Color(cup?0xff942b:0x49ffdb),time:0,pos,vel,amount,cup,source})
    return true
  }
  spill(pos:T.Vector3,cup:boolean,volume=1){
    for(let i=0;i<29;i++){
      const strength=.28+.61*Math.random(),a=i*2.4
      if(!this.issue(pos.clone(),v(Math.cos(a)*strength,Math.random()*1.6,Math.sin(a)*strength),cup,volume/29))break
    }
  }
  private wet(pos:T.Vector3,cup:boolean,amount:number){
    if(Math.hypot(pos.x,pos.z+.58)>2.06)return
    const near=this.spills.find(p=>p.visible&&p.userData.cup===cup&&p.position.distanceToSquared(pos)<.45)
    const p=near??this.spills.find(p=>!p.visible)
    if(!p)return
    if(!near){
      p.position.set(pos.x,-.866+.0006*this.spills.indexOf(p),pos.z)
      p.material.color.set(cup?0x843414:0x085951)
      p.userData={cup,age:0,volume:0}
      p.rotation.z=pos.x*3.45
      p.visible=true
    }
    const data=p.userData
    data.age=Math.min(data.age,.45)
    data.volume+=amount
    data.ring=0
    p.position.x+=(pos.x-p.position.x)*amount/data.volume
    p.position.z+=(pos.z-p.position.z)*amount/data.volume
    this.drip(pos.x*.48,amount)
  }
  private pour(b:Bottle,dt:number){
    const q=b.mesh.quaternion,liquid=b.drink!
    const vel=v().copy(b.body.linvel())
    const delta=vel.clone().sub(b.fluidVelocity)
    b.fluidVelocity.copy(vel)
    // A damped spring drives the free surface, independent of the render rate.
    delta.y=0
    b.surge.addScaledVector(delta.clampLength(0,1.2),3.2)
    const n=Math.ceil(dt*90)
    for(let i=0;i<n;i++){
      b.surge.addScaledVector(b.slope,-236*dt/n).multiplyScalar(Math.exp(-6.2*dt/n))
      b.slope.addScaledVector(b.surge,dt/n).clampLength(0,.26)
    }
    const normal=b.slope.clone().setY(1).normalize().applyQuaternion(q.clone().invert())
    const up=v(0,1,0)
    const lean=Math.acos(clamp(normal.y,-1,1))
    liquid.quaternion.setFromUnitVectors(up,normal)
    liquid.position.y=.071+.215*b.volume
    liquid.scale.x=liquid.scale.z=.78+.22*b.volume
    // The lower the liquid level, the further the player must tip the vessel.
    const over=lean-Math.atan2(.319-liquid.position.y,.115)
    if(over<=0)return
    const flow=Math.min(b.volume,dt*(.34+over*3.8))
    const side=v(-normal.x,0,-normal.z).normalize()
    const lip=side.clone().multiplyScalar(.123).setY(.315-b.center).applyQuaternion(q).add(b.body.translation())
    const speed=side.applyQuaternion(q).multiplyScalar(.51+.37*over).add(vel.clampLength(0,2.8))
    if(this.issue(lip,speed,true,flow,b)){
      b.volume-=flow
      if(b.volume<.001){b.volume=0;liquid.visible=false}
    }
  }
  private catchDrop(d:typeof this.drops[number],previousY:number){
    if(!d.cup||!d.amount||d.vel.y>=0)return false
    for(const other of this.glass){
      if(other===d.source||!other.mesh.visible||!other.drink||other.volume>=1)continue
      const up=v(0,1,0).applyQuaternion(other.body.rotation())
      if(up.y<.88)continue
      const rim=up.multiplyScalar(.315-other.center).add(other.body.translation())
      if(previousY<rim.y||d.pos.y>rim.y||Math.hypot(rim.x-d.pos.x,rim.z-d.pos.z)>.112)continue
      const fill=Math.min(d.amount,1-other.volume)
      other.volume+=fill
      other.drink.visible=true
      other.surge.add(v(rim.x-d.pos.x,0,rim.z-d.pos.z).multiplyScalar(3.2))
      this.drip(rim.x*.48,fill)
      d.amount-=fill
      return d.amount<.0001
    }
    return false
  }
  fracture(at:T.Vector3,color:number,count=14,speed=1){
    for(let i=0;i<count&&this.chips.length<this.instances.instanceMatrix.count;i++){
      const a=i*2.39996,r=speed*(.8+Math.random()*1.3)
      const x=Math.sin(a),z=Math.cos(a),y=Math.random()
      const body=this.world.createRigidBody(R.RigidBodyDesc.dynamic()
        .setTranslation(at.x+x*.089,at.y+.18*y-.09,at.z+z*.082)
        .setLinvel(x*r,.8+1.9*y,z*r)
        .setAngvel(v(z*8,y*9,x*11)).setAngularDamping(.66))
      const scale=v(.016+.02*y,.032+.048*Math.random(),.018)
      this.world.createCollider(R.ColliderDesc.cuboid(scale.x*.76,scale.y*.81,.013).setRestitution(.43).setFriction(.7).setDensity(9),body)
      this.chips.push({body,age:0,scale,color:new T.Color(i%4?color:0xffdb95)})
    }
  }
  crack(b:Bottle,at:T.Vector3,power:number){
    b.shell??=ceramics(b.cup,b.mesh.scale.y,b.center,b.color)
    const q=new T.Quaternion().copy(b.body.rotation())
    const inherited=v().copy(b.last).clampLength(0,3.46)
    inherited.y=Math.max(0,inherited.y)*.61
    for(const [i,skin] of b.shell.entries()){
      if(this.chips.length>=this.instances.instanceMatrix.count)break
      const offset=skin.rest.clone().applyQuaternion(q)
      const pos=at.clone().addScaledVector(offset,1.035)
      const axis=offset.clone().normalize()
      const vel=axis.multiplyScalar((.87+.42*Math.random())*power).addScaledVector(inherited,.6)
      vel.y+=.88+.69*Math.random()
      const body=this.world.createRigidBody(R.RigidBodyDesc.dynamic()
        .setTranslation(pos.x,pos.y,pos.z).setRotation(q).setCcdEnabled(true)
        .setLinvel(vel.x,vel.y,vel.z).setAngularDamping(.71)
        .setAngvel(v(vel.z*6,4.7*Math.cos(i*2.3),-vel.x*6)))
      const collider=R.ColliderDesc.convexHull(skin.points)??R.ColliderDesc.ball(.032)
      this.world.createCollider(collider.setDensity(14).setFriction(.61).setRestitution(.284),body)
      this.room.add(skin.mesh)
      skin.mesh.material.emissive.setScalar(0)
      this.chips.push({body,age:0,scale:v(),color:new T.Color(b.color),skin})
    }
  }
  shock(at:T.Vector3,power:number){
    for(const part of [...this.chips,...this.debris]){
      const axis=v().copy(part.body.translation()).sub(at),length=axis.length()
      if(length>1.6)continue
      axis.y=Math.max(.31,axis.y)
      part.body.applyImpulse(axis.normalize().multiplyScalar(part.body.mass()*power*(1-length/1.6)*.64),true)
    }
    for(const b of this.glass)if(b.mesh.visible&&!b.grip){
      const r=v().copy(b.body.translation()).sub(at)
      const d=r.length()
      if(d<1.48){
        r.y=.46
        const force=power*(1-d/1.48)
        b.body.applyImpulse(r.normalize().multiplyScalar(force*b.body.mass()),true)
        b.body.setAngvel(v(force*1.3,force*.6,-force*1.6*Math.sign(r.x)),true)
      }
    }
  }
  // A fractured vessel retains its actual rigid fragments until they expire.
  // Hold an open palm at the break to draw them back to the original coaster.
  breaks:{item:Bottle,origin:T.Vector3,parts:Chip[],hold:number,side:number,time:number}[]=[]
  mend=(point:T.Vector3,done:boolean)=>{}
  breakPoint(origin:T.Vector3,cam:T.Camera){
    const p=origin.clone().project(cam)
    p.x=clamp(p.x,-.86,.86);p.y=clamp(p.y,-.65,.76)
    return p
  }
  gather(g:Game,hands:Hand[],dt:number,cam:T.Camera){
    for(let i=this.breaks.length-1;i>=0;i--){
      const field=this.breaks[i],p=this.breakPoint(field.origin,cam)
      const b=field.item
      field.time+=dt
      if(field.time>3.91||!field.parts.length){this.breaks.splice(i,1);continue}
      if(!field.side){
        const h=hands.find(h=>h.open&&!this.holds(h.side)&&dist(h,p)<(g.mode==='camera'?.283:.22)&&
          !g.targets.some(t=>dist(h,t)<.248)&&!this.breaks.some(other=>other.side===h.side))
        field.hold=clamp(field.hold+dt*(h?2.3:-3.6))
        if(!h||field.hold<1)continue
        field.side=h.side
        this.mend(field.origin,false)
        field.time=0
        for(const chip of field.parts){
          chip.body.setGravityScale(0,true)
          chip.body.collider(0).setSensor(true)
          chip.age=0
        }
      }
      const t=clamp(field.time/1.06)
      for(const [k,chip] of field.parts.entries()){
        const lerp=clamp((t-.04-(k%4)*.046)*1.37)
        const a=t*9.03+k*2.4,r=.18*Math.sin(Math.PI*t)+.093
        const to=field.origin.clone().lerp(b.home,lerp*lerp*(3-2*lerp))
        to.x+=Math.cos(a)*r
        to.y+=.49*Math.sin(Math.PI*t)+((k%7)/3-1)*b.center
        to.z+=Math.sin(a)*r
        if(chip.skin){
          const f=clamp((t-.46-.016*(k%4))/.39)
          const target=chip.skin.rest.clone().add(b.home)
          to.lerp(target,f*f*(3-2*f))
          const q=new T.Quaternion().copy(chip.body.rotation())
          const delta=q.conjugate()
          chip.body.setAngvel(v(delta.x,delta.y,delta.z).multiplyScalar((delta.w<0?-1:1)*(3+27*f)),true)
          chip.skin.mesh.material.emissive.setRGB(.024,.54,.65).multiplyScalar(Math.sin(t*Math.PI))
        }
        const speed=to.sub(chip.body.translation()).multiplyScalar(18+12*t).clampLength(0,9)
        chip.body.setLinvel(speed,true)
      }
      if(t<1)continue
      for(const c of field.parts){
        c.skin?.mesh.removeFromParent()
        this.world.removeRigidBody(c.body)
        this.chips.splice(this.chips.indexOf(c),1)
      }
      b.mesh.visible=b.shade.visible=true;b.age=0;b.last.set(0,0,0);b.cooldown=.23
      b.body.setEnabled(true);b.body.setGravityScale(1,true)
      b.body.setTranslation(b.home,true);b.body.setRotation(identity,true)
      b.body.setLinvel(zero,true);b.body.setAngvel(zero,true)
      this.breaks.splice(i,1)
      this.mend(b.home,true)
    }
  }
  tick(dt:number,g:Game,hands:Hand[],cam:T.Camera,at:(p:Point,z:number)=>T.Vector3){
    if(g.run!==this.level){
      this.level=g.run;this.reset()
      for(const collider of this.deckColliders)collider.setEnabled(!g.landing)
    }
    const live=g.state==='live'
    // A pinch already held during a line must be released before grabbing.
    for(const h of hands){
      if(!h.grip)this.skipGrip.delete(h.side)
      else if(live&&this.inDialogue)this.skipGrip.add(h.side)
    }
    this.inDialogue=g.state==='intro'
    const active=hands.filter(h=>h.active)
    const hand=active.find(h=>h.side===g.dominant)??active[0]
    const path=g.saber&&hand&&live?bladePath(hand,g.aspect):[]
    const old=this.previous
    this.previous=path
    const moving=old.length===path.length&&path.some((p,i)=>dist(p,old[i])>dt*.94)
    if((g.landing||g.archive||g.garden||g.exterior||g.aboard)&&this.glass.some(b=>b.mesh.visible)){
      for(const b of this.glass){
        b.body.setEnabled(false);b.mesh.visible=false
      }
    }
    this.pick.clear()
    if(live&&!g.grabbed&&!g.saber){
      for(const h of active){
        if(this.holds(h.side)||g.targets.some(o=>dist(o,h)<.29))continue
        let closest=g.mode==='camera'?.221:.163
        for(const b of this.glass){
          if(!b.mesh.visible||b.grip)continue
          const center=v().copy(b.body.translation()),q=b.body.rotation()
          for(const y of (b.cup?[-.56,0,.67]:[-.66,0,.66,1.42,1.98])){
            const point=v(0,b.center*y,0).applyQuaternion(q).add(center).project(cam)
            const d=dist(h,point)
            if(d<closest&&point.z<1){this.pick.set(h.side,b);closest=d}
          }
        }
        const item=this.pick.get(h.side)
        if(item&&h.grip&&!this.skipGrip.has(h.side)){
          item.grip=h.side;item.loss=item.age=item.pull=0
          item.origin.copy(item.body.translation());item.tilt=h.tilt
          item.throw.set(0,0,0);item.body.setGravityScale(0,true)
          item.body.wakeUp()
          this.clink(h.x,false)
        }
      }
    }
    for(const b of this.glass){
      if(!b.mesh.visible)continue
      const body=b.body
      const pos=v().copy(body.translation())
      const screen=pos.clone().project(cam)
      const projected=[-.57,0,.67,1.68].map(y=>v(0,b.center*y,0).applyQuaternion(body.rotation()).add(pos).project(cam))
      const cut=moving&&projected.some(q=>path.some((p,i)=>sweep(p,old[i],q)<.091))
      const speed=body.linvel()
      if(!g.saber&&!b.grip&&live&&body.isSleeping()){
        for(const h of active){
          const last=this.handsLast.get(h.side)
          if(!last||!h.open||this.holds(h.side)||g.targets.some(a=>dist(a,h)<.27))continue
          const force=dist(last,h)/Math.max(.008,dt)
          if(force>1.92&&dist(h,last)<.45&&projected.some(q=>sweep(last,h,q)<.066)){
            const push=v((h.x-last.x)*1.6,.026,-.045).normalize().multiplyScalar(clamp(force*.37,.41,2.21))
            body.setLinvel(push,true)
            body.setAngvel(v(-1.8,.63,-push.x*3.4),true)
            this.clink(screen.x,false)
          }
        }
      }
      const hardFall=!b.grip&&b.age>(b.cup?2.72:3.45)&&speed.y>-1
      // A horizontal impact only breaks a thrown vessel if it has
      // actually decelerated on contact. A fast sweep alone is harmless.
      const jolt=b.last.distanceTo(speed)
      const impact=!b.grip&&b.cooldown<=0&&jolt>3.61&&Math.hypot(b.last.x,b.last.z)>3.22
      if(cut||hardFall||impact){
        const first=this.chips.length
        this.crack(b,pos,impact?1.47:1.2)
        if(!g.saber&&live&&this.chips.length-first>=6){
          this.breaks.push({item:b,origin:pos.clone(),parts:this.chips.slice(first),side:0,hold:0,time:0})
        }
        if(!b.drink||b.drink.visible)this.spill(pos,b.cup,b.volume)
        if(b.drink){b.drink.visible=false;b.volume=0}
        this.clink(screen.x,true)
        b.mesh.visible=b.shade.visible=false
        body.setEnabled(false)
        b.grip=0
        continue
      }
      b.cooldown-=dt
      if(!b.grip&&jolt>.69&&b.cooldown<=0){
        this.impact(screen.x,jolt*.42,b.cup);b.cooldown=.084
      }
      b.last.copy(speed)
      b.age=b.grip?0:-speed.y
      if(b.grip){
        const h=active.find(h=>h.side===b.grip)
        if(h?.grip&&live&&!g.saber){
          b.loss=0
          const target=at(h,.256+.31*h.depth)
          target.y=clamp(target.y,-.852+b.center,.85)
          b.pull=clamp(b.pull+dt/(b.cup?.245:.308))
          const f=b.pull*b.pull*(3-2*b.pull)
          b.drive.lerpVectors(b.origin,target,f)
          b.drive.y+=.224*Math.sin(Math.PI*f)
          // A wrist tilt pours tea. The resting wrist doesn't spin the vessel.
          const roll=clamp((h.tilt-b.tilt)*1.26,-1.65,1.65)
          b.spin.set(-.09*h.depth,(h.roll??0)*1.56,roll)
          if(b.pull===1)b.throw.lerp(v().copy(speed).clampLength(0,5.6),1-Math.exp(-dt*25))
        }else if(!h&&live&&g.mode==='camera'&&(b.loss+=dt)<.64){
          b.throw.set(0,0,0)
        }else{
          body.setGravityScale(1,true)
          body.setLinvel(b.throw.multiplyScalar(1.09),true)
          b.grip=0;this.clink(screen.x,false)
        }
      }
    }
    this.gather(g,live&&!g.saber&&!g.grabbed?active:[],dt,cam)
    this.handsLast.clear()
    if(live)for(const h of active)this.handsLast.set(h.side,{x:h.x,y:h.y})
    this.clock+=dt
    while(this.clock>=step){
      // Limit drive force rather than teleporting a collider through other props.
      for(const b of this.glass)if(b.grip){
        const body=b.body
        const wanted=v().copy(b.drive).sub(body.translation()).multiplyScalar(36).clampLength(0,8.4)
        const dv=wanted.sub(body.linvel()).clampLength(0,step*(b.cup?91:74))
        body.applyImpulse(dv.multiplyScalar(body.mass()),true)
        const aim=new T.Quaternion().setFromEuler(new T.Euler(b.spin.x,b.spin.y,b.spin.z,'ZXY'))
        const error=aim.multiply(new T.Quaternion().copy(body.rotation()).invert())
        body.setAngvel(v(error.x,error.y,error.z).multiplyScalar(error.w>=0?37:-37).clampLength(0,9),true)
      }
      this.world.step();this.clock-=step
    }
    const frame=new T.Matrix4()
    for(let i=this.drops.length-1;i>=0;i--){
      const d=this.drops[i]
      const y=d.pos.y
      d.time+=dt;d.vel.y-=dt*9.81
      d.pos.addScaledVector(d.vel,dt)
      if(this.catchDrop(d,y)){this.drops.splice(i,1);continue}
      if(d.pos.y<-.87&&d.vel.y<0&&Math.hypot(d.pos.x,d.pos.z+.58)<2.19){
        d.pos.y=-.868;d.vel.y*=-.26;d.vel.x*=.7;d.vel.z*=.7
        if(d.amount)this.wet(d.pos,d.cup,d.amount)
        d.amount=0
      }
      if(d.time>.86||d.pos.y<-.86&&Math.abs(d.vel.y)<.11)this.drops.splice(i,1)
    }
    this.drops.forEach((d,i)=>{
      const r=.018*clamp(1-d.time)
      frame.makeScale(r,r*(1+Math.abs(d.vel.y)*.37),r).setPosition(d.pos)
      this.fluid.setMatrixAt(i,frame);this.fluid.setColorAt(i,d.color)
    })
    this.fluid.count=this.drops.length;this.fluid.instanceMatrix.needsUpdate=true
    if(this.fluid.instanceColor)this.fluid.instanceColor.needsUpdate=true
    for(const b of this.glass)if(b.mesh.visible){
      const p=b.body.translation()
      b.mesh.quaternion.copy(b.body.rotation())
      if(b.drink?.visible)this.pour(b,dt)
      b.mesh.position.set(p.x,p.y+.89,p.z+.58).add(v(0,-b.center,0).applyQuaternion(b.mesh.quaternion))
      b.shade.position.set(p.x,b.cup&&Math.abs(p.x)>1.11?.064:.024,p.z+.58)
      b.shade.visible=p.y>-.91&&Math.hypot(p.x,p.z+.58)<2.07
      b.shade.material.opacity=clamp(1-(p.y+.88-b.center)*1.6)
    }
    for(const p of this.spills)if(p.visible){
      const age=p.userData.age+=dt
      const ripple=p.userData.ring+=dt
      const wave=Math.exp(-7*ripple)*Math.sin(32*ripple)
      const r=clamp(age*4.2)*Math.sqrt(p.userData.volume)*(.235+.018*wave)
      p.material.roughness=.096+.045*wave
      p.scale.set(r*1.23,r*.72,1)
      p.material.opacity=.79*clamp(8-age)
      if(age>=8)p.visible=false
    }
    for(let i=this.debris.length-1;i>=0;i--){
      const d=this.debris[i]
      d.age+=dt
      d.object.position.copy(d.body.translation())
      d.object.quaternion.copy(d.body.rotation())
      d.object.scale.setScalar(clamp((5.1-d.age)*2))
      if(d.age>5.1){
        d.object.removeFromParent()
        this.world.removeRigidBody(d.body);this.debris.splice(i,1)
      }
    }
    const mat=new T.Matrix4()
    for(let i=this.chips.length-1;i>=0;i--){
      const c=this.chips[i]
      c.age+=dt
      if(c.age>4.1){c.skin?.mesh.removeFromParent();this.world.removeRigidBody(c.body);this.chips.splice(i,1)}
    }
    this.chips.forEach((c,i)=>{
      const size=clamp((4.1-c.age)*2)
      if(c.skin){
        c.skin.mesh.position.copy(c.body.translation())
        c.skin.mesh.quaternion.copy(c.body.rotation())
        c.skin.mesh.scale.setScalar(size)
        mat.makeScale(0,0,0)
      }else mat.compose(v().copy(c.body.translation()),new T.Quaternion().copy(c.body.rotation()),c.scale.clone().multiplyScalar(size))
      this.instances.setMatrixAt(i,mat)
      this.instances.setColorAt(i,c.color)
    })
    this.instances.count=this.chips.length
    this.instances.instanceMatrix.needsUpdate=true
    if(this.instances.instanceColor)this.instances.instanceColor.needsUpdate=true
  }
}
