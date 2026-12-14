import * as T from 'three'
import {group,V} from './models.ts'
import {mix,clamp,type Game} from './game.ts'
import type {Orun} from './orun.ts'
import {paths} from './expedition.ts'

// Recycled 144 m runs of viaduct. All vertices of a segment wrap together
// behind the viewer. A single deformation keeps ties, gantries and rails joined.
const period=144
const vertex=`
  attribute vec3 paint;
  attribute vec2 tile;
  uniform float travel,turn,phase,slide;
  varying vec3 ink,p,n,local;
  varying float glow;
  void main(){
    vec3 v=(instanceMatrix*vec4(position,1.)).xyz;
    float z=mod(tile.x+travel,144.)-132.;
    v.z+=z;
    local=vec3(v.xy,v.z-travel);
    float bend=turn*.0024*max(0.,-v.z)*max(0.,-v.z);
    v.x+=bend-slide;
    v.y+=.38*sin(v.z*.078-phase)*smoothstep(2.,34.,-v.z);
    ink=paint;glow=tile.y;
    mat3 m=mat3(instanceMatrix);
    n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    p=v;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
  }`
const fragment=`
  uniform float time,night,tunnel,lamp,travel;
  uniform sampler2D stone;
  varying vec3 ink,p,n,local;
  varying float glow;
  void main(){
    vec3 N=normalize(n);
    vec2 uv=abs(N.y)>.55?local.xz:vec2(local.z+.51*local.x,local.y);
    float dust=texture2D(stone,uv*.089).r;
    float detail=texture2D(stone,uv*.41).g;
    float direct=max(.0,dot(N,normalize(vec3(-.42,.67,-.49))));
    float rim=pow(1.-abs(dot(normalize(cameraPosition-p),N)),3.);
    vec3 light=mix(vec3(.48,.29,.225),vec3(.145,.226,.368),night);
    light+=direct*mix(vec3(1.18,.82,.494),vec3(.26,.41,.57),night);
    light*=1.-.81*tunnel;
    float path=fract(local.z/12.);
    vec3 eye=normalize(cameraPosition-p);
    float side=abs(local.x);
    float hot=pow(max(.0,dot(eye,reflect(normalize(vec3(.32,-.15,.84)),N))),53.);
    if(side>8.){
      float stain=texture2D(stone,uv*vec2(.21,.019)).g;
      light*=vec3(1.,.92,.87)*(.61+stain*.53)*(.67+.4*smoothstep(-4.,4.,p.y));
      light+=vec3(.28,.127,.062)*smoothstep(.6,1.,sin(local.z*3.15))*exp(-.33*abs(local.y+1.));
    }else{
      float rail=abs(mod(side+2.09,4.18)-2.09);
      float metal=exp(-18.*abs(rail-1.13));
      float pool=exp(-3.*abs(rail-1.13));
      float arch=exp(-17.*abs(fract((local.z-.32*local.x)/12.)-.05));
      light*=(1.-.61*arch);
      light+=vec3(.036,.325,.45)*(pool+metal*(.58+detail));
      light+=vec3(.47,.19,.05)*exp(-1.6*abs(side-6.62));
      light+=vec3(1.7,1.1,.52)*hot*(.61+.57*dust)*(1.-night);
    }
    float stripe=exp(-7.*abs(path-.58));
    light+=vec3(.19,.67,.89)*stripe*(.18+.78*tunnel)*max(.07,N.y);
    light+=vec3(.78,.31,.09)*max(0.,1.-abs(p.x)*.085)*stripe;
    light+=vec3(.31,.47,.52)*exp(-.021*dot(p.xy,p.xy)-.002*p.z*p.z);
    vec3 c=ink*light*(.53+.58*dust+.21*detail)+vec3(.13,.18,.21)*rim;
    if(glow>.5)c=ink*(1.24+.156*sin(2.*time+p.x));
    float fog=1.-exp(-max(.0,-p.z-6.)*.016);
    vec3 air=mix(vec3(.96,.57,.338),vec3(.206,.196,.335),night);
    air=mix(air,vec3(.044,.086,.13),tunnel);
    c=mix(c,air,fog*(glow>.5?.48:.88));
    c+=vec3(.41,.176,.049)*(1.-night)*exp(-6.6*length(eye.xy-vec2(.171,-.083)))*(1.-tunnel);
    c+=vec3(.3,.56,.84)*lamp*max(.0,N.y);
    gl_FragColor=sRGBTransferEOTF(vec4(max(c,vec3(0.)),1.));
    #include <colorspace_fragment>
  }`
