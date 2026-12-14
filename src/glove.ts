import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Pattern dimensions in millimetres of scene space, before the POV scale.
// One common pattern, independent skeletons. +Y runs from wrist to fingertip.
const roots=[[-52,-54,-13],[-63,47,-3],[-20,57,1],[22,52,0],[60,37,-6]]
const bones=[[53,47,44],[71,46,40],[76,51,43],[71,46,40],[56,36,34]]
const radii=[27,21.5,22,20.5,18]
const V=T.Vector3
const umber=0x533930,ink=0x211f25,hide=0x4c413b,graphite=0x434248,brass=0xfbbc74,copper=0xbd6838
type Section=[y:number,x:number,z:number,width:number,depth:number,flatten?:number]
type Weight=(y:number,x:number,z:number)=>[number,number,number]

// Continuous rings for the leather, with rounded edges and a longitudinal UV seam.
function loft(rows:Section[],n=16){
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
  for(const [j,[y,x,z,w,d,shape=1]] of rows.entries()){
    const soften=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),shape)
    for(let i=0;i<=n;i++){
      const angle=Math.PI*2*(i/n-.25)
      xyz.push(x+w*soften(Math.cos(angle)),y,z+d*soften(Math.sin(angle)))
      uv.push(i/n,(y-rows[0][0])/130)
      const k=j*(n+1)+i
      if(j&&i<n)indices.push(k-n-1,k,k+1,k-n-1,k+1,k-n)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const normals=g.attributes.normal
  for(let i=0;i<rows.length;i++){
    const k=i*(n+1)
    const a=new V().fromBufferAttribute(normals,k).add(new V().fromBufferAttribute(normals,k+n)).normalize()
    normals.setXYZ(k,a.x,a.y,a.z);normals.setXYZ(k+n,a.x,a.y,a.z)
  }
  return g
}

