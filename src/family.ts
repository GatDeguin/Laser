import * as T from 'three'
import {group,box,mesh,bronze,black,dark,steel,gold,cyan,amber,white,lit,ring,sphere,cylinder,weld,glow,patina,soft,V} from './models.ts'
import {fired,ceramic,linen} from './concourse.ts'
import {clamp,mix,type Game,type Hand} from './game.ts'
const pi=Math.PI
const velvet=lit(0x922817,.18,.61)
velvet.map=velvet.bumpMap=patina
velvet.bumpScale=.003
const visor=new T.MeshPhysicalMaterial({color:0x071414,roughness:.18,metalness:.43,clearcoat:1,clearcoatRoughness:.074})
function lens(parent:T.Group,s:number,small:boolean){
  const cap=group(parent,s*.161,.016,.232)
  cap.rotation.y=s*.21
  const casework=group(cap)
  const seat=group(casework);seat.rotation.x=pi/2
  cylinder(seat,steel,.145,.114,.012)
  cylinder(seat,black,.131,.081,.04)
  for(const [r,z,m] of [[.139,.069,gold],[.119,.085,bronze],[.105,.088,cyan]] as const){
    const band=ring(casework,m,r,.008,0,false,32)
    band.position.z=z
  }
  for(let i=0;i<12;i++){
    const tick=group(casework);tick.rotation.z=pi*i/6
    box(tick,black,.012,.023,.013,0,.128,.077)
  }
  weld(casework)
  const pupil=group(cap,0,0,.088)
  sphere(pupil,small?cyan:white,.098).scale.z=.59
  sphere(pupil,ceramic,.077,0,0,.027).scale.z=.61
  sphere(pupil,visor,.068,0,0,.038).scale.z=.6
  sphere(pupil,white,.016,-.024,.028,.073)
  sphere(pupil,cyan,.007,.018,-.024,.079)
  weld(pupil)
  const brow=group(cap,0,.143,.047)
  box(brow,small?fired:gold,.211,.037,.09,0,0,0,.016)
  const eyelid=group(cap,0,.09,.149)
  box(eyelid,bronze,.195,.018,.033,0,0,0,.009)
  return {pupil,brow,eyelid}
}

