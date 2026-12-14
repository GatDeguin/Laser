import * as T from 'three'
import {V,glow,mesh,soft} from './models.ts'
import {clamp,mix,type Game} from './game.ts'

// Coordinates local to the viaduct. The whole station moves on the terrace
// transition, including the field. The player's gloves remain in room space.
function canopy(parent:T.Group){
  const field=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{event:{value:new T.Vector4()},power:{value:0},clock:{value:0}},
    vertexShader:`
      varying vec3 local;
      varying float fresnel;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        fresnel=pow(1.-clamp(dot(normalize(-eye.xyz),normalize(normalMatrix*normal)),0.,1.),2.);
        local=position;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform vec4 event;
      uniform float clock,power;
      varying vec3 local;
      varying float fresnel;
      void main(){
        vec2 uv=vec2(3.52*local.x,1.6*local.y);
        vec2 period=vec2(1.732,1.);
        vec2 cell=uv*4.;
        vec2 a=mod(cell,period)-.5*period;
        vec2 b=mod(cell+.5*period,period)-.5*period;
        vec2 tile=abs(dot(a,a)<dot(b,b)?a:b);
        float edge=max(tile.y,dot(tile,vec2(.866,.5)));
        float line=smoothstep(.46-fwidth(edge)*.38,.50,edge);
        float radius=distance(uv,vec2(event.y,1.6*sqrt(max(.0,1.-event.y*event.y/12.39))));
        float wave=exp(-13.*abs(radius-event.x*4.4))*event.z;
        float scar=exp(-1.65*radius)*event.z;
        float base=.045+.27*line*(.7+.15*cos(uv.x*1.8+clock))+.53*fresnel;
        vec3 c=mix(vec3(.08,.81,1.),vec3(1.,.2,.02),event.w);
        c*=power*(base+line*scar+.8*wave);
        gl_FragColor=vec4(c+vec3(.77,.88,.89)*wave*.67,1.);
      }`
  })
  const shell=mesh(parent,new T.SphereGeometry(1,56,20,0,Math.PI*2,0,Math.PI*.5),field,0,.33,-23.6)
  shell.scale.set(3.52,1.6,1.11)
  return {shell,uniforms:field.uniforms}
}

export class RailLink{
  contact=new V()
  transfer={value:new V(5,0,0)}
  private from=new V()
  private to=new V()
  private run=-1
  private count=0
  private health=0
  private bad=false
  private field
  private halo
  private trail
  private coords=new T.BufferAttribute(new Float32Array(3*98),3).setUsage(T.DynamicDrawUsage)
  constructor(private parent:T.Group){
    this.field=canopy(parent)
    this.halo=glow(parent,0x6ffffd,2.15,0,.928,-23.06,0)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',this.coords)
    const dust=new T.PointsMaterial({map:soft,size:.221,color:0x7affef,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    this.trail=new T.Points(geo,dust)
    this.trail.frustumCulled=false
    parent.add(this.trail)
    this.field.shell.visible=this.halo.visible=this.trail.visible=false
  }
  update(g:Game|undefined,dt:number,t:number,reduce:boolean,rail:number){
    const pulse=this.transfer.value
    const {shell,uniforms}=this.field
    const applies=g&&g.level>=0&&!g.guard&&!g.aboard&&!g.landing&&g.kind!=='choice'
    shell.visible=this.halo.visible=this.trail.visible=false
    if(!applies){
      pulse.set(5,0,0);this.run=-1;return
    }
    const cover=g.kind==='shelter'
    if(this.run!==g.run){
      this.run=g.run;this.count=g.progress;this.health=g.health
      this.bad=false
      pulse.set(5,0,0)
    }
    if(this.count!==g.progress||cover&&g.health!==this.health){
      this.bad=g.health<this.health
      this.health=g.health
      this.count=g.progress
      const offset=cover?clamp(this.contact.x*2.8,-2.55,2.55):1.86*(1-(g.progress-1)%3)
      pulse.set(0,offset,this.bad?0:g.state==='won'?1.55:1)
      this.from.copy(this.contact).sub(this.parent.position)
      this.to.set(rail+offset,cover?1.93-.066*offset*offset:.966,cover?-22.91:-23.065)
    }
    pulse.x=Math.min(5,pulse.x+dt)
    const speed=reduce?.45:1
    if(cover){
      shell.visible=true
      shell.position.x=rail
      const delta=Math.max(0,this.bad||reduce?pulse.x:pulse.x-.364)
      uniforms.event.value.set(delta,pulse.y,speed*clamp(1-delta*.98),this.bad?clamp(1-delta):0)
      uniforms.power.value=(.54+.46*g.health/(g.assisted?5:3))*(g.state==='lost'?clamp(1-g.since*2):1)
      uniforms.clock.value=reduce?0:t*2.36
    }
    if(pulse.x>1.67||this.bad)return
    const response=clamp((pulse.x-.31)*6.9)*clamp(1.52-pulse.x)
    this.halo.visible=response>0
    this.halo.position.x=rail+pulse.y
    this.halo.material.opacity=.98*response*speed*pulse.z
    if(reduce||pulse.x>.84)return
    this.trail.visible=true
    this.trail.material.color.setHex(g.level<4?0xffca63:0x75ffef)
    this.trail.material.opacity=.77*clamp((.83-pulse.x)*4)
    // Perspective-aware arc. A small delay between motes draws a brief
    // curved path, clear of the centre of the next gesture.
    for(let i=0;i<this.coords.count;i++){
      const f=i/this.coords.count
      const u=clamp((pulse.x-.325*f)/.481)
      const v=u*u*(2-u)
      const arc=4*v*(1-v),r=arc*(.017+.263*f)
      this.coords.setXYZ(i,
        mix(this.from.x,this.to.x,v)+Math.sin(i*8.178+t*9)*r+arc*this.from.x*.91,
        mix(this.from.y,this.to.y,v)+arc*(g.exterior?1.18:1.86)+Math.cos(i*7.1+t*11)*r,
        u<=0||u>=1?10:mix(this.from.z,this.to.z,v))
    }
    this.coords.needsUpdate=true
  }
}