type Set={m:T.Matrix4[],tile:number[],c:number[]}
const make=():Set=>({m:[],tile:[],c:[]})
function populate(parent:T.Group,sets:Set[],material:T.ShaderMaterial){
  sets.forEach(({m,tile,c},i)=>{
    if(!m.length)return
    const geo=i===0?new T.BoxGeometry(1,1,1):i===1?new T.CylinderGeometry(.41,.52,1,12):new T.CylinderGeometry(.31,.61,1,7)
    geo.setAttribute('paint',new T.InstancedBufferAttribute(new Float32Array(c),3))
    geo.setAttribute('tile',new T.InstancedBufferAttribute(new Float32Array(tile),2))
    const o=new T.InstancedMesh(geo,material,m.length)
    m.forEach((matrix,i)=>o.setMatrixAt(i,matrix))
    o.frustumCulled=false
    parent.add(o)
  })
}
const rail=0x77675c,tie=0x25232b,sand=0xa35738,slate=0x504555,warm=0xff8426,ice=0x13eaff
export class Valley{
  root:T.Group
  tube:T.Group
  bridge:T.Group
  gates:T.Group
  exit:T.Group
  far:T.Group
  uniforms
  distance=0
  v=0
  late=0
  collision=0
  constructor(parent:T.Group,world:Orun,stone:T.Texture){
    const root=this.root=group(parent)
    this.tube=group(root)
    this.bridge=group(root)
    this.gates=group(root)
    this.far=group(root)
    this.exit=group(root)
    this.uniforms={travel:{value:0},phase:{value:0},turn:{value:0},slide:{value:0},time:world.time,night:world.night,stone:{value:stone},lamp:{value:0},tunnel:{value:0}}
    const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:this.uniforms})
    const runs=[make(),make(),make()],walls=[make(),make(),make()],tube=[make(),make(),make()]
    let seed=5127
    const rand=()=>((seed=seed*16807%2147483647)/2147483647)
    const temp=new T.Object3D()
    const add=(set:Set[],x:number,y:number,z:number,w:number,h:number,d:number,color:number,angle=0,lit=0,shape=0)=>{
      const batch=set[shape],c=new T.Color(color).convertLinearToSRGB()
      temp.position.set(x,y,0)
      temp.rotation.set(0,0,angle)
      temp.scale.set(w,h,d)
      temp.updateMatrix()
      batch.m.push(temp.matrix.clone());batch.tile.push(z,lit);batch.c.push(c.r,c.g,c.b)
    }
    for(let z=0;z<period;z+=6){
      add(runs,0,-3.37,z,14,.44,6.02,tie)
      for(const lane of [-1,0,1]){
        for(const s of [-1,1]){
          const x=lane*4.18+s*1.13
          add(runs,x,-2.92,z,.22,.44,6.035,rail)
          add(runs,x,-2.674,z,.064,.024,6.032,ice,0,1)
          add(runs,x+.28*s,-3,z,.066,.062,6.035,slate)
        }
        for(let k=0;k<6;k++)add(runs,lane*4.18,-3.07,z+k,3.24,.119,.24,rail)
      }
      for(const s of [-1,1]){
        add(runs,s*6.89,-2.87,z,.39,1.21,6.02,slate)
        add(runs,s*6.71,-2.35,z,.07,.069,5.77,warm,0,1)
        if(z%12===0){
          add(runs,s*7.06,.17,z,.36,6.4,.48,rail)
          for(let j=0;j<7;j++){
            const y=-2.1+.78*j
            add(runs,s*7.06,y,z,.568,.198,.65,j%2?slate:tie)
            add(runs,s*7.06,y+.055,z,.588,.021,.671,warm,0,1)
          }
          add(runs,s*7.3,.07,z,.27,6.1,.251,sand,0,0,1)
          add(runs,s*7.01,3.95,z,.05,1.34,.051,slate)
          add(runs,s*7.01,4.64,z,.17,.14,.17,0xff4a1e,0,1)
          add(runs,s*7.07,3.13,z,.043,.051,12.1,tie)
          add(runs,s*6.79,3.21,z,.042,.039,12.1,tie)
          add(runs,s*6.8,2.38,z,.27,1.85,.24,ice,0,1)
          add(runs,s*6.15,3.47,z,.38,2.43,.52,rail,s*.91)
          add(runs,s*5.28,4.01,z,.48,.22,.48,warm,0,1)
        }
        // Ribbed service tunnel beyond the ice field.
        for(let j=0;j<7;j++){
          const a=(j+.5)*Math.PI/11-.38
          const x=s*8.52*Math.cos(a),y=1+8.52*Math.sin(a)
          add(tube,x,y,z,.35,2.57,6.14,tie,s*a)
          add(tube,x*.954,y*.954,z,.61,2.56,.39,rail,s*a)
          if(j===2||j===5)add(tube,x*.919,y*.919,z,.35,1.58,.32,j===2?warm:ice,s*a,1)
        }
      }
    }
    // Fluted canyons, wind towers, suspended service balconies and homes.
    for(let z=0;z<period;z+=4)for(const s of [-1,1]){
      const x=s*(18+rand()*11),y=-4+rand()*9
      if(z%16===0){
        const cliff=s*(34+rand()*6)
        for(let i=0;i<9;i++){
          const h=11+rand()*16
          const tone=rand()>.62?0xac6a4b:0x844837
          add(walls,cliff+s*i*1.06,h*.5-6,z+i,6+rand()*4,h,12,tone,.11*Math.sin(i),0,2)
        }
      }
      for(let j=0;j<5;j++){
        const top=y-1+rand()*2.9
        const spread=3.4+rand()*3.3
        add(walls,x+s*(j-2)*2.36,top-12,z,spread,24,spread*1.6,rand()<.5?sand:0xd38b59,.026*(rand()-.5),0,2)
        for(const h of [top-1.2,top-1.67,top-.135])add(walls,x+s*(j-2)*2.36,h,z,spread*.824,.23,spread*1.33,slate,0,0,2)
      }
      const xx=s*(12.7+rand()*3.1),top=rand()*4-1
      add(walls,xx,top-5,z,3.31,10,3.4,0xcd8864,0,0,1)
      add(walls,xx,top-.52,z,3.12,.86,3.41,slate,0,0,1)
      add(walls,xx,top-.5,z,3.14,.147,3.45,warm,0,1,1)
      add(walls,xx,top+.03,z,3.49,.216,3.59,rail,0,0,1)
      if(rand()>.57){
        const h=2.5+rand()*6
        add(walls,xx,top+.5*h,z,.64,h,.64,slate,0,0,1)
        add(walls,xx,top+h,z,.26,.29,.26,0xff3612,0,1)
        add(walls,xx,top+h*.7,z,1.13,.32,1.13,rail,0,0,1)
      }
      for(let k=0;k<4;k++){
        const y=top-1.78-k*1.14
        add(walls,xx,y,z,3.34,.22,3.61,slate,0,0,1)
        for(let a=-2;a<=2;a++){
          const phi=a*.52
          add(walls,xx-s*1.554*Math.cos(phi),y+.375,z+1.55*Math.sin(phi),.31,.18,.37,rand()<.28?tie:k===1?ice:warm,0,rand()>.18?1:0)
        }
      }
      if(z%16===0){
        add(walls,xx-s*2.58,top-1.72,z,3.34,.15,1.4,slate)
        add(walls,xx-s*2.67,top-1.59,z,3.16,.089,.56,warm,0,1)
        for(const k of [-1,1])add(walls,xx-s*3.91,top-.85,z+.61*k,.071,1.92,.071,rail)
      }
    }
    populate(root,runs,mat);populate(this.far,walls,mat);populate(this.tube,tube,mat)
  }
  update(g:Game,dt:number,t:number,reduce:boolean){
    const u=this.uniforms
    const moving=g.state!=='lost'&&g.state!=='finished'
    const speed=g.kind==='dock'&&g.state==='won'?0:moving?g.drive:0
    this.v=mix(this.v,speed,1-Math.exp(-dt*1.86))
    this.distance+=dt*this.v*(reduce?3.65:14.4)
    u.travel.value=this.distance
    u.phase.value=this.distance*.058
    u.turn.value=reduce||g.kind==='dock'?0:Math.sin(this.distance*.026)*.84
    u.slide.value=mix(u.slide.value,g.track*4.18,1-Math.exp(-dt*8))
    const entering=g.section===2&&g.state==='won'
    const inside=g.section===3&&g.state!=='won'
    const blend=entering?clamp((g.since-.4)*.52):inside?1:g.section===3?clamp(1-g.since*.46):0
    u.tunnel.value=blend
    this.far.visible=blend<.99
    this.tube.visible=blend>.01
    this.tube.position.z=-(1-blend)*135
    u.lamp.value=reduce?0:(.1+.22*blend)*Math.pow(.5+.5*Math.cos(this.distance*.5236),5)
    this.root.rotation.z=reduce?0:.005*Math.cos(3*t)*this.v+.026*(u.slide.value-g.track*4.18)
    this.root.position.y=reduce?0:this.v*.012*Math.sin(this.distance*1.7)
    this.gates.visible=g.kind==='switch'&&!!g.targets.length
    if(this.gates.visible){
      const depth=g.targets[0].depth
      const z=-56+depth*56.9
      this.gates.position.set(-u.slide.value+u.turn.value*.0024*z*z,.38*Math.sin(z*.078-u.phase.value)*clamp(-z/34),z)
      this.gates.children.forEach((child,i)=>{child.visible=(i%2===0)===(Math.floor(i/2)-1===paths[g.progress])})
    }
  }
}