// Teo has the paired optics, ribbed brass dome and signal mast of the
// publican in the hall. The smaller shell has a scarf and a mail satchel.
export function traveller(parent:T.Group,small:boolean){
  const root=group(parent)
  const jacket=small?fired:ceramic
  const body=group(root,0,-.519)
  const plate=group(body)
  const profile=[[.14,-.331],[.231,-.304],[.263,-.213],[.298,.027],[.312,.104],[.294,.156],[.21,.249],[.104,.278]]
  mesh(plate,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),36),jacket)
  cylinder(plate,bronze,.119,.23,.301)
  for(let i=0;i<5;i++)cylinder(plate,black,.136,.014,.253+.032*i)
  for(const [r,y] of [[.231,-.301],[.274,-.123],[.314,.12]])ring(plate,gold,r,.012,y,true)
  box(plate,bronze,.351,.241,.082,0,-.015,.256,.026)
  box(plate,dark,.313,.212,.049,0,-.015,.301,.016)
  for(const s of [-1,1]){
    const dial=group(plate,.078*s,.018,.326)
    ring(dial,gold,.046,.007)
    mesh(dial,new T.CircleGeometry(.036,20),s>0?cyan:amber)
    box(dial,bronze,.006,.041,.008,0,.003,.01).rotation.z=s*.61
  }
  for(let i=-2;i<=2;i++)box(plate,gold,.029,.017,.014,i*.044,-.072,.332)
  const hem=group(plate,0,-.337)
  cylinder(hem,dark,.19,.116,0,.151)
  ring(hem,cyan,.153,.012,-.059,true)
  if(small){
    ring(plate,velvet,.2,.077,.26,true)
    ring(plate,velvet,.219,.057,.227,true)
    box(plate,velvet,.149,.391,.067,.193,.087,.253,.02).rotation.z=.29
    box(plate,linen,.104,.027,.071,.222,-.048,.26)
    for(let j=0;j<3;j++)box(plate,velvet,.027,.058,.05,.194+.035*j,-.109,.267)
  }
  weld(plate)
  const plume=glow(body,0x5afaff,.57,0,-.438,0,.72)
  const head=group(root),skull=group(head)
  sphere(skull,steel,.328).scale.set(1.11,.911,.94)
  sphere(skull,bronze,.346,0,.064,0).scale.set(1.081,.864,.966)
  cylinder(skull,gold,.38,.029,.109)
  cylinder(skull,jacket,.382,.044,.162,.387)
  cylinder(skull,gold,.378,.011,.19)
  for(let i=0;i<18;i++){
    const joint=group(skull);joint.rotation.y=i*pi/9
    sphere(joint,bronze,.016,0,.161,.381)
    box(joint,gold,.012,.23,.01,0,.265,.224).rotation.x=-1.03
  }
  cylinder(skull,jacket,.121,.064,.347,.181)
  for(const s of [-1,1]){
    const pad=group(skull,.339*s,0,0);pad.rotation.z=s*pi/2
    cylinder(pad,bronze,.124,.132,0)
    cylinder(pad,jacket,.098,.16,-.006)
    ring(pad,gold,.071,.014,-.089,true)
    cylinder(pad,cyan,.042,.026,-.098)
  }
  box(skull,black,.114,.045,.041,0,-.14,.274,.02)
  for(let i=-2;i<=2;i++)box(skull,gold,.009,.035,.01,i*.019,-.14,.299)
  for(const s of [-1,1])for(let i=0;i<3;i++)box(skull,bronze,.052,.009,.046,s*.174,-.124-i*.022,.231-i*.009)
  weld(skull)
  const mast=group(head,small?-.16:.14,.25,-.069)
  cylinder(mast,gold,.013,.365,.171)
  cylinder(mast,bronze,.024,.118,.066)
  sphere(mast,small?amber:cyan,.038,0,.353,0)
  weld(mast)
  const grille=[-2,-1,0,1,2].map(i=>box(head,small?amber:cyan,.012,.039,.008,i*.019,-.14,.308))
  const indicator=glow(mast,small?0xff900c:0x51ffe7,.29,0,.35,0,.74)
  const eyes=[lens(head,-1,small),lens(head,1,small)]
  const arms=[-1,1].map(s=>{
    const shoulder=group(body,s*.283,.111,0)
    sphere(shoulder,bronze,.099)
    cylinder(shoulder,steel,.052,.269,-.148)
    for(let j=0;j<5;j++)cylinder(shoulder,gold,.058,.013,-.091-j*.029)
    weld(shoulder)
    const elbow=group(shoulder,0,-.293)
    sphere(elbow,dark,.081)
    cylinder(elbow,jacket,.066,.237,-.142,.05)
    cylinder(elbow,bronze,.068,.041,-.247)
    sphere(elbow,steel,.057,0,-.296,0)
    weld(elbow)
    const paw=group(elbow,0,-.346,0)
    box(paw,bronze,.133,.117,.086,0,0,0,.027)
    for(let j=-1;j<2;j++){
      const knuckle=group(paw,j*.046,-.037,0);knuckle.rotation.z=.136*j
      box(knuckle,linen,.037,.093,.046,0,-.054,0,.012)
      box(knuckle,steel,.037,.058,.039,0,-.119,.011,.011).rotation.x=-.39
    }
    box(paw,linen,.048,.1,.049,-s*.079,-.034,.033,.018).rotation.z=-.45*s
    weld(paw)
    return {shoulder,elbow,paw,s}
  })
  const shadow=mesh(parent,new T.PlaneGeometry(2.21,1.32),new T.MeshBasicMaterial({map:soft,color:0x020209,opacity:.93,transparent:true,depthWrite:false}))
  shadow.rotation.x=-pi/2
  root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true})
  function act(t:number,focus:T.Vector3,reduce:boolean,wave:number,hug:number,speech=0){
    const a=small?1:-1,amp=reduce?.16:1
    const breath=Math.sin(t*(small?3.5:2.6))*amp
    // The bus feeds the grille immediately. The heavy head follows more slowly.
    grille.forEach((segment,i)=>{
      const strength=clamp(speech*1.52-.21*Math.abs(i-2))
      segment.visible=strength>.024
      segment.scale.y=.12+.88*strength
    })
    indicator.material.opacity=.67+speech*.3
    body.rotation.z=.023*breath+a*.018*speech*amp
    body.position.y=-.532+.013*breath
    head.rotation.y=focus.x*.542
    head.rotation.x=T.MathUtils.lerp(head.rotation.x,-focus.y*.37+.026*breath+.104*speech*amp,.24)
    head.rotation.z=a*(.096*breath-.237*hug)
    mast.rotation.z=a*.38+.15*breath
    plume.material.opacity=.61+.09*breath
    const blink=reduce?1:clamp(12*Math.abs((t+(small?.45:2.54))%4.38-2.97)-.1)
    eyes.forEach(({pupil,brow,eyelid},i)=>{
      pupil.position.x=focus.x*.016;pupil.position.y=focus.y*.011
      pupil.scale.y=.046+blink*.963
      eyelid.position.y=.09*blink
      brow.rotation.z=(i?1:-1)*(.134+.14*wave-.289*hug)
      brow.position.y=.154+.019*wave+.023*speech*amp
    })
    for(const {shoulder,elbow,paw,s} of arms){
      const greet=s===a?wave:0
      shoulder.rotation.z=s*(.32+1.48*greet+.056*breath-.18*hug)
      shoulder.rotation.x=-.28-.94*hug
      elbow.rotation.x=-.41-.68*hug
      elbow.rotation.z=s*(.83*greet+.13+.32*hug)
      paw.rotation.z=s*(.19+.62*Math.cos(t*9)*greet*amp)
    }
    shadow.position.set(root.position.x,root.position.z<-1.3?-1.53:-1.599,root.position.z)
  }
  return {root,act}
}
const ease=(x:number)=>{const f=clamp(x);return f*f*(3-2*f)}
export function family(parent:T.Group){
  const stage=group(parent)
  const ona=traveller(stage,false),teo=traveller(stage,true)
  const gaze=new V()
  return (g:Game,hands:Hand[],dt:number,t:number,reduce:boolean)=>{
    const reunited=g.kind==='ticket'&&g.state==='won'
    const out=g.kind==='unseal'&&g.progress===4
    stage.visible=g.kind==='ticket'||g.kind==='unseal'&&g.progress>=2
    if(!stage.visible)return
    const arrival=out?ease((g.since-.27)/2.81):g.kind==='ticket'?1:0
    const join=reunited?ease((g.since-.57)/1.92):0
    const wave=reunited?ease((g.since-3.35)/.71)*(.69+.31*g.arrival.salute):g.state==='intro'?1:0
    const h=hands.find(h=>h.active&&h.side===g.grabbed)??hands.find(h=>h.active)
    gaze.lerp(new V(h?.x??0,h?.y??0,0),1-Math.exp(-dt*6))
    const drift=reduce?0:.033*Math.sin(t*3.1)
    teo.root.scale.setScalar(.828)
    const dx=arrival*ease((g.progress+.03)/3)
    teo.root.position.set(mix(-.21,.613,arrival)-.163*dx-.035*join,mix(-.28,.21,arrival)+drift+.047*join+.054*g.arrival.salute,mix(-3.2,-.67,arrival)+.192*g.arrival.salute)
    teo.root.rotation.y=-.26-.51*join+.412*wave
    ona.root.position.set(mix(-4.1,-1.595,arrival)+1.179*join,.311+.036*Math.sin(t*2.38)*(reduce?.1:1),-.559-.165*join)
    ona.root.rotation.y=.45+.228*join-.357*wave
    teo.act(t,gaze.clone().lerp(new V(-.61,.1,0),join*(1-wave)),reduce,wave,join,g.speaking==='Teo'?g.articulation:0)
    ona.act(t,new V(.61-.42*wave+gaze.x*.24*g.arrival.salute,-.13+.37*g.arrival.salute,0),reduce,.78*wave,join,g.speaking==='Ona'?g.articulation:0)
  }
}