function pattern(){
  const batches:T.BufferGeometry[][]=[[],[],[]]
  function part(src:T.BufferGeometry,mat:number,color:number,skin:number|Weight){
    const g=src.index?src.toNonIndexed():src,v=g.attributes.position
    const col=new T.Color(color)
    const tags:number[]=[],weights:number[]=[],colors:number[]=[]
    for(let k=0;k<v.count;k++){
      const [id,parent,weight]=typeof skin==='number'?[skin,0,1]:skin(v.getY(k),v.getX(k),v.getZ(k))
      tags.push(id,parent,0,0);weights.push(weight,1-weight,0,0)
      colors.push(col.r,col.g,col.b)
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(tags,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    batches[mat].push(g)
  }
  function plate(id:number,m:number,c:number,x:number,y:number,z:number,w:number,h:number,d:number,r=0,angle=0,pitch=0){
    const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
    part(g.rotateX(pitch).rotateZ(angle).translate(x,y,z),m,c,id)
  }
  function pad(id:number,c:number,x:number,y:number,z:number,w:number,h:number,d:number,a=0){
    part(new T.SphereGeometry(1,14,10).scale(w,h,d).rotateZ(a).translate(x,y,z),0,c,id)
  }
  function piping(points:number[][],color:number,r:number,id=0){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
    part(new T.TubeGeometry(path,points.length*3,r,6,false),0,color,id)
  }
  part(loft([
    [-115,0,1,1,1],[-111,0,1,54,35],[-98,-2,0,64,41,.82],[-80,-3,-1,69,43,.77],
    [-62,-5,-1,77,43,.77],[-37,-6,0,84,42,.75],[-8,-3,1,86,40,.7],
    [16,-2,1,85,37,.69],[35,-3,0,82,33,.7],[45,-9,-1,74,30,.7],
    [53,-15,-1,60,25,.73],[58,-19,0,40,16],[60,-19,0,1,1]
  ],28),0,hide,0)
  // Thenar and hypothenar pads, thumb saddle and a flexible web to the index.
  pad(0,umber,48,-23,-28,30,56,21,-.18)
  pad(0,umber,-34,-45,-31,42,54,25,.49)
  pad(0,ink,-4,14,-32,68,17,10,-.065)
  for(let j=0;j<4;j++)plate(0,0,graphite,-3,4+6*j,-41,95,2,3,0,-.065)
  part(loft([[-75,-46,-8,16,13],[-55,-52,-15,33,28],[-29,-55,-16,30,25],
    [-8,-57,-10,26,25],[14,-57,-7,18,17],[29,-54,-5,3,3]]),0,umber,
    (y,x)=>[1,0,T.MathUtils.clamp((-x-37)/53,0,.76)*T.MathUtils.clamp((28-y)/45,0,1)])
  // Inset dorsal shield, stitched leather side panels, brass rail and enamel badge.
  plate(0,0,ink,-1,-13,34,142,91,22,10,-.044)
  plate(0,1,graphite,-1,-14,44,130,76,10,5,-.044)
  for(const s of [-1,1]){
    piping([[s*52,-88,31],[s*67,-55,32],[s*76,-17,30],[s*73,26,25]],0x976442,2.5)
    for(let j=0;j<12;j++)plate(0,0,0xe3b17c,s*(66-6*Math.abs(j-6)/6),-66+7*j,37,2,4.5,3)
    plate(0,1,copper,s*42,-39-s*2,54,39,5,5,1,-.045)
    plate(0,2,0xffc974,s*41,-39-s*2,57,25,1.8,2,0,-.045)
  }
  for(const [size,z,mat,color] of [[27,53,1,brass],[21,56,0,ink],[11,58,2,0x70fff4]]){
    plate(0,mat,color,0,-38,z,size,size,4,1,.74)
  }
  for(let i=0;i<5;i++){
    const [x,y,z]=roots[i],lengths=bones[i],r=radii[i],id=1+3*i
    const [a,b,c]=lengths,end=a+b+c
    const rows:Section[]=[]
    const section=(dy:number,k:number,offset=0)=>rows.push([y+dy,x,z+offset,k*r,k*r*.94,.91])
    section(-r*.95,.15);section(-r*.71,.76);section(0,1.04)
    let dy=0
    for(let j=0;j<3;j++){
      const len=lengths[j],k=1-.072*j,at=y+dy+len*.51
      section(dy+len*.19,k*.99)
      section(dy+len*.5,k*.94,-1.1)
      if(j<2){
        section(dy+len-10,k*.91)
        section(dy+len-5,k*.97)
        section(dy+len-2,k*.93)
        section(dy+len,k)
      }else{
        section(dy+len*.72,k*.88,-1)
        section(dy+len*.9,k*.56,-2)
        section(end,k*.05,-3)
      }
      const radius=k*r
      // Rigid shell follows one bone, bellows interpolate on both sides.
      plate(id+j,0,ink,x,at-1,z+radius*.79,1.45*radius,len*.64,9,4)
      plate(id+j,1,j===0?0xa69a88:graphite,x,at,z+radius*.92,1.27*radius,len*.53,7,3)
      plate(id+j,1,j===2?brass:copper,x,at+len*.125,z+radius*1.085,1.14*radius,3.5,2.6,1)
      if(j===2)plate(id+j,2,i<=1?0x75fff3:0xffb061,x,at-3,z+radius*1.13,9,2.4,1.8)
      pad(id+j,ink,x,at,z-radius*.76,radius*.74,len*.35,radius*.32)
      for(let n=-1;n<=1;n++)plate(id+j,0,hide,x,at+n*5,z-radius*1.055,radius*1.08,2,2)
      if(j<2){
        const seam=dy+len
        for(let n=-1;n<=1;n++){
          const rib=new T.TorusGeometry(radius*.938,1.35,5,16).rotateX(Math.PI/2).scale(1,1,.955)
          part(rib.translate(x,y+seam+n*4,z),0,ink,yy=>[id+j+1,id+j,.5+(yy-y-seam)/24])
        }
      }
      dy+=len
    }
    part(loft(rows),0,i===0?umber:hide,yy=>{
      const d=yy-y
      const joint=d<a/2?0:d<a+b/2?1:2
      const t=joint===0?0:joint===1?a:a+b
      const k=T.MathUtils.smoothstep(d-t,-r*.67,r*.67)
      return [id+joint,joint?id+joint-1:0,k]
    })
    if(i){
      const X=x*.92,Y=y-28,Z=44-Math.abs(x)*.084
      plate(0,0,ink,X,Y,Z,36,50,20,8,-x*.0014,-.19)
      plate(0,1,copper,X,Y,Z+6,32,45,18,7,-x*.0014,-.19)
      plate(0,1,brass,X,Y+4,Z+13,27,24,6,3,-x*.0014,-.19)
      plate(0,1,graphite,X,Y+4,Z+16,19,17,4,2,-x*.0014,-.19)
      for(const sign of [-1,1])plate(0,1,brass,X+sign*8,Y-12,Z+17,4,4,4,1)
    }
  }
  const merged=mergeGeometries(batches.map(b=>mergeGeometries(b)!),true)!
  return merged.scale(.001,.001,.001)
}
let geometry:T.BufferGeometry|undefined
export function glove(root:T.Group,materials:T.Material[]){
  geometry??=pattern()
  const hand=new T.SkinnedMesh(geometry,materials)
  hand.name='Orun · Guante'
  const palm=new T.Bone()
  hand.add(palm)
  const fingers=roots.map(([x,y,z],i)=>{
    const chain:T.Bone[]=[]
    for(let j=0;j<3;j++){
      const segment=new T.Bone()
      segment.name=['Pulgar','Índice','Medio','Anular','Meñique'][i]+'.'+j
      if(!j)segment.position.set(.001*x,.001*y,.001*z)
      else segment.position.y=bones[i][j-1]*.001
      ;(chain[j-1]??palm).add(segment)
      chain.push(segment)
    }
    return chain
  })
  hand.bind(new T.Skeleton([palm,...fingers.flat()]))
  hand.frustumCulled=false
  root.add(hand)
  return fingers
}

// Contact position in glove space, measured at the distal pad.
export function padCenter(chain:T.Bone[],i:number){
  const p=new V(0,(bones[i][2]-9)*.001,-.007)
  for(let j=2;j>=0;j--)p.applyQuaternion(chain[j].quaternion).add(chain[j].position)
  return p
}

// Retarget the measured angles to a glove with fixed phalanx lengths. Blend
// only the contact fingers for a pinch. The remaining digits still track.
export function articulate(fingers:T.Bone[][],h:import('./game.ts').Hand,hold:number,radius:number,breath=0){
  const p=h.pose
  const mix=T.MathUtils.lerp
  const small=T.MathUtils.clamp((.109-radius)/.07,0,1)
  const pinch=p?T.MathUtils.smoothstep(p.pinch,.32,.87)*(1-T.MathUtils.smoothstep(p.fold,.44,.76)):0
  for(let i=0;i<5;i++){
    const curl=h.curl[i]
    const t=i<2?pinch:0
    const flex=i===0?[.32+.64*curl,.15+.43*curl,.09+.44*curl]:[.07+curl*1.04,.09+curl*1.41,.03+curl*.92]
    const relaxed=i===0?.94-1.06*curl:(2.38-i)*.128*(1-curl)
    const spread=mix(mix(p?.fan[i]??relaxed,i===0?.25:.01,t),i===0?.16+.25*small:.013*(2.5-i),hold)
    const twist=i?0:mix(mix(-.38-1.03*(p?.opposition??curl),-.64,t),-1.27,hold)
    const contact=i===0?[.51,.19,.13]:[.47,1.25,1.02]
    const wrap=i===0?[1.54-.34*small,.27+.44*small,.22+.25*small]:[.46+.45*small+.016*i,.55+.26*small,.39+.17*small]
    for(let j=0;j<3;j++){
      const raw=p?.flex[3*i+j]??(flex[j]+breath)
      // Damp spurious tip curl on fully extended fingers when the camera
      // sees a nail almost edge-on and underestimates its depth.
      const hinge=p&&i&&j===2?mix(raw*.56,raw,T.MathUtils.smoothstep(p.flex[3*i+1],.12,.68)):raw
      const straight=p&&i?1-.32*(1-T.MathUtils.smoothstep(curl,.12,.41)):1
      const pitch=mix(mix(hinge*straight,contact[j],t),wrap[j],hold)
      fingers[i][j].rotation.set(-pitch,j?0:twist,j?0:spread,'ZXY')
    }
  }
  return pinch
}
