import * as T from 'three'
import {box,group,mesh,neon,gold,bronze,ring,weld} from './models.ts'

// The cut faces are closed, so the two rigid bodies retain their own
// interiors when they tumble onto the table.
export function prism(parent:T.Group){
  const core=neon(0x68faff),edge=neon(0xffdb73)
  const faces=new T.MeshPhysicalMaterial({color:0x159fb3,metalness:.49,roughness:.16,clearcoat:.91,
    clearcoatRoughness:.11,flatShading:true,emissive:0x076975,emissiveIntensity:.53})
  const halves=[-1,1].map(sign=>{
    const half=group(parent)
    const p:number[]=[]
    const point=(j:number,r:number,y:number)=>{
      const a=j*Math.PI/3+y*.096
      p.push(r*Math.cos(a),y*sign,r*Math.sin(a))
    }
    for(let i=0;i<6;i++){
      const layers=[[.65,0],[.61,.38],[.41,.76],[.008,1.26]]
      for(let j=0;j<3;j++){
        const [r,y]=layers[j],[s,z]=layers[j+1]
        point(i,r,y);point(i,s,z);point(i+1,s,z)
        point(i+1,s,z);point(i+1,r,y);point(i,r,y)
      }
      point(i,.65,0);point(i+1,.65,0);point(0,0,0)
      const rib=group(half)
      rib.rotation.y=-i*Math.PI/3
      box(rib,core,.025,.53,.024,.623,.28*sign,0).rotation.z=.11*sign
      box(rib,gold,.034,.22,.041,.529,.53*sign,0).rotation.z=.49*sign
      const pin=mesh(rib,new T.OctahedronGeometry(.087),edge,.599,.39*sign,0)
      pin.scale.set(.63,1.43,.63)
    }
    if(sign<0)for(let j=0;j<p.length;j+=9)for(let n=0;n<3;n++){
      const a=p[j+n];p[j+n]=p[j+n+3];p[j+n+3]=a
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()
    g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2))
    mesh(half,g,faces)
    ring(half,bronze,.674,.056,.072*sign,true,6)
    ring(half,core,.669,.022,.009*sign,true,6)
    const cut=mesh(half,new T.CircleGeometry(.58,6),core,0,-.007*sign)
    cut.rotation.x=sign*Math.PI/2
    weld(half)
    return half
  })
  return {halves,faces,core}
}
