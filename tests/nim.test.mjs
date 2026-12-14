import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,blank} from '../src/game.ts'
import {socket,joint,fuse} from '../src/archive.ts'
import {Aim,travel,roomBounds} from '../src/walk.ts'
import {GestureMenu} from '../src/gesture-menu.ts'
import {Tracking} from '../src/tracking.ts'

function rig(mode='camera',fps=60){
  const g=new Game(),h=Object.assign(blank(-1),{active:true})
  g.start(-1);g.mode=mode;g.state='live'
  const w=g.workshop
  const run=secs=>{for(let i=0;i<Math.round(fps*secs);i++)g.update(1/fps,[h])}
  const point=(p,grip)=>Object.assign(h,w.project(p),{grip,open:!grip})
  const grab=()=>{point(w.handle,false);run(.44);point(w.handle,true);run(.18);assert.equal(w.grip,-1)}
  const carry=p=>{point(p,true);run(.68);point(p,false);run(.41)}
  return {g,w,h,run,grab,point,carry}
}
for(const mode of ['camera','mouse'])test('Taller completo con una mano, proyección descentrada y '+mode,()=>{
  const {w,g,h,run,grab,point,carry}=rig(mode,mode==='camera'?24:60)
  w.eye={x:.35,y:-.22,z:1.99}
  g.aspect=mode==='camera'?4/3:16/9
  run(.56);grab()
  carry({...w.handle,y:.59});assert.equal(w.step,1)
  grab();carry(socket);assert.equal(w.step,2)
  grab()
  for(let i=0;i<=55;i++){
    point({x:.409*Math.cos(-i*.096),y:.409*Math.sin(-i*.096),z:.145},true)
    run(.042)
  }
  assert.equal(w.step,3)
  h.grip=false;run(1.72)
  grab();carry(joint);assert.equal(w.step,4)
  grab();carry({...w.handle,y:-.574});assert.equal(w.step,5)
  assert.equal(g.effects.filter(e=>e.cue==='awake').length,1)
  assert.equal(g.effects.filter(e=>e.cue==='latch').length,5)
  assert.equal(g.effects.some(e=>e.cue==='win'),false)
  run(7);assert.equal(g.level,0);assert.equal(g.state,'intro')
})
test('El acople no progresa sin manos y la pieza vuelve al soltarla lejos',()=>{
  const {w,g,h,run,grab,carry,point}=rig()
  grab();carry({...w.handle,y:.63})
  grab();point(socket,true);run(.11)
  h.active=false
  const snap=w.snap
  run(2);assert.equal(w.snap,snap);assert.equal(w.step,1)
  h.active=true;h.grip=false;run(1)
  assert.equal(w.grip,0);assert.ok(Math.abs(w.cell.x-fuse.x)<.001)
})
test('Avance, retroceso y giro nunca se mezclan. Un recuerdo requiere permanencia',()=>{
  const h=Object.assign(blank(1),{active:true,grip:true,x:0,y:0})
  assert.equal(travel(h).speed,1)
  h.x=.7;assert.equal(travel(h).speed,0);assert.ok(travel(h).turn<0)
  h.x=0;h.y=-.6;assert.ok(travel(h).speed<0)
  h.active=false;assert.equal(travel(h).speed,0)
  assert.deepEqual(roomBounds(8,14),{x:2.97,z:12.39})
  const focus=new Aim()
  assert.equal(focus.step(0,.55),false)
  assert.equal(focus.step(1,.14),false)
  assert.equal(focus.step(1,.51),true)
  assert.equal(focus.step(1,.75),false)
})
test('Una inversión del orden de detección al cruzar las palmas no permuta los guantes',()=>{
  const tracker=new Tracking({videoWidth:640,videoHeight:480})
  const marker=(x,right)=>({right,points:Array.from({length:21},(_,i)=>({x:x+.004*(i%3),y:.56-.017*(i%5),z:0}))})
  for(let i=0;i<=10;i++){
    const hands=[marker(.35+.03*i,false),marker(.65-.03*i,true)]
    if(i%2===1)hands.reverse()
    tracker.ingest({hands},100+i*55)
  }
  assert.ok(tracker.dest[0].x>.24&&tracker.dest[1].x<-.24)
  assert.ok(tracker.dest.every(h=>h.spread.every(Number.isFinite)))
})

test('El menú rechaza un puño previo, exige una palma y activa una vez por pinza',()=>{
  const cursor=new GestureMenu(),chosen=[]
  const actions=[0,1,2].map(i=>({
    classList:{add(){},remove(){}},style:{removeProperty(){},setProperty(){}},
    querySelector(){return null},scrollIntoView(){},click(){chosen.push(i)}
  }))
  const options={querySelectorAll:()=>actions}
  const h=Object.assign(blank(1),{active:true,open:false,grip:true,y:0})
  const frame=()=>cursor.update(options,[h],.2)
  for(let i=0;i<5;i++)frame()
  assert.deepEqual(chosen,[])
  h.open=true;h.grip=false;frame()
  h.open=false;h.grip=true;h.y=-.7
  for(let i=0;i<7;i++)frame()
  assert.deepEqual(chosen,[1])
})
