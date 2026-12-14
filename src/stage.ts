import {inlay,Motes} from './inlay.ts'
import {sunbird} from './sunbird.ts'
import * as T from 'three'
import {Orun} from './orun.ts'
import {mesh,group,box,cylinder,ring,sphere,bronze,gold,steel,black,leather,dark,lit,white,cyan,amber,red,glow,weld,soft,patina,neon} from './models.ts'
const pi=Math.PI,tau=pi*2
const glaze={clearcoat:.96,clearcoatRoughness:.096,metalness:.38,roughness:.25,bumpMap:patina,bumpScale:.0013}
const jade=new T.MeshPhysicalMaterial({...glaze,color:0x12494a})
const bottle=new T.MeshPhysicalMaterial({...glaze,color:0x7a3514})
function infusion(cup:T.Group,time:T.IUniform){
  const drink=group(cup,0,.286)
  cylinder(drink,new T.MeshPhysicalMaterial({color:0x9a3c10,roughness:.12,clearcoat:1,clearcoatRoughness:.06}),.113,.005,0)
  ring(drink,lit(0xd58131,.37,.15),.108,.0026,.002,true)
  const geo=new T.BufferGeometry(),seeds=[]
  for(let i=0;i<46;i++)seeds.push(.058*Math.cos(i*5),i/46,.049*Math.sin(i*5))
  geo.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
  const steam=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time,sprite:{value:soft}},
    vertexShader:`uniform float time;varying float strength;
      void main(){
        float age=fract(position.y+.57*time);
        vec3 p=vec3(position.x+age*.072*sin(9.*age+time*2.),.395*age,position.z);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=(58.+255.*age)/max(1.,-v.z);
        strength=sin(age*3.14)*.073;
      }`,
    fragmentShader:`varying float strength;uniform sampler2D sprite;
      void main(){gl_FragColor=vec4(.94,.75,.53,texture2D(sprite,gl_PointCoord).a*strength);}`
  }))
  drink.add(steam)
  return drink
}
function shade(parent:T.Group,x:number,z:number,r:number,y:number){
  const m=new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,color:0x030203})
  const shadow=mesh(parent,new T.PlaneGeometry(r,r),m,x,y,z)
  shadow.rotation.x=-pi/2
  return shadow
}
function deck(p:T.Group,time:T.IUniform){
  const g=group(p,0,-.89,-.58)
  const rig=group(g)
  const bottles=[]
  cylinder(rig,black,2.19,.33,-.17,2.1,96)
  cylinder(rig,bronze,2.21,.058,-.052,2.19,96)
  const brass=inlay()
  cylinder(rig,brass.surface,2.17,.06,-.025,2.19,96)
  for(const r of [.2,.28,.48,.75,.8,1.3,1.35,1.39,1.87,1.91,2.1,2.16]){
    ring(rig,r===1.35||r===.28?cyan:bronze,r,.007,.006,true,128)
  }
  for(let i=0;i<120;i++){
    const f=group(rig);f.rotation.y=tau*i/120
    box(f,i%10?gold:amber,i%10?.007:.025,.006,i%5?.044:.095,0,.008,1.46)
    if(i%5===0){
      box(f,bronze,.012,.009,.5,0,.01,1.71)
      box(f,steel,.25,.021,.126,0,.015,2.015,.008)
      for(let j=-2;j<=2;j++)box(f,j===0?amber:black,.022,.012,.074,j*.04,.025,2.013)
      box(f,steel,.018,.008,.5,0,.008,1.02)
    }
  }
  for(let i=0;i<3;i++){
    const part=group(rig);part.rotation.y=i*2*pi/3
    box(part,bronze,.07,.012,.58,0,.01,-.55)
    box(part,cyan,.008,.013,.5,0,.014,-.55)
  }
  cylinder(rig,bronze,.245,.022,.018)
  cylinder(rig,black,.207,.033,.028)
  ring(rig,cyan,.18,.006,.045,true)
  cylinder(rig,jade,.16,.042,.033)
  for(const s of [-1,1]){
    const plate=group(rig,s*1.36,0,s===1?-.41:-.67)
    cylinder(plate,black,.28,.027,.018)
    cylinder(plate,bronze,.26,.035,.035)
    cylinder(plate,leather,.238,.036,.041)
    const cup=group(g,plate.position.x,.055,plate.position.z)
    const shell=new T.CylinderGeometry(.127,.087,.31,40,1,true)
    mesh(cup,shell,s>0?jade:steel,0,.16)
    const lining=new T.CylinderGeometry(.116,.079,.284,40,1,true)
    const enamel=lit(0x2e2020,.18,.23)
    enamel.side=T.BackSide
    mesh(cup,lining,enamel,0,.173)
    for(let i=0;i<4;i++)cylinder(cup,i===3?gold:bronze,.096+i*.01,.016,.05+i*.084)
    cylinder(cup,black,.083,.03,.019)
    ring(cup,gold,.123,.006,.317,true)
    for(let k=0;k<18;k++){
      const trim=group(cup)
      trim.rotation.y=k*Math.PI/9
      box(trim,k%3?steel:gold,.011,.05,.006,0,.176,.109)
    }
    weld(cup)
    bottles.push({mesh:cup,drink:infusion(cup,time),shade:shade(g,cup.position.x,cup.position.z,.8,.065),color:s>0?0x27d8d0:0xba8448,cup:true})
    for(let i=0;i<(s===1?3:2);i++){
      const b=group(g,s*(1.55+i*.185),0,-.89+i*.33)
      const material=i===(s===1?1:0)?jade:bottle
      b.scale.y=s===1?1-i*.21:.73+i*.37
      cylinder(b,material,.117,.39,.21,.115)
      cylinder(b,material,.044,.09,.445,.117)
      cylinder(b,material,.045,.24,.59)
      for(const y of [.051,.38,.508,.7])cylinder(b,bronze,y>.4?.056:.121,.022,y)
      cylinder(b,i===1?cyan:amber,.118,.012,.116)
      for(let j=0;j<5;j++)ring(b,steel,.117,.004,.142+j*.012,true,24)
      for(let k=0;k<7;k++){
        const band=group(b,0,.30)
        band.rotation.y=k*.897
        box(band,gold,.024,.04+.032*(k%3),.005,0,0,.117)
      }
      ring(b,gold,.118,.004,.255,true)
      ring(b,gold,.118,.004,.345,true)
      weld(b)
      bottles.push({mesh:b,drink:null,shade:shade(g,b.position.x,b.position.z,.99,.023),color:material===jade?0x2fe4c3:0xffab56,cup:false})
    }
    shade(g,s*1.36,plate.position.z,1.45,.024)

  }
  weld(rig)
  glow(g,0x27ffff,.85,0,.09,0,.52)
  const beam=mesh(g,new T.CylinderGeometry(.42,.145,1.4,48,1,true),new T.ShaderMaterial({
    vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){float k=pow(1.-v.y,3.)*(.15+.06*cos(190.*v.x)); gl_FragColor=vec4(.03,.83,1.,k);}',
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide
  }),0,.765,0)
  const dialLamp=group(g,0,.016,0)
  for(let i=0;i<18;i++){
    const needle=group(dialLamp)
    needle.rotation.y=i*tau/18
    box(needle,i%3?gold:cyan,.009,.003,.056,0,0,.326)
    if(i%3===0)box(needle,cyan,.078,.004,.009,0,0,.41)
  }
  weld(dialLamp)
  return {beam,bottles,deck:g,dialLamp,rig,brass}
}
export function stage(scene:T.Scene){
  const room=group(scene)
  const env=new T.TextureLoader().load('./art/orun.png')
  env.colorSpace=T.SRGBColorSpace
  const world=new Orun(scene)
  const reflection=env.clone()
  reflection.mapping=T.EquirectangularReflectionMapping
  env.onUpdate=()=>{reflection.needsUpdate=true;env.onUpdate=null}
  scene.environment=reflection
  scene.environmentIntensity=1.12
  const {beam,bottles,deck:deckObject,dialLamp,rig,brass}=deck(room,world.time)
  const lights=Array.from({length:13},()=>{
    const base=group(room)
    cylinder(base,bronze,.069,.036,0,.08,8)
    cylinder(base,black,.06,.018,.026,.06,8)
    weld(base)
    const indicator=neon(0x3b6167)
    const stone=mesh(base,new T.OctahedronGeometry(.044),indicator,0,.052)
    const aura=glow(base,0x18ffff,.36,0,.063,0)
    return {base,indicator,stone,aura}
  })
  const robot=sunbird(room)
  const sun=new T.DirectionalLight(0xffb067,4.1)
  sun.position.set(-2,3,-4);scene.add(sun)
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-3.2,right:3.2,bottom:-2.5,top:2.5,near:.1,far:10})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.0065
  sun.shadow.bias=-.00025
  const sky=new T.HemisphereLight(0xffead6,0x7b4937,1.4)
  scene.add(sky)
  room.traverse(o=>{if(o instanceof T.Mesh&&o.material.isMeshStandardMaterial){
    o.castShadow=true;o.receiveShadow=true
  }})
  const key=new T.DirectionalLight(0xfee5c7,1.55)
  key.position.set(-2,3,2);scene.add(key)
  const fill=new T.DirectionalLight(0x5aefff,1.35)
  fill.position.set(3,-.6,1);scene.add(fill)
  const motes=new Motes(scene)
  return {world,robot,beam,motes,brass,lights,room,bottles,sun,sky,fill,key,deck:deckObject,dialLamp,rig}
}
