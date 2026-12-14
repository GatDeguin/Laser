import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Tracking} from '../src/tracking.ts'
import {anatomy} from '../src/joints.ts'
import {glove,articulate,padCenter} from '../src/glove.ts'

const vec=(x,y,z=0)=>new T.Vector3(x/1000,y/1000,z/1000)
function sample({at=.66,right=true,pinch,fold=0,scale=1,turn=0}={}){
  const joints=[vec(0,0),vec(-24,25),vec(-46,39),vec(-62,56),vec(-78,68)]
  for(const [x,y] of [[-31,74], [0,81], [28,76], [52,62]]){
    let p=vec(x,y)
    joints.push(p)
    for(const [i,len] of [39,24,20].entries()){
      const a=fold*[1.19,2.62,3.55][i]
      p=p.clone().add(vec(0,len*Math.cos(a),-len*Math.sin(a)))
      joints.push(p)
    }
  }
  if(pinch!==undefined)joints[4]=joints[8].clone().add(vec(0,0,pinch))
  for(const j of joints){
    if(!right)j.x*=-1
    j.applyAxisAngle(new T.Vector3(0,1,0),turn)
  }
  const points=joints.map(v=>({x:at+scale*v.x,y:.53-scale*v.y,z:scale*v.z}))
  const world=joints.map(v=>({x:-v.x,y:-v.y,z:v.z}))
  return {right,points,world}
}
const solve=({points,right,world})=>anatomy(points,right?1:-1,1,world)
const tracking=()=>new Tracking({videoWidth:800,videoHeight:800})
function frame(tracker,time,...hands){
  tracker.ingest({time:time-31,hands},time)
  tracker.update(time,.016)
  return tracker.hands[1]
}

test('Una rotación de muñeca conserva la flexión 3D y el tamaño de la palma',()=>{
  for(const right of [true,false]){
    const a=solve(sample({right,fold:.67}))
    const b=solve(sample({right,turn:1.35,fold:.67}))
    assert.ok(Math.abs(a.width-b.width)<.00001)
    assert.ok(Math.abs(a.pose.axes[2]-b.pose.axes[2])>.85)
    assert.equal(a.pose.flex.length,15)
    a.pose.flex.forEach((angle,i)=>assert.ok(Math.abs(angle-b.pose.flex[i])<.00001))
    assert.ok(a.pose.flex[4]>a.pose.flex[3]&&a.pose.flex[4]>a.pose.flex[5])
  }
})
test('Dedos superpuestos a distinta profundidad, pinza y puño tienen estados diferentes',()=>{
  const t=tracking()
  assert.equal(frame(t,100,sample({pinch:65})).grip,false)
  assert.equal(frame(t,155,sample({pinch:18})).grip,true)
  assert.equal(frame(t,210,sample({pinch:39})).grip,true)
  assert.equal(frame(t,265,sample()).open,true)
  assert.equal(frame(t,320,sample({fold:1})).grip,true)
  assert.equal(frame(t,375,sample()).grip,false)
})
test('La mediana de cada palma ignora una lectura extrema durante la calibración',()=>{
  const t=tracking()
  for(let j=0;j<10;j++)frame(t,j*50,sample({right:false,at:.32,scale:j===7?1.7:.85}),sample({scale:1.25}))
  t.calibrate()
  assert.ok(t.reference[1]/t.reference[0]>1.4)
  frame(t,500,sample({right:false,at:.32,scale:.85}),sample({scale:1.25}))
  assert.ok(t.dest.every(h=>Math.abs(h.depth)<.0001))
})
test('La posición ignora temblor leve sin frenar el inicio de un movimiento rápido',()=>{
  const t=tracking()
  const initial=frame(t,0,sample()).x
  for(let k=1;k<20;k++){
    const hand=frame(t,k*50,sample({at:.66+(k%2?1:-1)*.002}))
    assert.ok(Math.abs(hand.x-initial)<.002)
  }
  const h=frame(t,1000,sample({at:.54}))
  assert.ok(h.x<initial-.12)
})
test('La oclusión breve conserva el agarre. Un cuadro inválido no reactiva la mano',()=>{
  const t=tracking(),bad=sample()
  bad.points[11].z=NaN
  frame(t,50,sample({pinch:4}))
  assert.equal(frame(t,155).grip,true)
  assert.equal(frame(t,400,bad).active,false)
  assert.equal(t.hands[1].pose,undefined)
  const h=frame(t,460,sample({at:.31}))
  assert.equal(t.velocity[1].x,0)
  assert.ok(h.active&&h.open&&!h.grip&&h.x<-.3)
})

test('Cada guante comparte malla, conserva su propio esqueleto y pesos normalizados',()=>{
  const a=new T.Group(),b=new T.Group()
  const left=glove(a,[]),right=glove(b,[])
  const hand=a.children[0],g=hand.geometry
  assert.equal(g,b.children[0].geometry)
  assert.equal(hand.skeleton.bones.length,16)
  assert.equal(g.groups.length,3)
  assert.notEqual(left[1][1],right[1][1])
  const weights=g.attributes.skinWeight,ids=g.attributes.skinIndex
  for(let i=0;i<weights.count;i++){
    assert.ok(Math.abs(weights.getX(i)+weights.getY(i)-1)<1e-6)
    assert.ok(weights.getX(i)>=0&&weights.getY(i)>=0&&ids.getX(i)<16&&ids.getY(i)<16)
  }
})
test('La pinza aproxima las dos yemas y los otros dedos conservan su pose',()=>{
  const chain=glove(new T.Group(),[])
  const open=solve(sample())
  articulate(chain,open,0,.07)
  const before=padCenter(chain[3],3)
  const gap=()=>padCenter(chain[1],1).distanceTo(padCenter(chain[0],0))
  assert.ok(gap()>.1)
  const close=solve(sample({pinch:3}))
  articulate(chain,close,0,.07)
  assert.ok(gap()<.033&&gap()>.015)
  assert.ok(before.distanceTo(padCenter(chain[3],3))<1e-6)
  articulate(chain,close,1,.043)
  const small=padCenter(chain[2],2)
  articulate(chain,close,1,.108)
  assert.ok(padCenter(chain[2],2).y>small.y+.045)
})

test('Un barrido rápido de una sola mano no activa la contraria',()=>{
  const t=tracking()
  frame(t,10,sample({at:.72}))
  const right=frame(t,90,{...sample({at:.3}),confidence:.76})
  assert.equal(t.hands[0].active,false)
  assert.ok(right.x<-.18)
})
