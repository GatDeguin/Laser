import * as T from 'three'
import {group,box,ring,bronze,gold,cyan,black,glow,mesh,weld,lit,patina} from './models.ts'
import {clamp} from './game.ts'
import type {Valley} from './valley.ts'

// Near field snow and ice. Speed derives from the same travel value as the rails.
export function flurries(valley:Valley){
  const pos:number[]=[],tail:number[]=[]
  let seed=911
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<1850;i++){
    const x=32*rand()-16,y=rand()*17,z=rand()*53
    pos.push(x,y,z,x,y,z)
    tail.push(0,1)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('tail',new T.Float32BufferAttribute(tail,1))
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:valley.uniforms,
    vertexShader:`
      uniform float time,travel;
      attribute float tail;
      varying float brightness;
      void main(){
        float f=fract(position.z*37.);
        vec3 p=position;
        p.y=mod(p.y-time*(2.6+2.*f)-tail*.083,17.)-6.;
        p.x+=sin(1.4*time+position.y)+p.y*.33;
        p.z=mod(p.z+travel+tail*(.14+.51*f),53.)-54.;
        brightness=(.32+.62*f)*(.24+.76*tail)*smoothstep(1.6,3.,-p.z)*(1.-smoothstep(18.,46.,-p.z));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float brightness;void main(){gl_FragColor=vec4(.68,.86,1.,brightness);}`
  })
  const field=new T.LineSegments(geom,m)
  field.frustumCulled=false
  valley.root.add(field)
  return field
}

const parchment=lit(0xffd5a3,.24,.48)
parchment.map=patina;parchment.bumpMap=patina;parchment.bumpScale=.0018
function fold(t:number){const x=clamp(t);return x*x*(3-2*x)}
export function letter(parent:T.Group){
  const root=group(parent),page=group(root),flap=group(root,0,.182,.044)
  box(page,bronze,.736,.389,.066,0,0,0,.016)
  box(page,parchment,.708,.366,.037,0,0,.029,.007)
  for(const s of [-1,1]){
    box(page,gold,.639,.008,.01,0,s*.147,.053)
    box(page,gold,.01,.294,.009,s*.324,0,.053)
    const corner=box(page,bronze,.38,.013,.008,s*.172,-.087,.057)
    corner.rotation.z=-s*.45
  }
  const tri=new T.BufferGeometry().setFromPoints([new T.Vector3(-.355,0,.023),new T.Vector3(0,-.209,.023),new T.Vector3(.355,0,.023)])
  tri.setAttribute('uv',new T.Float32BufferAttribute([0,1,.5,0,1,1],2))
  tri.computeVertexNormals()
  const cover=parchment.clone();cover.side=T.DoubleSide
  mesh(flap,tri,cover)
  for(const side of [-1,1]){
    const strip=box(flap,gold,.412,.012,.017,side*.177,-.103,.028)
    strip.rotation.z=side*.53
  }
  ring(flap,bronze,.067,.014,-.187,false,8).position.z=.044
  ring(flap,cyan,.049,.004,-.187,false,8).position.z=.06
  const stamp=mesh(flap,new T.CylinderGeometry(.052,.053,.028,8),black,0,-.187,.045)
  stamp.rotation.x=Math.PI/2
  for(const side of [-1,1])box(flap,cyan,.012,.055,.009,side*.012,-.189,.064).rotation.z=-side*.51
  weld(page);weld(flap)
  const halo=glow(root,0x59efff,1.05,0,0,.133,0)
  return (x:number,reduce:boolean)=>{
    root.visible=x>=0&&x<2.86
    if(!root.visible)return
    const move=fold(x/.83),away=fold((x-1.68)/1.18)
    root.position.set(0,.089-.049*Math.cos(x*3)-away*.81,-.23-(1-move)*5.2)
    root.rotation.set(-.19*move-away*.57,reduce?0:.19*Math.cos(2*x),.045)
    root.scale.setScalar(1.36*(1-away))
    flap.rotation.x=-2.74*fold((x-.76)/.76)
    halo.material.opacity=reduce?0:Math.pow(Math.sin(Math.PI*fold((x-.79)/1.34)),2)
  }
}
