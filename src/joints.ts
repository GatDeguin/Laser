// Camera coordinates are mirrored once at the worker boundary. The neutral
// glove faces into the TV (-Z), with the back of the hand toward the player.
export type Joint={x:number,y:number,z:number,visibility?:number}
export type FingerPose={
  axes:number[], flex:number[], fan:number[], opposition:number,
  pinch:number, fold:number
}
type Vec=[number,number,number]
const sub=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const scale=(a:Vec,k:number):Vec=>[a[0]*k,a[1]*k,a[2]*k]
const length=(a:Vec)=>Math.hypot(...a)
const unit=(a:Vec)=>scale(a,1/Math.max(1e-7,length(a)))
const limit=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi))
const angle=(a:Vec,b:Vec)=>Math.atan2(length(cross(a,b)),dot(a,b))
export const complete=(p?:Joint[]):p is Joint[]=>!!p&&p.length===21&&p.every(v=>
  v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z))

export function anatomy(p:Joint[],side:number,ratio:number,world?:Joint[]){
  if(!complete(p))return
  const metric=complete(world)
  const points:Vec[]=metric?world.map(j=>[-j.x,-j.y,j.z]):p.map(j=>[j.x*ratio,-j.y,j.z*ratio])
  const bone=(i:number,j:number)=>sub(points[j],points[i])
  const axis=bone(5,17),wrist=bone(0,9)
  const span=Math.max(length(axis),.82*length(wrist))
  const middle=unit(bone(0,9))
  // With image-only input a hand seen edge-on can collapse the outer
  // knuckles onto the same line. The ring knuckle gives a second baseline.
  const base=!metric&&length(cross(axis,middle))<.08*span?bone(5,13):axis
  const normal=unit(cross(scale(base,side),middle))
  if(span<.003||length(normal)<.9||length(axis)<.15*span||length(wrist)<.32*span)return
  const across=unit(cross(middle,normal))
  const flex:number[]=[],fan:number[]=[],curl:number[]=[]
  const local=(v:Vec):Vec=>[side*dot(v,across),dot(v,middle),dot(v,normal)]
  const tip=local(bone(1,4))
  const opposition=limit((tip[0]/span+.72)*.96)
  const space=length(bone(4,8))/span
  for(let i=0;i<5;i++){
    const start=i*4+1
    const a=unit(local(bone(start,start+1))),b=unit(local(bone(start+1,start+2))),c=unit(local(bone(start+2,start+3)))
    if(length(a)<.7||length(b)<.7||length(c)<.7)return
    if(i===0){
      fan.push(limit(Math.atan2(-a[0],a[1]),-.45,1.34))
      flex.push(limit(Math.asin(limit(-a[2],-1,1)),.08,1.22),limit(angle(a,b),.015,1.12),limit(angle(b,c),0,1.32))
      curl.push(opposition)
    }else{
      const spread=limit(Math.atan2(-a[0],Math.max(.18,a[1])),-.42,.42)
      const mcp=limit(Math.atan2(-a[2],a[1]*Math.cos(spread)-a[0]*Math.sin(spread)),-.22,1.52)
      // Ignore sideways separation in the hinge angles. Distal joints fold in
      // the same plane as the proximal joint, with limited hyperextension.
      const pitch=(d:Vec)=>Math.atan2(-d[2],d[1]*Math.cos(spread)-d[0]*Math.sin(spread))
      const bend=(from:Vec,to:Vec,max:number)=>{
        const d=pitch(to)-pitch(from)
        return limit(Math.atan2(Math.sin(d),Math.cos(d)),-.08,max)
      }
      const pip=bend(a,b,1.92),dip=bend(b,c,1.32)
      flex.push(mcp,pip,dip)
      fan.push(spread*(1-.83*limit(mcp/1.4)))
      const reach=length(bone(0,start+3))/Math.max(.001,length(bone(0,start)))
      curl.push(limit(.71*limit((mcp+pip+dip-.22)/2.64)+.29*limit((1.82-reach)*1.32)))
    }
  }
  const fold=curl.slice(1).reduce((a,b)=>a+b,0)/4
  // Compare the fingertip gap in two views. A large Z separation rules out
  // a pinch even when the tips overlap in the image.
  const distance=(i:number,j:number)=>Math.hypot((p[i].x-p[j].x)*ratio,p[i].y-p[j].y)
  const flatGap=distance(4,8)/Math.max(.01,distance(5,17),distance(0,9)*.82)
  const gap=metric?Math.max(space*.77,space*.63+flatGap*.37):Math.max(space*.82,flatGap)
  const pinch=limit((.58-gap)/.37)
  const pose:FingerPose={axes:[...across,...middle,...normal],flex,fan,opposition,pinch,fold}
  // Apparent palm size relative to the metrical hand. Favor bones that are
  // well exposed to the camera, so a wrist roll doesn't look like a retreat.
  let sum=0,weight=0
  if(metric)for(const [i,j] of [[0,5],[0,9],[0,13],[0,17],[5,17],[5,13],[9,17]]){
    const v=bone(i,j),len=Math.hypot(v[0],v[1])/span
    if(len<.35)continue
    sum+=distance(i,j)*len;weight+=len*len
  }
  return {pose,curl,gap,width:weight>0?sum/weight:0}
}

export function smoothPose(prev:FingerPose|undefined,next:FingerPose,t:number){
  if(!prev)return {...next,axes:[...next.axes],flex:[...next.flex],fan:[...next.fan]}
  // The renderer interpolates palm orientation as a quaternion.
  prev.axes=next.axes
  for(const key of ['fan','flex'] as const)for(let j=0;j<prev[key].length;j++){
    prev[key][j]+=(next[key][j]-prev[key][j])*t
  }
  for(const key of ['opposition','pinch','fold'] as const)prev[key]+=(next[key]-prev[key])*t
  return prev
}
