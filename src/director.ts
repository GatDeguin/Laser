import {V,group,glow} from './models.ts'
import {traveller} from './family.ts'
import type {Renderer} from './render.ts'
import type {Film} from './film.ts'
import {clamp,mix} from './game.ts'

const smooth=(n:number)=>clamp(n)**2*(3-2*clamp(n))
const pulse=(n:number)=>Math.sin(Math.PI*clamp(n))**2
// All lenses are in stage coordinates. Nearby actors move independently of
// the dolly. No displacement is applied to the physical interaction plane.
export function setupDirector(r:Renderer){
  const hub=group(r.scene)
  const ona=traveller(hub,false)
  const brakes=[-2.25,-1.55,-.48,.48,1.55,2.25].map(dx=>{
    const flare=glow(hub,0xff8129,.55,0,-1.26,-10.01)
    return {flare,dx}
  })
  const reply=glow(hub,0xffcd77,1.36,.83,-.7,-10.04)
  return {hub,frame(film:Film,reduce:boolean){
    const {shot,clock:t,u}=film
    const {world,robot,lights}=r.set
    const cam=r.camera
    const m=reduce?.09:1
    const f=reduce?.55:smooth(u)
    const voice=film.cast.articulation
    const bob=.029*Math.sin(2.78*t)*m
    hub.visible=true
    r.set.beam.visible=shot==='table'||shot==='radio'
    ona.root.visible=shot==='ona'
    reply.visible=shot==='answer'
    for(const p of r.players)p.root.visible=p.bracer.visible=p.cursor.visible=false
    for(const l of lights)l.base.visible=false
    if(shot!=='radio')world.call?.(undefined,reduce)
    if(shot==='table'&&film.reel.shots[0][0]==='answer')world.night.value=.61
    r.sword.root.visible=r.sword.trail.visible=false
    r.sword.light.intensity=0
    if(shot!=='table')r.diorama.root.visible=false
    const nim=world.nim
    nim.visible=false
    world.guidePos.value.set(0,50,0)
    const moveNim=(x:number,y:number,z:number,turn:number)=>{
      nim.visible=true
      nim.position.set(x,y,z).sub(world.root.position)
      nim.rotation.set(.028*Math.cos(t*2)*m,turn,bob*2.14)
      world.guidePos.value.set(x,y,z)
    }
    const shotAt=(x:number,y:number,z:number,tx:number,ty:number,tz:number,fov:number)=>{
      cam.aspect=r.aspect
      cam.fov=Math.min(84,2*Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,1.36/r.aspect))*180/Math.PI)
      cam.position.set(x,y,z)
      cam.lookAt(tx,ty,tz)
      const focalDistance=Math.hypot(tx-x,ty-y,tz-z)
      r.optics.focusPlane.value=focalDistance<5?focalDistance:0
      cam.updateProjectionMatrix()
      // Keep the subject on its mark while the viewer moves relative to it.
      // Shift the frustum at the focus distance of this shot, in lens space.
      const eye=film.offset
      if(!reduce&&(eye.x||eye.y||eye.z)){
        const distance=Math.hypot(tx-x,ty-y,tz-z)+eye.z
        cam.position.add(new V(eye.x,eye.y,eye.z).applyQuaternion(cam.quaternion))
        const projection=cam.projectionMatrix.elements
        projection[8]=-eye.x*projection[0]/distance
        projection[9]=-eye.y*projection[5]/distance
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
      }
      cam.updateMatrixWorld()
    }
    if(world.train&&film.braking){
      // Constant deceleration into the same stop used by the gameplay model.
      const settle=Math.max(0,t-3.21)
      const travel=reduce?0:-3.78*film.speed**2+.029*Math.sin(settle*10)*Math.exp(-4*settle)
      world.rail.value=world.train.position.x=-.92+travel
      world.train.position.y=.006*Math.sin(t*21)*film.speed*m
    }
    for(const {flare,dx} of brakes){
      flare.visible=film.speed>0&&!reduce
      if(!flare.visible)continue
      flare.position.x=world.rail.value+dx
      const heat=Math.sin(film.speed*Math.PI)*(.81+.16*Math.cos(t*12+dx))
      flare.material.opacity=heat
      flare.scale.set(.3+heat*.32,.09+heat*.12,1)
    }
    switch(shot){
      case 'bridge':
      case 'storm':
      case 'sky':
      case 'answer':{
        const storm=shot==='storm',end=shot==='sky'
        if(shot==='answer'){
          const light=pulse((t-.83)/.59)+pulse((t-1.83)/.59)
          world.signalBeat.value=light
          reply.material.opacity=light*(reduce?.39:.89)
          reply.scale.setScalar(.39+light*1.42)
          world.night.value=.57
          shotAt(3.76-1.5*f,-.16-.3*f,-7.83,.65,-.78,-10.48,36)
        }else if(end){
          world.night.value=.18*(1-f)
          if(world.train)world.train.visible=false
          world.rail.value=90
          world.beacon.value=Number(film.choice!==0)
          shotAt(-2+2*f,.28+.77*f,-3.32,.2,.16+1.16*f,-11,55)
        }else{
          const opening=film.braking
          world.night.value=storm?.88:opening?.19*f:.27
          if(opening||storm)shotAt((storm?-1:1)*mix(-4.7,-1.1,f),mix(1.39,-.096,f),-3.7-f*1.62,-.69-(reduce?0:2.51*film.speed**2),mix(.47,-.59,f),-10.45,48-f*12)
          else shotAt(4.96-2.66*f,.21+.51*f,-5.95,-.33,-.6,-10.52,44+f*6)
        }
        break
      }
      case 'alarm':{
        const beacon=(.5-.5*Math.cos(t*5.7))*m
        world.night.value=.24
        robot.g.visible=true
        robot.g.position.set(-.5+.34*f,.47+bob,-20.15)
        robot.g.rotation.y=.63-.52*f
        robot.g.scale.setScalar(1.08)
        r.lamp.position.set(.13,.49,-19.45)
        r.lamp.color.set(0xff4617)
        r.lamp.intensity=.86+.7*beacon+.3*voice
        shotAt(1.8-1.51*f,.32+.41*f,-16.39-f*1.17,-.33,.18+f*.19,-20.33,45-4*f)
        break
      }
      case 'promise':{
        const turn=smooth((u-.26)*1.65)*m
        robot.g.visible=true
        robot.g.position.set(-.62,.12+bob,-1.32)
        robot.g.scale.setScalar(.96)
        robot.g.rotation.y=.38+.56*turn
        moveNim(.59,.036-bob,-.67,-.86-.28*turn)
        r.lamp.position.set(-.08,.38,-.24)
        r.lamp.color.set(0xffaa66)
        r.lamp.intensity=.75+.32*voice
        shotAt(.95-.83*f,.24+.11*f,1.74-f*.42,-.21+.37*f,.084,-1.07,39)
        break
      }
      case 'memory':{
        const join=smooth((film.cast.since-.57)/1.92)
        const x=-1.595+1.179*join
        r.lamp.position.set(x+.51,.56,.16)
        r.lamp.color.set(0xffc28d)
        r.lamp.intensity=.59+.13*voice
        shotAt(x+.94-.25*f,.34-.08*f,1.36+.51*f,x+.12+.38*f,.26,-.57,41)
        break
      }
      case 'table':
        shotAt(-.92+f*1.26,.021-f*.31,1.67-f*1.05,0,-.33-.17*f,-.58,42-f*6)
        break
      case 'broken':{
        const k=reduce?1:smooth(t*.61)
        moveNim(-1.56+.66*k,.19-.26*k+bob,.32,.53-.36*f)
        world.joints.get('NimFinR')!.visible=false
        world.shutter.value=.26+.23*pulse((t-2.38)/1.5)
        world.guidePower.value=.27+.15*Math.sin(t*4.3)*m
        nim.rotation.z=-.17+bob
        shotAt(-.05-.83*f,.24-.17*f,1.97-.32*f,-.89,-.05,.28,41)
        break
      }
      case 'ona':
        ona.root.position.set(-.97,.284+bob,-.12)
        ona.root.rotation.y=.44+.16*Math.cos(t*1.3)*m
        ona.act(t,new V(.47,-.29+.4*f,0),reduce,.58*pulse((t-1.55)/2),0,voice)
        r.lamp.position.set(-.45,.25,.41)
        r.lamp.color.set(0xffb379)
        r.lamp.intensity=.78+.19*voice
        shotAt(-.29-.35*f,.04+.16*f,1.94-.18*f,-.83,.17,-.08,45)
        break
      case 'petals':
        shotAt(1.01-1.33*f,-.43+.56*f,1.84-.64*f,.12,.007,-.09,46)
        break
      case 'guard':
        robot.g.position.set(0,.14+bob,-1.56)
        robot.g.scale.setScalar(1.24)
        robot.g.rotation.y=.39*(1-f)
        shotAt(.91-f,.03+.27*f,2.26-1.87*f,0,.14,-1.53,45-f*10)
        break
      case 'wing':
      case 'transfer':{
        const low=shot==='transfer'
        if(world.train&&film.reel.shots[0][0]==='memory')world.train.visible=false
        moveNim(-.09+.12*Math.cos(t)*m,.116+bob-(low?.284*f:0),-.08,low?-.32:-.92+.99*f)
        nim.rotation.z+=low?-.34*f:.09*Math.sin(t*3)*m
        if(low)nim.rotation.x=.43*f
        r.lamp.position.set(.41,.54,.56)
        r.lamp.color.set(low?0xffa052:0x71efff)
        r.lamp.intensity=low?.73-.38*f:.69+voice*.27
        shotAt(.82-1.13*f,.38-.22*f,1.21+.17*f,-.02,low?-.09:.11,-.01,42)
        break
      }
      case 'station':
        shotAt(-2.1+f*2.1,.24-.18*f,2.19+.14*f,-3.3+3.3*f,.1,-1.26,59-8*f)
        break
      case 'family':
        r.lamp.position.set(.58,.65,.32)
        r.lamp.color.set(0x93efff)
        r.lamp.intensity=.43+voice*.23
        shotAt(-.49+.74*f,.39-.26*f,1.67-f*.47,0,.13,-.69,43)
        break
      case 'radio':
        shotAt(.69-.83*f,.26-f*.21,1.61-.51*f,0,.02,-.66,41)
        break
      case 'letters':
        shotAt(-.27+.49*f,.13+.15*f,1.42+.46*f,0,.11,-.58,43)
        break
      case 'home':{
        if(world.train)world.train.visible=false
        world.rail.value=90
        const bird=r.cab!.bird.root
        bird.position.set(.54-.99*f,.08+bob+.25*Math.sin(f*Math.PI),-.76+.71*f)
        bird.rotation.y-=.56*(1-f)
        bird.scale.setScalar(1.23)
        moveNim(.57,.13-bob,-.23,-.66*f)
        shotAt(.69-1.15*f,.24-.18*f,1.59+.42*f,.21-.18*f,.115,-.29,39)
        break
      }
    }
    world.spark.value.copy(r.lamp.position)
    world.tint.value.copy(r.lamp.color).multiplyScalar(r.lamp.intensity)
    r.optics.table.value=0
    r.optics.ripple.value=0
  }}
}
