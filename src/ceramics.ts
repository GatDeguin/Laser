import * as T from 'three'

type Piece=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
export type Shard={mesh:Piece,rest:T.Vector3,points:Float32Array}
const tau=Math.PI*2

// Six matching seams and two uneven transverse cracks. Edge points come
// from the same lattice on both sides of a crack, including the wrap seam.
export function ceramics(cup:boolean,scale:number,center:number,color:number){
  const shell=new T.MeshStandardMaterial({side:T.DoubleSide,metalness:.44,roughness:.29,vertexColors:true})
  const dark=new T.Color(cup?(color===0x27d8d0?0x146b71:0x958072):(color===0x2fe4c3?0x156b6b:0x9b4824))
  const brass=new T.Color(0xd98f4e),gold=new T.Color(0xfabe78),chalk=new T.Color(0xffdeb1)
  const interior=dark.clone().multiplyScalar(.43)
  const out:Shard[]=[]
  const radii=(y:number)=>cup?.087+.04*y/.315:y<.4?.116:y>.49?.045:.116-.071*(y-.4)/.09
  const cuts=cup?[.01,.115,.213,.318]:[.014,.209,.386,.71]
  function surface(u:number,v:number,inner:boolean){
    const x=u%24,j=Math.floor(v/6)
    const edge=(r:number)=>cuts[r]+(r===0||r===3?0:.024*Math.sin(3.11*r+x*2.39)+.009*Math.cos(x*3.67-r))
    const f=(v%6)/6
    const raw=edge(j)*(1-f)+edge(Math.min(3,j+1))*f
    const a=tau*x/24+.057*Math.cos(x*7.12+v*1.85)+.047*Math.sin(v*.52)
    const r=radii(raw)-(inner?.013:0)
    return new T.Vector3(Math.sin(a)*r,raw*scale-center,Math.cos(a)*r)
  }
  for(let row=0;row<3;row++)for(let sector=0;sector<6;sector++){
    const coords:number[]=[],colors:number[]=[]
    const face=(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,tint:T.Color)=>{
      for(const p of [a,b,c,a,c,d]){
        coords.push(p.x,p.y,p.z)
        colors.push(tint.r,tint.g,tint.b)
      }
    }
    for(let x=sector*4;x<sector*4+4;x++)for(let y=row*6;y<row*6+6;y++){
      const a=surface(x,y,false),b=surface(x+1,y,false)
      const c=surface(x+1,y+1,false),d=surface(x,y+1,false)
      const e=surface(x,y,true),f=surface(x+1,y,true)
      const g=surface(x+1,y+1,true),h=surface(x,y+1,true)
      const rim=y===17||y===2||y===10||(!cup&&y===14)
      face(a,b,c,d,rim?y===17?gold:brass:dark)
      face(e,h,g,f,interior)
      if(x%4===0)face(a,d,h,e,chalk)
      if(x%4===3)face(b,f,g,c,chalk)
      if(y%6===0)face(a,e,f,b,chalk)
      if(y%6===5)face(d,c,g,h,y===17?gold:chalk)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.computeVertexNormals()
    geometry.computeBoundingBox()
    const rest=geometry.boundingBox!.getCenter(new T.Vector3())
    geometry.translate(-rest.x,-rest.y,-rest.z)
    const mesh=new T.Mesh(geometry,shell)
    mesh.castShadow=mesh.receiveShadow=true
    const points=[]
    for(let i=0;i<coords.length;i+=9)points.push(coords[i]-rest.x,coords[i+1]-rest.y,coords[i+2]-rest.z)
    out.push({mesh,rest,points:new Float32Array(points)})
  }
  const base=new T.CylinderGeometry(cup?.082:.112,cup?.08:.11,.016,18)
  const foot=new T.Mesh(base,new T.MeshStandardMaterial({color:brass,metalness:.62,roughness:.31}))
  foot.castShadow=foot.receiveShadow=true
  out.push({mesh:foot,rest:new T.Vector3(0,.01-center,0),points:new Float32Array(base.attributes.position.array)})
  return out
}
