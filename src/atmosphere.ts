import * as T from 'three'
import {group,box,mesh,ring,glow,weld,gold,bronze,steel,black,amber,cyan,soft,dark,neon,V} from './models.ts'
import {mix,clamp,type Game} from './game.ts'
import type {Orun} from './orun.ts'

// The promenade looks down on the viaduct. Its console sits in the same
// interaction plane as the cantina projection table.
function promenade(scene:T.Scene,world:Orun,clock:T.IUniform){
  const root=group(scene)
  const model=group(root,0,-.89,-.66)
  box(model,steel,5.82,.26,.87,0,-.16,0,.049)
  box(model,bronze,5.86,.042,.94,0,-.038,0,.017)
  box(model,dark,5.74,.038,.91,0,-.019,0,.014)
  for(const s of [-1,1]){
    box(model,bronze,5.86,.056,.085,0,-.024,s*.45,.02)
    box(model,cyan,5.79,.008,.012,0,.006,s*.415)
    for(let j=0;j<4;j++){
      const column=group(model,s*(1.42+j*.61),-.12,-.17)
      box(column,steel,.117,.75,.29,0,-.228,0,.015)
      box(column,bronze,.164,.29,.72,0,.024,.036,.022)
      box(column,black,.118,.312,.61,0,.024,.066,.018)
      for(let i=0;i<4;i++)box(column,amber,.077,.008,.054,0,.18,.28-.14*i)
      box(column,bronze,.206,.124,.158,0,.215,-.23,.027)
      box(column,cyan,.122,.054,.051,0,.217,-.151,.012)
      box(column,steel,.14,.098,.589,0,-.294,.25).rotation.x=Math.PI*.24
    }
    const post=group(model,s*2.72,.0,-1.2)
    box(post,dark,.195,3.8,.232,0,1.22,0,.025)
    box(post,bronze,.272,2.41,.273,0,1.03,0,.025)
    for(let j=0;j<5;j++){
      box(post,steel,.307,.127,.305,0,.36+j*.423,0,.019)
      box(post,amber,.18,.03,.035,0,.36+j*.423,.163)
    }
    box(post,black,.147,2.7,.136,-.138*s,1.29,0)
    box(post,cyan,.028,2.21,.046,-.151*s,1.22,.076)
  }
  for(let i=-30;i<=30;i++){
    box(model,i%3?gold:amber,.006,.007,i%3?.054:.14,i*.079,.007,.287)
    if(i%3===0)box(model,steel,.009,.019,.44,i*.079,.005,-.077)
  }
  weld(model)
  // An exposed wet lip. Intersect the reflected view ray with the strip lights,
  // then perturb the highlights with expanding rings from individual rain drops.
  const film=mesh(root,new T.PlaneGeometry(5.74,.82),new T.ShaderMaterial({
    uniforms:{storm:world.storm,bolt:world.bolt,time:clock},transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec3 pos;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`varying vec3 pos;uniform float storm,bolt,time;
      void main(){
        vec2 uv=pos.xz*3.5;
        vec2 cell=floor(uv);
        float h=fract(sin(dot(cell,vec2(37.,89.)))*4152.);
        float age=fract(h+time*(.68+h*.54));
        vec2 center=fract(uv)-.5+.16*vec2(sin(h*47.),cos(h*31.));
        float ring=exp(-130.*abs(length(center)-age*.36))*(1.-age);
        float a=dot(pos.xz,vec2(131.,41.));
        vec3 n=normalize(vec3(.023*sin(a+time)+ring*center.x,1.,.017*sin(a-time)+ring*center.y));
        vec3 d=reflect(normalize(pos-cameraPosition),n);
        vec2 hit=pos.xz+d.xz*1.23/max(.01,d.y);
        float rails=exp(-14.*abs(abs(hit.x)-2.59));
        float sheen=pow(1.-d.y,3.);
        vec3 c=vec3(.11,.52,.84)*rails+vec3(.16,.34,.58)*(sheen+.18+bolt)+vec3(.14,.57,.79)*ring;
        gl_FragColor=vec4(c,storm*.72);
      }`
  }),0,-.886,-.66)
  film.rotation.x=-Math.PI/2
  model.traverse(o=>{if(o instanceof T.Mesh&&o.material.isMeshStandardMaterial)o.castShadow=o.receiveShadow=true})
  return root
}

