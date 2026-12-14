import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {clamp,mix,dist,type Game,type Hand,type Point} from './game.ts'
import {flowers,melody} from './garden.ts'
import {V,group,mesh,ring,glow,lit,neon,sphere,cylinder,box,bronze,gold,dark,amber,weld,patina,soft} from './models.ts'
import type {Dynamics} from './physics.ts'
const pi=Math.PI,tau=2*pi
const ice=0x70ffff,orange=0xffb235,lilac=0xff72cf
const green=lit(0x204e48,.42,.37),carmine=lit(0x934634,.7,.32)
const bright=neon(ice),lightGold=neon(0xffdf94)
const foliage=silk(0x042821,0x16816b)
const mineral=new T.MeshStandardMaterial({color:0xd2e8ff,flatShading:true,metalness:.38,roughness:.14,map:patina,emissive:0x4f6ca1,emissiveIntensity:.33})
const glass=new T.MeshPhysicalMaterial({color:0x14bacd,clearcoat:1,clearcoatRoughness:.16,roughness:.15,metalness:.6,emissive:0x0a7484})
green.bumpMap=carmine.bumpMap=patina
green.bumpScale=carmine.bumpScale=.002
type At=(p:Point,z?:number)=>T.Vector3
const rope=(g:T.Group,points:number[][],r:number,mat:T.Material)=>{
  const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)))
  return mesh(g,new T.TubeGeometry(path,24,r,7,false),mat)
}
// Arched blades in a radial whorl. The UV field runs along the veins even
// as the tips twist out of the plane of the flower.
function blades(count:number,len:number,width:number,arch:number,twist=0){
  const pieces=[]
  for(let i=0;i<count;i++){
    const pos:number[]=[],uv:number[]=[],idx:number[]=[]
    for(let j=0;j<=24;j++)for(let a=0;a<=10;a++){
      const u=j/24,v=a/5-1
      const w=width*(.028+Math.sin(u*pi)**.73)*(.73+.45*u)
      const bend=arch*Math.sin(u*pi)+.02*u+.02*v*v*Math.sin(pi*u)+twist*v*u
      pos.push(w*v+.016*Math.sin(5.6*u+i*3)*u,.023+len*u*(1+.06*Math.cos(i*4)),bend)
      uv.push(a/10,u)
      const h=j*11+a
      if(j<24&&a<10)idx.push(h,h+1,h+11,h+1,h+12,h+11)
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geom.setIndex(idx);geom.computeVertexNormals()
    pieces.push(geom.rotateZ(i*tau/count))
  }
  return mergeGeometries(pieces)!
}
const petals=blades(11,.268,.061,.068,.035),sepals=blades(8,.224,.061,.057,-.022)
const leaves=blades(1,.38,.062,.065,.067)
function silk(hue:number,edge:number,wing=false){
  return new T.ShaderMaterial({
    uniforms:{base:{value:new T.Color(hue)},tip:{value:new T.Color(edge)},time:{value:0},pulse:{value:0},wing:{value:+wing}},
    side:T.DoubleSide,
    vertexShader:`
      varying vec2 st; varying vec3 N,P;
      uniform float time,pulse;
      void main(){
        st=uv;
        vec3 p=position;
        p.z+=st.y*st.y*(.013*sin(time*2.31+8.*p.x+6.*p.y)+.029*pulse);
        P=(modelMatrix*vec4(p,1.)).xyz;N=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      varying vec2 st; varying vec3 N,P;
      uniform vec3 base,tip;uniform float time,pulse,wing;
      void main(){
        vec3 v=normalize(cameraPosition-P),n=normalize(N);
        float x=abs(st.x-.5)*2.,y=st.y;
        float fl=pow(1.-clamp(abs(dot(n,v)),0.,1.),2.);
        float folds=sin(21.*x-4.*y+sin(12.*y));
        float vein=pow(.5+.5*cos(59.*(y-x*.24)+folds*.9),13.)*(1.-x);
        float hair=pow(1.-x,32.);
        float lip=smoothstep(.86,.995,x)+smoothstep(.927,.986,y);
        float band=.5+.5*sin(y*16.-time*3.+x*3.);
        float l=.46+.33*abs(dot(n,normalize(vec3(.43,.84,.4))))+.19*folds;
        vec3 c=mix(base,tip,smoothstep(.21,1.02,y)*(.7+.29*band));
        c*=l*(.55+.65*y+.63*pulse)+.09*vein;
        c+=tip*(.38*fl+.11*vein+.52*hair+.43*pulse*band);
        if(wing>.5){
          float d=length((st-vec2(.54,.68))*vec2(1.,2.2));
          c*=.27+.73*smoothstep(.16,.2,d);
          c+=vec3(1.,.57,.12)*(1.-smoothstep(.01,.036,abs(d-.195)));
          c+=tip*(1.-smoothstep(.05,.106,d));
          c*=.31+.69*smoothstep(.0,.16,abs(sin(18.*y-4.*x)));
        }
        c+=vec3(1.,.51,.145)*(.71+.35*pulse)*lip;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
}
function bruma(root:T.Group){
  const g=group(root),thorax=group(g),eyes=group(g)
  sphere(thorax,green,.047,0,.018,0).scale.y=1.31
  sphere(thorax,bronze,.058,0,.067,.004).scale.set(1,.84,.88)
  for(let i=0;i<6;i++){
    const r=.033-i*.0037
    sphere(thorax,i%2?gold:green,r,0,-.029-.018*i,-.004*i)
    ring(thorax,bright,r,.002,-.029-.018*i,true,18).position.z=-.004*i
  }
  for(const s of [-1,1]){
    sphere(eyes,dark,.025,s*.027,.074,.043)
    sphere(eyes,bright,.015,s*.026,.075,.062)
    sphere(eyes,lightGold,.006,s*.023,.081,.074)
    for(let j=0;j<3;j++)rope(thorax,[[0,.03-j*.023,0],[s*.051,.01-j*.021,.02],[s*.058,-.013-j*.024,.048]],.0025,bronze)
  }
  weld(thorax);weld(eyes)
  const feather=silk(0x0965aa,0x60ffdf,true),tail=silk(0x963986,0xffc872,true)
  const wings=[-1,1].map(s=>{
    const g1=group(g,s*.022,.057,-.014)
    const g2=group(g,s*.018,.008,-.02)
    const feeler=group(g,s*.021,.10,.025)
    const a=mesh(g1,blades(1,.224,.067,.032,.012),feather)
    a.rotation.z=-s*1.04
    const b=mesh(g2,blades(1,.159,.063,.03,.014),tail)
    b.rotation.z=-s*2.1
    rope(feeler,[[0,0,0],[s*.021,.049,.013],[s*.059,.082,.008],[s*.081,.084,.003]],.002,gold)
    sphere(feeler,lightGold,.007,s*.081,.084,.003)
    weld(feeler)
    return {g1,g2,feeler,s}
  })
  const aura=glow(g,0x13ffc7,.49,0,0,-.056,.5)
  function move(t:number,rest:number,reduce:boolean){
    const beat=(reduce?.35:1)*(.39+.39*Math.sin(t*22))*(1-rest)+rest*(.28+.19*Math.sin(t*3.2))
    for(const {g1,g2,feeler,s} of wings){
      g1.rotation.y=s*(beat+.13)
      g2.rotation.y=s*(beat*.74+.14+.13*Math.cos(t*22))
      feeler.rotation.z=s*(.14*Math.sin(4.3*t+s)+.22*rest)
    }
    eyes.scale.y=.21+.79*clamp(Math.abs(t%3.79-2.6)*15)
    eyes.position.y=.075*(1-eyes.scale.y)
    aura.material.opacity=.31+.10*Math.sin(t*3)
    tail.uniforms.time.value=feather.uniforms.time.value=t
  }
  return {g,move}
}
function bloom(root:T.Group,i:number){
  const stem=group(root),head=group(root),base=group(stem),body=group(head)
  // The roots descend to the level of the metal table.
  const s=i-1
  cylinder(base,bronze,.164,.083,.075,.19)
  cylinder(base,dark,.175,.032,.038,.21)
  for(let j=0;j<5;j++)ring(base,j===3?bright:gold,.183-j*.009,.006,.055+j*.015,true)
  for(let j=0;j<18;j++){
    const tab=group(base);tab.rotation.y=tau*j/18
    box(tab,j%3?carmine:gold,.033,.047,.012,0,.081,.173)
  }
  for(let j=0;j<5;j++){
    const a=tau*j/5
    const trace=[]
    for(let k=0;k<=12;k++){
      const f=k/12,r=.043+.054*Math.cos(f*pi*2)
      trace.push([r*Math.cos(a+f*5)+.116*Math.sin(f*pi)*(s||.44),.11+.89*f,-.06+r*Math.sin(a+f*5)])
    }
    rope(base,trace,j%2?.009:.02,j%2?gold:green)
  }
  for(let j=0;j<10;j++){
    const d=j%2?1:-1
    const leaf=mesh(base,leaves,j%3?foliage:bronze,.04*s,.11+j*.045,-.048)
    leaf.rotation.set(.15*j-.59,.32*d,d*(.65+.81*Math.sin(j*3.71)**2))
    leaf.scale.setScalar(1-j*.042)
  }
  weld(base)
  const petal=silk([0xc22764,0x45258e,0x004575][i],[0xffab76,0xfda6ff,0x31ffd1][i])
  const inner=silk([0xac1748,0xac2778,0x127575][i],0xffcb72)
  const skirt=mesh(body,petals,petal)
  const crown=mesh(body,sepals,inner,0,0,.048)
  const heart=group(body,0,0,.093)
  sphere(heart,bronze,.082).scale.z=.65
  ring(heart,gold,.086,.007)
  for(let j=0;j<24;j++){
    const stamen=group(heart);stamen.rotation.z=j*tau/24
    const r=.096+(j%3)*.016
    cylinder(stamen,bronze,.0026,r,r*.5).rotation.x=.21
    sphere(stamen,j%2?amber:lightGold,.007,0,r,.014)
  }
  weld(heart)
  const orb=sphere(body,glass,.054,0,0,.14)
  const halo=glow(body,orange,.53,0,0,.216)
  const shell=group(head,0,0,.034),shards:T.Group[]=[]
  for(let j=0;j<6;j++){
    const shard=group(shell)
    const f=group(shard);f.rotation.z=j*pi/3
    const salt=mesh(f,new T.OctahedronGeometry(1),mineral,0,.079,.036)
    salt.scale.set(.085,.16,.071)
    salt.rotation.x=-.18
    const tip=mesh(f,new T.OctahedronGeometry(1),mineral,.048,.108,.036)
    tip.scale.set(.036,.115,.038);tip.rotation.z=-.32
    box(f,bronze,.012,.116,.014,0,.085,.099).rotation.x=-.17
    weld(shard)
    shards.push(shard)
  }
  const tag=group(head)
  const hook=ring(tag,bright,.094,.012)
  ring(tag,gold,.114,.007)
  glow(tag,ice,.37)
  const mark=group(head,0,0,.194),tone=neon(orange)
  ring(mark,tone,.155,.006)
  for(let j=0;j<8;j++){
    const d=group(mark);d.rotation.z=tau*j/8
    box(d,tone,.011,.029,.01,0,.17)
  }
  weld(mark)
  const shade=mesh(stem,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft,color:0x080211,depthWrite:false,transparent:true}),0,.022,0)
  shade.rotation.x=-pi/2
  stem.traverse(o=>{if(o instanceof T.Mesh&&o!==shade)o.castShadow=o.receiveShadow=true})
  for(const g of [body,shell])g.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=true})
  return {stem,head,body,skirt,crown,heart,petal,inner,orb,halo,shell,shards,tag,hook,mark,tone,scale:.12}
}
function burr(root:T.Group){
  const g=group(root),red=neon(0xff4529),core=group(g)
  sphere(core,carmine,.075)
  for(let i=0;i<11;i++){
    const spine=group(core);spine.rotation.z=i*tau/11
    const thorn=mesh(spine,new T.OctahedronGeometry(.052),i%2?red:carmine,0,.107,0)
    thorn.scale.set(.36,1.3,.36)
  }
  ring(core,red,.084,.006);weld(core)
  glow(g,0xff2b27,.43,0,0,.09,.73)
  return g
}

export class Conservatory{
  root:T.Group
  beds:ReturnType<typeof bloom>[]
  insect:ReturnType<typeof bruma>
  thorns:T.Group[]
  drop:T.Group
  arrow:T.Group
  line:T.Mesh
  cloud=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({toneMapped:false}),280)
  fire=new T.PointLight(0xff9543,0,2.7)
  reply:T.Group
  answer:T.Sprite
  rest=0
  home=0
  sound=()=>{}
  constructor(parent:T.Group){
    this.root=group(parent)
    this.reply=group(this.root,-1.03,-.75,-21.13)
    for(let i=0;i<3;i++){
      const m=neon(ice)
      m.blending=T.AdditiveBlending;m.transparent=true;m.depthWrite=false
      ring(this.reply,m,1,.015)
    }
    this.answer=glow(this.root,0x48ffe8,5,-1.03,-.75,-21.07)
    this.insect=bruma(parent)
    this.beds=flowers.map((_,i)=>bloom(this.root,i))
    this.thorns=[burr(this.root),burr(this.root)]
    this.drop=group(this.root)
    const water=new T.ShaderMaterial({
      vertexShader:`
        varying vec3 n; varying vec3 eye;
        void main(){
          vec3 p=position;
          p.xz*=1.-.32*smoothstep(.02,.1,p.y);
          n=normalize(normalMatrix*normal);
          vec4 at=modelViewMatrix*vec4(p,1.);
          eye=-at.xyz;
          gl_Position=projectionMatrix*at;
        }`,
      fragmentShader:`
        varying vec3 n; varying vec3 eye;
        void main(){
          vec3 N=normalize(n),V=normalize(eye);
          vec3 R=reflect(-V,N);
          float rim=pow(1.-clamp(dot(N,V),0.,1.),1.85);
          float lamp=pow(max(0.,dot(R,normalize(vec3(-.68,.59,.33)))),36.);
          float arch=exp(-abs(length(R.xy-vec2(.08,.32))-.68)*31.);
          float caustic=pow(max(0.,dot(N,normalize(vec3(.23,-.74,.54)))),16.);
          vec3 c=vec3(.001,.055,.134)+vec3(.018,.86,1.)*(.18+.25*R.y+rim+.79*caustic);
          c+=vec3(1.,.72,.41)*arch*.69+lamp*vec3(1.4,1.84,1.89)+vec3(.31,.48,.57)*rim;
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`})
    const bubble=mesh(this.drop,new T.SphereGeometry(.097,40,32),water)
    bubble.scale.y=1.28
    sphere(this.drop,bright,.008,-.024,.046,.083)
    glow(this.drop,ice,.58,0,0,-.07,.72)
    this.arrow=group(this.root)
    for(const d of [-1,1])box(this.arrow,lightGold,.091,.016,.01,d*.033,0).rotation.z=-d*.75
    glow(this.arrow,orange,.33)
    this.line=mesh(this.root,new T.CylinderGeometry(.004,.008,1,8),lightGold)
    this.cloud.frustumCulled=false
    this.root.add(this.cloud)
    parent.add(this.fire)
  }
  breakSalt(i:number,dynamics:Dynamics){
    for(const [j,shard] of this.beds[[1,0,2][i]].shards.entries()){
      const a=j*tau/6
      dynamics.detach(shard,.79,new V(-Math.sin(a),Math.cos(a)*.91,.04))
    }
  }
  hide(){
    this.root.visible=this.insect.g.visible=false
    this.fire.intensity=0
  }
  tick(g:Game,hands:Hand[],at:At,dt:number,t:number,reduce:boolean){
    const story=g.garden,win=g.state==='won',live=g.state==='live'&&g.gap<=0
    const d=g.grove,iceStage=g.kind==='husk',rain=g.kind==='dew',song=g.kind==='aria'
    const finale=song&&win,arrive=finale?clamp((g.since-.37)/4.08):0
    const {g:moth,move}=this.insect
    const companion=g.bruma&&!g.landing&&!story&&!g.archive&&!g.aboard&&!g.exterior&&!g.saber&&g.kind!=='choice'
    this.root.visible=story
    moth.visible=story?(g.blossom>=2||rain&&win):companion
    this.fire.intensity=0
    const motion=reduce?.19:1
    foliage.uniforms.time.value=t*motion*.34
    if(companion){
      const perch={x:-.63,y:.13+.044*Math.sin(t*2.12)*motion}
      const hand=hands.find(h=>live&&h.active&&h.open&&dist(h,perch)<.26)
      this.home=clamp(this.home+dt*(hand?1.88:-3.1))
      if(this.home===1&&!this.rest)this.sound()
      this.rest=this.home===1?1:0
      const aim=at(perch,-.21)
      if(hand)aim.lerp(at({x:hand.x,y:hand.y+.087},.22),this.home)
      moth.position.lerp(aim,1-Math.exp(-dt*8))
      moth.rotation.set(-.16,.33,-.17+.12*Math.cos(t*2.2)*motion)
      moth.scale.setScalar(.48+.27*this.home)
      move(t,this.home,reduce)
      this.fire.position.copy(moth.position);this.fire.position.z+=.17
      this.fire.color.set(ice);this.fire.intensity=.068+.12*this.home
    }
    if(!story)return
    this.home=this.rest=0
    const current=live?d.goal:-1
    const songIndex=finale?Math.floor((g.since-1.25)/.51):-1
    const beat=songIndex>=0&&songIndex<=6?melody[Math.min(songIndex,5)]:-1
    const progress=clamp(g.since/.92)
    const bow=finale?T.MathUtils.smoothstep(g.since,0,1.3):0
    this.reply.visible=this.answer.visible=beat>=0
    if(beat>=0){
      const u=((g.since-1.25)/.51)%1
      this.answer.material.opacity=(reduce?.38:.81)*Math.sin(pi*u)
      this.reply.children.forEach((o,j)=>{
        const v=(u+j)/3
        o.scale.setScalar(.18+v*2.68)
        ;(o as T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>).material.opacity=(reduce?.12:.58)*(1-v)
      })
    }
    for(const [i,b] of this.beds.entries()){
      const cold=iceStage&&[1,0,2].indexOf(i)>=g.progress
      const watered=g.blossom>1||rain&&[2,0,1].indexOf(i)<g.progress
      const focus=i===current
      const pos=at(flowers[i],-.133)
      if(finale){
        pos.y-=bow*(i===1?.54:.1)
        pos.x+=bow*(i-1)*.17
      }
      const rise=iceStage&&g.state==='intro'?progress:1
      b.stem.position.set(pos.x,-.879,pos.z)
      b.stem.scale.y=(pos.y+.879)*rise
      b.head.position.set(pos.x,mix(-.879,pos.y,rise),pos.z)
      const near=hands.some(h=>h.active&&dist(h,flowers[i])<.24)
      const power=(i===beat||focus&&!cold?1:near?.41:watered?.23:.01)
      b.scale=mix(b.scale,cold?.22:watered?1:.79,1-Math.exp(-dt*4.8))
      b.body.scale.setScalar(b.scale*rise*(1+power*.087+motion*.032*Math.sin(t*3.46+i)))
      b.body.rotation.set(-.18+.12*Math.sin(t*1.6+i)*motion,-.22*(i-1),.1*Math.sin(t+i)*motion)
      b.skirt.rotation.z=.059*t+.06*power
      b.crown.rotation.z=-.081*t+.23
      b.heart.rotation.z=.24*t
      for(const m of [b.petal,b.inner]){
        m.uniforms.time.value=t*motion+i
        m.uniforms.pulse.value=mix(m.uniforms.pulse.value,power,1-Math.exp(-dt*8))
      }
      b.halo.material.color.set(focus||beat===i?orange:ice)
      b.halo.material.opacity=.39+.57*power
      b.orb.material=focus||beat===i?amber:glass
      if(finale)b.mark.position.set(0,0,.192)
      else b.mark.position.copy(at(flowers[i],.099)).sub(b.head.position)
      b.mark.visible=focus&&!cold||i===beat
      b.mark.rotation.z=t*(song?-.7:.37)
      b.mark.scale.setScalar(song&&focus?1+1.45*clamp(1-d.phase/.72):1+.046*Math.cos(4*t))
      b.tone.color.set(song&&focus&&!g.primed?ice:rain&&d.wet?ice:orange)
      b.shell.visible=cold
      b.shell.scale.setScalar(rise)
      b.tag.visible=cold&&focus
      if(b.tag.visible){
        b.tag.position.copy(at(d.point,.082)).sub(b.head.position)
        b.hook.rotation.y=.49*Math.sin(t*3.7)
      }
      b.shards.forEach((part,j)=>{
        const a=j*tau/6,k=focus?d.tension:0
        part.position.set(-.039*k*Math.sin(a),.039*k*Math.cos(a),.014*k*Math.sin(j+44*t))
        part.rotation.z=.04*k*Math.cos(j+35*t)
      })
    }
    this.arrow.visible=this.line.visible=live&&iceStage
    if(this.arrow.visible){
      const end=at(d.stem,.084),start=at(d.point,.084),axis=end.clone().sub(start)
      this.arrow.position.copy(end)
      this.arrow.rotation.z=Math.atan2(-axis.x,axis.y)
      this.arrow.scale.setScalar(1+.15*Math.sin(t*6))
      this.line.scale.y=axis.length()
      this.line.position.lerpVectors(start,end,.5)
      this.line.quaternion.setFromUnitVectors(new V(0,1,0),axis.normalize())
    }
    this.drop.visible=live&&rain
    if(this.drop.visible){
      this.drop.position.copy(at(d.point,.103))
      this.drop.scale.set(1,1+Math.min(.34,Math.abs(g.velocity.y)*.16),1)
      this.drop.rotation.z=-.21*g.velocity.x+.09*Math.cos(t*5)
    }
    for(const [i,thorn] of this.thorns.entries()){
      thorn.visible=!!d.thorns[i]&&live
      if(thorn.visible){thorn.position.copy(at(d.thorns[i],.043));thorn.rotation.z=t*1.22}
    }
    if(moth.visible){
      const aim=g.kind==='flight'?d.moth:rain?{x:0,y:.19+.26*progress}:{x:.25*Math.cos(t*.93),y:.49}
      const end=at(aim,.165)
      if(finale)end.lerp(new V(-1.03,-.75,-21.13),arrive**2)
      if(finale){
        end.x+=2.56*Math.sin(pi*2*arrive)*arrive
        end.y+=2.34*Math.sin(pi*arrive)*arrive
      }
      moth.position.copy(end)
      moth.position.y+=.027*Math.cos(t*5.14)*motion
      moth.scale.setScalar((rain?progress:1)*(song?.64:.84))
      moth.rotation.set(-.08+arrive,.35*Math.cos(2*t)+pi*arrive,clamp(-d.speed.x*.48,-.59,.59)+.096*Math.sin(t*3))
      move(t,g.hold*.91,reduce)
    }
    this.fire.intensity=.43+.14*Math.sin(3*t)
    this.fire.color.set(rain?ice:iceStage?0xffaf60:lilac)
    this.fire.position.copy(this.drop.visible?this.drop.position:moth.visible?moth.position:at(flowers[d.goal],.23))
    this.fire.position.z+=.25
    const matrix=new T.Matrix4()
    if(!this.cloud.userData.ready){
      const palette=[ice,lilac,0xffdb77].map(c=>new T.Color(c))
      for(let j=0;j<280;j++)this.cloud.setColorAt(j,palette[j%3])
      this.cloud.userData.ready=true
    }
    this.cloud.count=finale&&!reduce?280:reduce?30:129
    for(let i=0;i<this.cloud.count;i++){
      const base=this.beds[i%3].head.position
      const u=(.618034*i+t*(.12+.057*Math.sin(i))*motion)%1
      const a=i*2.4+t*.37+u*2.6
      const r=.19+u*.49
      const size=(.003+.005*Math.sin(i)**2)*Math.sin(u*pi)
      const x=base.x+r*Math.sin(a),y=base.y+.91*u-.23,z=base.z-.38+Math.cos(a)*.46
      const k=finale?clamp((g.since-i%13*.12)*.224):0
      matrix.makeScale(size,size*(1+3*k),size)
      matrix.setPosition(x+Math.sin(3*a)*k*4,y+k*(1.3+2*Math.sin(a)),-16*k*k+z)
      this.cloud.setMatrixAt(i,matrix)
    }
    this.cloud.instanceMatrix.needsUpdate=true

  }
}
