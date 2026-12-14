import * as T from 'three'
import {group,ring,mesh,glow,neon} from './models.ts'
import {clamp,speakers,type Game} from './game.ts'

// Convert the baked ensemble into two small neck-relative animated radio portraits.
// The original per-part joint and material information stays attached to each vertex.
function portrait(scene:T.Object3D,id:number,neck:number[],yaw:number){
  const pos:number[]=[],norm:number[]=[],data:number[]=[],indices:number[]=[]
  const pivot=new T.Vector3(neck[0],neck[2],-neck[1])
  const up=new T.Vector3(0,1,0),v=new T.Vector3()
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const geo=o.geometry,cast=geo.getAttribute('_cast')
    if(!cast)return
    const m=o.material as T.MeshStandardMaterial
    const brightness=m.emissive.getHex()?2:.15+Math.min(1,Math.sqrt(m.color.r+m.color.g+m.color.b))
    const map=new Map<number,number>()
    for(let j=0;j<(geo.index?.count??cast.count);j+=3){
      const first=geo.index?.getX(j)??j
      if(cast.getX(first)!==id)continue
      for(let k=0;k<3;k++){
        const i=geo.index?.getX(j+k)??j+k
        if(!map.has(i)){
          map.set(i,pos.length/3)
          v.fromBufferAttribute(geo.attributes.position,i).sub(pivot).applyAxisAngle(up,yaw)
          pos.push(v.x,v.y,v.z)
          v.fromBufferAttribute(geo.attributes.normal,i).applyAxisAngle(up,yaw)
          norm.push(v.x,v.y,v.z)
          data.push(cast.getY(i),brightness,geo.attributes.color?.getX(i)??1)
        }
        indices.push(map.get(i)!)
      }
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  g.setAttribute('joint',new T.Float32BufferAttribute(data,3))
  g.setIndex(indices)
  return g
}

export function radio(parent:T.Scene,source:T.Object3D,cast:Record<string,{neck:number[]}>){
  const base=group(parent,0,.036,-.77)
  const speech={value:0},signal={value:0},time={value:0},motion={value:1}
  const tones=[0x53edff,0xffb557,0x6effb9]
  const ink=neon(tones[0])
  const arc=group(base,0,-.55)
  ring(arc,ink,.42,.004,0,true)
  ring(arc,ink,.399,.007,-.025,true)
  const lamp=glow(arc,tones[0],1.5,0,0,0,.77)
  const actors=[6,11,1].map((id,i)=>{
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:{speech,signal,time,motion,tint:{value:new T.Color(tones[i]).convertLinearToSRGB()}},
      vertexShader:`
        attribute vec3 joint;
        varying vec3 detail,viewN;
        varying float height;
        uniform float time,motion,speech;
        mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
        void main(){
          vec3 p=position,n=normal;float t=time;
          if(joint.x==2.||joint.x==5.){
            mat2 nod=spin(motion*(.07*sin(4.4*t)+.12*speech));
            mat2 turn=spin(motion*(.14*cos(2.6*t)+.063*sin(3.7*t)));
            p.yz=nod*p.yz;p.xz=turn*p.xz;
            n.yz=nod*n.yz;n.xz=turn*n.xz;
          }
          p.y+=motion*.006*sin(3.12*t);
          detail=joint;viewN=normalMatrix*n;height=p.y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec3 detail,viewN;
        varying float height;
        uniform float time,signal,speech;
        uniform vec3 tint;
        void main(){
          float top=signal*.846-.326;
          float fade=smoothstep(-.32,-.18,height);
          float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          if(height>top||fade<grain)discard;
          vec3 n=normalize(viewN);
          float rim=pow(1.-abs(n.z),2.2);
          float diffuse=max(0.,dot(n,normalize(vec3(-.52,.67,.62))));
          float band=.82+.18*sin(2.19*gl_FragCoord.y-time*4.);
          float scan=exp(-abs(fract(time*.34)-(height+.3)*1.15)*46.);
          float lit=detail.y*(.23+diffuse*.64)*(.46+.54*detail.z);
          if(detail.x>4.5)lit=detail.y*.82*smoothstep(0.,.047,abs(fract(time*.32)-.57));
          vec3 c=tint*(.081+lit*band+(.6+.35*speech)*rim+scan*.21+exp((height-top)*115.));
          gl_FragColor=vec4(c+vec3(.03,.033,.069)+.45*max(lit-1.,0.),1.);
        }`
    })
    const model=mesh(base,portrait(source,id,cast[id].neck,[-1.24,1.2,1.18][i]),mat)
    model.scale.setScalar([1.64,1.77,1.53][i])
    return model
  })
  return (g:Game|undefined,reduce:boolean)=>{
    const name=g?.speaker
    base.visible=!g?.landing&&!g?.archive&&g?.state==='intro'&&name!=='Nim'
    if(!base.visible||!g)return
    const i=name==='Sae'?2:Number(name==='Ona')
    time.value=g.since
    speech.value=g.articulation
    motion.value=reduce?.15:1
    signal.value=reduce?1:clamp(Math.min(time.value/.57,(g.readingTime-time.value)/.32))
    actors.forEach((actor,j)=>actor.visible=j===i)
    lamp.material.color.setHex(tones[i])
    ink.color.setHex(tones[i])
    base.rotation.y=.072*Math.sin(time.value*1.31)*motion.value
    arc.scale.setScalar(.82+.18*signal.value)
    lamp.material.opacity=.53+.38*speech.value+.077*Math.sin(time.value*7.3)*motion.value
  }
}