function precipitation(parent:T.Group,uniforms:Record<string,T.IUniform>){
  const vertices:number[]=[],seed:number[]=[]
  let k=42931
  const rng=()=>((k=k*16807%2147483647)/2147483647)
  for(let i=0;i<4300;i++){
    const x=rng()*28-14,y=rng()*15,z=-10.7-rng()*23
    const speed=rng()
    vertices.push(x,y,z,x,y,z)
    seed.push(speed,0,speed,1)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geom.setAttribute('seed',new T.Float32BufferAttribute(seed,2))
  const drops=new T.LineSegments(geom,new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`attribute vec2 seed;uniform float time,storm,bolt;varying float energy;
      void main(){
        float h=mod(position.y-time*(6.+5.*seed.x),15.);
        vec3 v=vec3(position.x,h,position.z);
        v.y+=seed.y*(.10+.33*seed.x);
        v.x+=.33*v.y+.22*sin(position.y*3.+time*1.65);
        energy=storm*(.11+.34*seed.x)*(.49+.51*seed.y)*(.44+.54*bolt)*smoothstep(0.,1.1,h);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
    fragmentShader:`varying float energy;void main(){gl_FragColor=vec4(.47,.76,1.,energy);}`
  }))
  drops.frustumCulled=false
  parent.add(drops)
  return drops
}
function fork(parent:T.Group){
  const branches:number[]=[]
  const path=(x:number,y:number,count:number,fall:number,side:number)=>{
    for(let i=0;i<count;i++){
      const nx=x+side*.42+.97*Math.sin(i*2.472+y*3.27)
      const ny=y-fall*(.6+.52*Math.abs(Math.cos(i*1.33)))
      branches.push(x,y,0,nx,ny,0)
      if(count>20&&i%7===3)path(x,y,9,.31,i%2?-1:1)
      x=nx;y=ny
    }
  }
  path(0,17,36,.59,-.28)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(branches,3))
  const lightning=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xaadfff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  parent.add(lightning)
  return lightning
}
export class Weather{
  intensity=0
  strike=0
  clock=0
  next=3.6
  count=0
  drops:ReturnType<typeof precipitation>
  fork:ReturnType<typeof fork>
  balcony:T.Group
  vapor:T.Points
  windTime={value:0}
  thunder=(pan:number)=>{}
  constructor(scene:T.Scene,world:Orun){
    this.balcony=promenade(scene,world,this.windTime)
    this.drops=precipitation(world.root,{time:this.windTime,storm:world.storm,bolt:world.bolt})
    this.fork=fork(world.root)
    const points=new T.BufferGeometry()
    const vents=new Float32Array(3*160)
    for(let i=0;i<vents.length;i+=3){
      const side=i%2?1:-1
      vents.set([side*(3.4+Math.random()*1.9),Math.random(),-(1+Math.random()*8)],i)
    }
    points.setAttribute('position',new T.BufferAttribute(vents,3))
    this.vapor=new T.Points(points,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{time:world.time,tex:{value:soft},night:world.night},
      vertexShader:`uniform float time;varying float f;
        void main(){
          float a=fract(position.y+time*.137);
          vec3 p=vec3(position.x+.16*sin(4.*a+position.z),1.17+a*2.14,position.z);
          vec4 v=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*v;
          gl_PointSize=min(210.,(260.+a*590.)/max(.1,-v.z));
          f=.067*sin(a*3.14159);
        }`,
      fragmentShader:`varying float f;uniform sampler2D tex;uniform float night;
        void main(){
          gl_FragColor=vec4(mix(vec3(.91,.54,.32),vec3(.29,.62,.84),night),texture2D(tex,gl_PointCoord).a*f);
        }`
    }))
    world.root.add(this.vapor)
  }
  update(world:Orun,dt:number,g:Game|undefined,reduce:boolean,tourStorm=false){
    const storm=g?g.garden?(g.kind==='dew'?.36:.04):g.aboard?(g.kind==='ice'?.68:0):g.guard?(g.wave%2?.81:.27):g.level===9?1:g.level===17?.81:g.level===8||g.level===10?.42:g.level===5?.17:0:tourStorm?1:0
    this.intensity=mix(this.intensity,storm,1-Math.exp(-dt*1.32))
    this.clock+=dt
    this.windTime.value+=dt*(reduce?.34:1)
    this.strike=Math.max(0,this.strike-dt*2.65)
    if(this.clock>this.next&&this.intensity>.28){
      const side=this.count++%2?-1:1
      this.fork.position.set(side*(5.2+2.2*Math.sin(this.count*1.8)),0,-47)
      this.fork.scale.x=side
      this.strike=1
      this.thunder(side*.46)
      this.next=this.clock+6.8+Math.sin(this.count*.64)*2.3
    }
    this.fork.visible=!reduce&&this.strike>.29
    this.fork.material.opacity=this.strike*this.strike*.95
    world.storm.value=this.intensity
    world.bolt.value=reduce?0:this.strike**3*this.intensity
    this.balcony.visible=!!g?.exterior
    this.vapor.visible=!g?.exterior
    this.drops.visible=this.intensity>.02
    world.shift.value=this.balcony.visible?10.91:0
    world.root.position.z=2.25+world.shift.value
  }
}
