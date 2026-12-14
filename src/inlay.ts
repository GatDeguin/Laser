import * as T from 'three'
import {soft,patina,dark,V} from './models.ts'
import {clamp,type Hand} from './game.ts'

// The engraving and highlight anisotropy share the same polar coordinates.
// Use derivatives to keep the thin brass cuts stable at oblique TV angles.
export function inlay(){
  const surface=dark.clone()
  surface.map=patina.clone()
  surface.map.repeat.set(1.76,1.76)
  surface.color.set(0x81776d)
  surface.bumpScale=.0047
  surface.bumpMap=surface.roughnessMap=surface.map
  surface.roughness=.76
  const phase={value:new T.Vector4(0,0,0,0)}
  const touch={value:[new V(30,30,0),new V(30,30,0)]}
  surface.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{phase,touch})
    shader.vertexShader='varying vec2 dial;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n dial=position.xz;')
    shader.fragmentShader=`
      varying vec2 dial;
      uniform vec4 phase;
      uniform vec3 touch[2];
      float lineCut(float a,float width,float aa){
        return 1.-smoothstep(width-aa,width+aa,abs(a));
      }
    `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float r=length(dial);
      float aa=clamp(fwidth(r)*.68,.0011,.023);
      float theta=atan(dial.x,dial.y);
      float tooth=abs(fract(theta*3.81972+.5)-.5);
      float wear=.62+.38*smoothstep(.0,.27,diffuseColor.r);
      float band=lineCut(r-1.035,.204,aa)+lineCut(r-1.655,.147,aa);
      float enamel=lineCut(r-.672,.054,aa)+lineCut(r-1.29,.035,aa);
      float radial=sin(1287.*r+21.*diffuseColor.r)*.038+sin(283.*r+5.*theta)*.042;
      float knurl=.89+.11*sin(theta*168.);
      float brass=lineCut(r-.82,.011,aa)+lineCut(r-1.228,.012,aa)+lineCut(r-1.517,.016,aa)+lineCut(r-1.81,.012,aa);
      float diamond=abs((r-1.035)*6.)+tooth*3.2;
      float mark=lineCut(diamond-.885,.036,aa*6.)+lineCut(diamond-.599,.025,aa*5.);
      float routes=lineCut(r-1.651-.047*sin(theta*24.),.008,aa)+lineCut(r-1.651+.047*sin(theta*24.),.008,aa);
      brass=clamp(brass+mark+routes,0.,1.)*wear;
      diffuseColor.rgb*=1.+radial;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.32,.69,.73),band*.72);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.105,.117)*knurl,enamel*wear);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.334,.083)*knurl,brass);
      float dotMark=1.-smoothstep(.117,.245,diamond);
      float energy=phase.y*exp(-10.*abs(r-1.94*(1.-phase.y)));
      float shimmer=.5+.5*cos(2.*theta-phase.x);
      float finger=0.;
      for(int j=0;j<2;j++){
        vec2 drift=dial-touch[j].xy;
        float dist=length(drift);
        finger+=touch[j].z*exp(-dist*4.)*(.77+.23*cos(dist*35.-phase.x*3.3));
      }
      vec3 current=mix(vec3(.038,.89,.89),vec3(1.,.34,.045),phase.z);
      totalEmissiveRadiance+=current*((.17+shimmer*.31+phase.w*.34)*dotMark+(energy+finger)*(.087+brass+enamel*.78));
      totalEmissiveRadiance+=vec3(.84,.44,.12)*.084*brass;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+.075*band-.119*brass-.13*enamel+radial,.185,.77);
    `)
  }
  return {surface,phase,touch}
}

// Hand wakes in the dust. All particles share one draw call. Acceleration
// comes from the actual motion of the tracked gloves in world space.
export class Motes{
  root:T.Points
  private geo=new T.BufferGeometry()
  private xyz=new Float32Array(3*980)
  private rgb=new Float32Array(this.xyz.length)
  private velocity=new Float32Array(this.xyz.length)
  private previous=[new V(),new V()]
  private force=[new V(),new V()]
  constructor(scene:T.Scene){
    for(let j=0;j<this.xyz.length;j+=3){
      this.xyz[j]=(Math.random()-.5)*8.7
      this.xyz[j+1]=Math.random()*4.13-1.35
      this.xyz[j+2]=.9-Math.random()*5.65
    }
    this.geo.setAttribute('position',new T.BufferAttribute(this.xyz,3).setUsage(T.DynamicDrawUsage))
    this.geo.setAttribute('color',new T.BufferAttribute(this.rgb,3).setUsage(T.DynamicDrawUsage))
    this.root=new T.Points(this.geo,new T.PointsMaterial({size:.031,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,transparent:true,map:soft}))
    this.root.frustumCulled=false
    scene.add(this.root)
  }
  step(t:number,dt:number,heads:T.Vector3[],hands:Hand[],night:number,reduced:boolean,table:ReturnType<typeof inlay>,react:number,danger:boolean,progress:number){
    const time=reduced?0:t
    const data=this.xyz,colors=this.rgb,vel=this.velocity
    const friction=Math.exp(-dt*2.83)
    table.phase.value.set(time,reduced?0:react,Number(danger),progress)
    for(let j=0;j<2;j++){
      const hand=hands[j],pos=heads[j]
      const to=table.touch.value[j]
      to.set(pos.x,pos.z+.58,hand.active?hand.grip?1.4:.61:0)
      const diff=this.force[j].copy(pos).sub(this.previous[j])
      if(!hand.active||diff.lengthSq()>.28||dt<=0)diff.setScalar(0)
      else diff.multiplyScalar(1/dt).clampLength(0,6)
      this.previous[j].copy(pos)
    }
    const speed=reduced?0:dt
    for(let i=0;i<data.length;i+=3){
      let x=data[i],y=data[i+1],z=data[i+2]
      let heat=0
      for(let j=0;j<2;j++){
        if(!hands[j].active)continue
        const dx=x-heads[j].x,dy=y-heads[j].y,dz=z-heads[j].z
        const d=dx*dx+dy*dy+dz*dz
        if(d>.57)continue
        const w=clamp(1-d/.57)**2,drag=w*speed*5
        const e=this.force[j],pull=hands[j].grip?-2.87:.85
        heat+=w*(.54+e.length()*.22)
        vel[i]+=drag*(e.x+dx*pull-dy*2)
        vel[i+1]+=drag*(e.y+dy*pull+dx*2)
        vel[i+2]+=drag*(e.z+dz*pull)
      }
      x+=speed*(vel[i]*=friction)+.053*speed*Math.cos(time*.74+z)
      y+=speed*(vel[i+1]*=friction)+.073*speed*(.95+.53*Math.sin(i+time*.93))
      z+=speed*(vel[i+2]*=friction)+.027*speed*Math.sin(time*.56+x)
      data[i]=x>4.35?-4.34:x< -4.35?4.34:x
      data[i+1]=y>2.78?-1.35:y< -1.35?2.77:y
      data[i+2]=z>1.16?-4.74:z< -4.75?1.15:z
      const ray=clamp(1-Math.abs(x-.171*z+.47)*.65)
      const f=(.12+ray*.41+heat*.09)*(.72+.28*Math.sin(i*.71+time*2.89))
      colors[i]=f*(1-.57*night)+heat*.041
      colors[i+1]=f*(.71+.09*night)+heat*.74
      colors[i+2]=f*(.28+.77*night)+heat*.91
    }
    this.geo.attributes.position.needsUpdate=this.geo.attributes.color.needsUpdate=true
  }
}
