import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {Dynamics} from '../src/physics.ts'
import {Game,blank} from '../src/game.ts'

async function setup(){
  const mesh=new T.Group(),room=new T.Group(),shade=new T.Mesh()
  mesh.position.set(1.55,0,-.89)
  const dyn=new Dynamics({bottles:[{mesh,shade,color:0xfa7b26}],room})
  await dyn.ready
  const g=new Game(),hand=blank(1)
  g.start()
  g.state='live'
  hand.active=true
  const camera=new T.PerspectiveCamera(48,16/9,.045,430)
  camera.position.z=2.25
  camera.updateMatrixWorld()
  const frame=(n=1)=>{for(let i=0;i<n;i++)dyn.tick(1/60,g,[hand],camera,p=>new T.Vector3(p.x*1.8,p.y,-.4))}
  frame()
  return {dyn,g,hand,frame,camera,glass:dyn.glass[0],body:dyn.glass[0].body}
}
test('Los envases no se mueven solos y caen al abrir la mano',async()=>{
  const {dyn,body,hand,frame,camera,glass}=await setup()
  frame(450)
  const pos=new T.Vector3().copy(body.translation())
  assert.ok(pos.distanceTo(glass.home)<.01,JSON.stringify(pos))
  const p=pos.project(camera)
  Object.assign(hand,{x:p.x,y:p.y,grip:true,open:false})
  frame()
  assert.equal(dyn.held,1)
  Object.assign(hand,{x:.24,y:.65})
  frame(55)
  assert.ok(body.translation().y>.48)
  hand.grip=false
  frame(60)
  assert.equal(dyn.held,0)
  assert.ok(!glass.mesh.visible)
  assert.equal(dyn.instances.count,19)
  frame(261)
  assert.equal(dyn.instances.count,0)
  dyn.reset()
  assert.ok(glass.mesh.visible)
  dyn.world.free()
})
test('El filo barre el envase y el número de fragmentos tiene límite',async()=>{
  const {dyn,g,hand,frame,glass}=await setup()
  g.start(12);g.state='live'
  Object.assign(hand,{x:.38,y:-.41})
  frame(2)
  hand.x=.75
  frame()
  assert.equal(glass.mesh.visible,false)
  for(let i=0;i<20;i++)dyn.fracture(new T.Vector3(),0xff8833)
  assert.equal(dyn.chips.length,96)
  dyn.world.free()
})


test('Los fragmentos siguen el eje local, colisionan y se retiran sin restos',async()=>{
  const {dyn,frame}=await setup()
  const group=new T.Group()
  const geom=new T.BoxGeometry(.26,.1,.05)
  const piece=new T.Mesh(geom)
  group.add(piece)
  for(const sign of [-1,1]){
    group.position.set(0,.25*sign,0)
    dyn.detach(group,1.66,new T.Vector3(0,sign,0))
  }
  assert.equal(dyn.debris.length,2)
  assert.ok(dyn.debris[0].body.linvel().y<0 && dyn.debris[1].body.linvel().y>0)
  frame(110)
  for(const d of dyn.debris)assert.ok(d.object.position.y>-.98)
  const obj=dyn.debris[0].object
  frame(230)
  assert.equal(dyn.debris.length,0)
  assert.equal(obj.parent,null)
  geom.dispose();dyn.world.free()
})
test('El contenido de la taza se derrama al volcarla y se repone al reiniciar',async()=>{
  const {dyn,glass,frame,body}=await setup()
  glass.cup=true
  glass.drink=new T.Group()
  body.setTranslation(new T.Vector3(0,.32,-.37),true)
  body.setGravityScale(0,true)
  body.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),1.42),true)
  frame()
  assert.ok(glass.drink.visible&&glass.volume<1&&glass.volume>.5)
  assert.equal(dyn.spills.filter(s=>s.visible).length,0)
  frame(58)
  assert.ok(!glass.drink.visible)
  assert.equal(dyn.spills.filter(s=>s.visible).length,1)
  dyn.reset()
  assert.ok(glass.drink.visible)
  assert.equal(dyn.spills.filter(s=>s.visible).length,0)
  dyn.world.free()
})

test('Se puede sujetar un objeto por mano y soltarlos por separado',async()=>{
  const room=new T.Group()
  const bottles=[-1,1].map(s=>{
    const mesh=new T.Group(),shade=new T.Mesh()
    mesh.position.set(.94*s,.01,-.11)
    return {mesh,shade,color:0x0efefe}
  })
  const dyn=new Dynamics({bottles,room})
  await dyn.ready
  const g=new Game()
  g.start();g.state='live'
  const cam=new T.PerspectiveCamera(48,16/9,.045,430)
  cam.position.z=2.25;cam.updateMatrixWorld()
  const hands=dyn.glass.map(({home},i)=>{
    const p=home.clone().project(cam)
    return Object.assign(blank(i?1:-1),{x:p.x,y:p.y,active:true,grip:true,open:false})
  })
  const frame=()=>dyn.tick(1/60,g,hands,cam,(h,z)=>new T.Vector3(h.x*1.8,h.y,z))
  frame()
  assert.ok(dyn.holds(-1)&&dyn.holds(1))
  for(const h of hands)h.y=.29
  for(let j=0;j<40;j++)frame()
  for(const x of dyn.glass)assert.ok(x.body.translation().y>.1)
  hands[0].grip=false;frame()
  assert.ok(!dyn.holds(-1)&&dyn.holds(1))
  hands[1].grip=false;frame()
  assert.equal(dyn.held,0)
  dyn.world.free()
})

test('Una mano inmóvil no hace girar la botella y un giro deliberado sí',async()=>{
  const {dyn,body,hand,frame,camera,glass}=await setup()
  const p=glass.home.clone().project(camera)
  Object.assign(hand,{x:p.x,y:p.y,grip:true,open:false})
  frame()
  hand.x=0;hand.y=.27
  frame(130)
  const q={...body.rotation()}
  frame(110)
  assert.ok(new T.Quaternion().copy(q).angleTo(new T.Quaternion().copy(body.rotation()))<.01)
  hand.tilt=.84
  frame(34)
  assert.ok(Math.abs(body.rotation().z)>.43)
  dyn.world.free()
})

test('Un corte breve de la cámara conserva el agarre y el objeto sigue el impulso al soltar',async()=>{
  const {dyn,body,hand,frame,camera,glass,g}=await setup()
  g.mode='camera'
  const p=glass.home.clone().project(camera)
  Object.assign(hand,{x:p.x,y:p.y,grip:true,open:false})
  frame()
  hand.x=.09;hand.y=.1;frame(40)
  hand.active=false;frame(17)
  assert.equal(dyn.held,1)
  hand.active=true;frame(10)
  for(let i=0;i<9;i++){hand.x-=.035;frame()}
  hand.grip=false;frame()
  assert.equal(dyn.held,0)
  assert.ok(body.linvel().x< -1.47)
  frame(100)
  dyn.reset()
  assert.equal(dyn.drops.length,0)
  assert.equal(body.gravityScale(),1)
  dyn.world.free()
})

test('Recomponer una taza rota recupera su cuerpo y deja el líquido en la mesa',async()=>{
  const {dyn,body,glass,hand,frame,camera}=await setup()
  glass.cup=true;glass.drink=new T.Group()
  body.setTranslation(new T.Vector3(.42,.32,-.68),true)
  body.setLinvel(new T.Vector3(0,-3.11,0),true)
  frame(32)
  assert.equal(dyn.breaks.length,1)
  assert.equal(glass.mesh.visible,false)
  const p=dyn.breaks[0].origin.clone().project(camera)
  Object.assign(hand,{x:p.x,y:p.y,open:true})
  frame(38)
  assert.ok(dyn.breaks[0].side===1&&dyn.chips.length>0)
  frame(82)
  assert.equal(dyn.chips.length,0)
  assert.equal(dyn.breaks.length,0)
  assert.equal(glass.mesh.visible,true)
  assert.equal(body.isEnabled(),true)
  assert.ok(new T.Vector3().copy(body.translation()).distanceTo(glass.home)<.035)
  assert.equal(glass.drink.visible,false)
  assert.equal(dyn.spills.filter(p=>p.visible).length,1)
  dyn.world.free()
})

test('Una pinza no omite el diálogo y debe soltarse antes de tomar una taza',async()=>{
  const {dyn,glass,hand,frame,camera,g}=await setup()
  const p=glass.home.clone().project(camera)
  g.start()
  Object.assign(hand,{x:p.x,y:p.y,grip:false,open:true})
  frame(1)
  g.since=1
  hand.grip=true;hand.open=false
  g.update(1/60,[hand]);frame(12)
  assert.equal(g.state,'intro')
  for(let i=0;i<360&&g.state==='intro';i++)g.update(1/60,[hand])
  frame(1)
  assert.equal(g.state,'live')
  assert.equal(dyn.held,0)
  hand.grip=false;hand.open=true;frame(2)
  hand.grip=true;hand.open=false;frame()
  assert.equal(dyn.held,1)
  dyn.world.free()
})

test('Servir de una taza a otra conserva el té y amortigua el oleaje',async()=>{
  const bottles=[-1,1].map(side=>{
    const mesh=new T.Group(),shade=new T.Mesh(),drink=new T.Group()
    mesh.position.set(side*1.36,.055,-.48)
    return {mesh,drink,cup:true,shade,color:0xe69728}
  })
  const dyn=new Dynamics({bottles,room:new T.Group()})
  await dyn.ready
  const g=new Game()
  g.start();g.state='live'
  const cam=new T.PerspectiveCamera(48,16/9,.045,430)
  cam.position.z=2.25;cam.updateMatrixWorld()
  const frame=()=>dyn.tick(1/60,g,[],cam,()=>new T.Vector3())
  frame()
  const [pot,cup]=dyn.glass
  for(const b of dyn.glass)b.body.setGravityScale(0,true)
  pot.body.setTranslation(new T.Vector3(.28,.5,-.38),true)
  cup.body.setTranslation(new T.Vector3(.085,-.38,-.38),true)
  pot.body.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),1.42),true)
  cup.volume=0;cup.drink.visible=false
  for(let i=0;i<90;i++)frame()
  assert.ok(cup.drink.visible&&cup.volume>.98,String(cup.volume))
  assert.ok(Math.abs(cup.volume+pot.volume-1)<.001)
  assert.equal(dyn.spills.filter(x=>x.visible).length,0)
  cup.body.setLinvel(new T.Vector3(.6,0,0),true)
  frame()
  assert.ok(cup.slope.length()>.01)
  cup.body.setLinvel(new T.Vector3(),true)
  for(let i=0;i<125;i++)frame()
  assert.ok(cup.slope.length()<.002)
  dyn.world.free()
})
