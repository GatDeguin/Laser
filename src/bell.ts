import * as T from 'three'
import {group,mesh,box,ring,cylinder,glow,sphere,bronze,steel,black,gold,cyan,dark,amber,white,weld,neon,patina} from './models.ts'
import {ceramic,fired,linen} from './concourse.ts'
import {bellLimit} from './arrival.ts'
import {clamp,type Game} from './game.ts'

const pi=Math.PI
export function stationBell(parent:T.Group){
  const root=group(parent)
  const bowl=group(root,0,.738,-.047)
  const casting=group(bowl)
  const profile=[[.082,.49],[.254,.449],[.314,.397],[.329,.32],[.367,.225],[.426,.181],[.454,.054],[.49,-.068],[.536,-.176],[.623,-.265],[.659,-.331],[.668,-.371],[.589,-.395],[.492,-.221],[.399,-.122],[.33,.041],[.306,.166],[.109,.272]]
  const shell=mesh(casting,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),72),bronze)
  shell.scale.z=.84
  for(const [y,r] of [[.291,.344],[.201,.399],[.059,.461],[-.176,.549],[-.246,.617],[-.358,.674]]){
    ring(casting,y===.059?cyan:gold,r,.011,y,true).scale.y=.84
  }
  cylinder(casting,steel,.065,.63,.616)
  cylinder(casting,ceramic,.136,.312,.517)
  for(let j=0;j<40;j++){
    const a=pi*j/20
    const tooth=group(casting,Math.sin(a)*.495,-.047,Math.cos(a)*.423)
    tooth.rotation.y=a;tooth.rotation.x=-.292
    box(tooth,j%5?dark:ceramic,.043,.156,.018)
    if(j%5===0)box(tooth,gold,.016,.117,.01,0,0,.013)
    if(j%2===0)sphere(tooth,gold,.016,0,.158,-.012)
  }
  weld(casting)
  const rod=group(root,0,.736,-.028)
  cylinder(rod,steel,.029,.958,-.48)
  for(let i=0;i<10;i++)cylinder(rod,i%3?bronze:gold,.041,.018,-.486-i*.042)
  sphere(rod,ceramic,.12,0,-.966)
  ring(rod,gold,.121,.014,-.966,true)
  ring(rod,cyan,.058,.009,-.966).position.z=.106
  sphere(rod,white,.027,0,-.966,.122)
  weld(rod)
  glow(rod,0x41fff5,.608,0,-.966,.17,.82)
  const ears=[-1,1].map(s=>{
    const support=group(root,s*.623,.216,-.104)
    box(support,bronze,.056,.372,.056,0,0,0,.012)
    box(support,gold,.015,.321,.017,0,0,.024)
    for(const j of [-1,1]){
      box(support,steel,.084,.078,.071,0,j*.143,0,.018)
      sphere(support,gold,.018,0,j*.143,.038)
    }
    weld(support)
    const pivot=group(root,0,.736,-.028)
    pivot.rotation.z=s*bellLimit
    const frame=group(pivot)
    box(frame,bronze,.081,.367,.097,s*.17,-.945,-.075,.029)
    box(frame,steel,.056,.318,.132,s*.145,-.944,-.059)
    box(frame,gold,.04,.296,.139,s*.106,-.935,-.069)
    weld(frame)
    const lamp=neon(0xffba52)
    box(pivot,lamp,.027,.228,.139,s*.13,-.94,-.036)
    const halo=glow(pivot,0xffa122,.69,s*.136,-.96,.087)
    return {lamp,halo}
  })
  const hint=group(root,0,-.262,0)
  for(let i=0;i<3;i++){
    const g=group(hint,.232+.09*i,.039*i)
    for(const s of [-1,1])box(g,amber,.016,.074,.022,0,s*.026).rotation.z=s*.67
  }
  weld(hint)
  return (g:Game,t:number,reduced:boolean)=>{
    const done=g.state==='won'
    root.visible=g.kind==='bell'
    if(!root.visible)return
    const raised=done?clamp((g.since-.26)/1.54):0
    root.position.y=raised*raised*(3-2*raised)*1.94
    hint.visible=!done
    const right=g.progress%2===0
    hint.scale.x=(right?1:-1)*(reduced?1:1+.116*Math.sin(t*5.2))
    rod.rotation.z=g.arrival.angle*(done?Math.exp(-g.since*6):1)
    casting.rotation.z=reduced?0:-.039*rod.rotation.z
    for(const [i,{lamp,halo}] of ears.entries()){
      const active=!done&&i===Number(right)
      halo.material.opacity=active?(reduced?.8:.58+.24*Math.sin(5.2*t)):0
      lamp.color.setHex(active?0xffcc56:0x443029)
    }
  }
}

function crystal(parent:T.Group){
  const mat=new T.MeshStandardMaterial({color:0x9ddbf0,emissive:0x114b63,roughness:.21,metalness:.53,flatShading:true,bumpMap:patina,bumpScale:.0035})
  const pieces:T.Group[]=[]
  const parts=group(parent)
  for(let i=0;i<6;i++){
    const g=group(parts)
    const a=i*pi/3
    g.position.set(.129*Math.sin(a),.143*Math.cos(a),.053)
    g.rotation.z=-a+.34
    for(let j=-1;j<=1;j++){
      const c=mesh(g,new T.OctahedronGeometry(1),mat,j*.062,.031*j,.027*(j+1))
      c.rotation.set(.35*Math.sin(a+j),j*.67,j*.21)
      c.scale.set(.083,.174-.038*Math.abs(j),.094)
      box(g,white,.007,.077,.012,j*.054,.071,.08+j*.009)
    }
    weld(g);pieces.push(g)
  }
  return {pieces,parts,mat}
}

export function door(train:T.Group,s:number){
  const root=group(train)
  const hull=group(root,s*.546,-.255,-1.141)
  box(hull,steel,1.091,2.556,.13,0,0,0,.038)
  box(hull,fired,1.028,2.483,.065,0,0,.05,.022)
  for(const d of [-1,1]){
    box(hull,black,.047,2.512,.061,d*.499,0,.081)
    box(hull,gold,.014,2.47,.036,d*.449,0,.074)
  }
  box(hull,linen,.944,.743,.097,0,.789,.067,.042)
  box(hull,bronze,.881,.701,.082,0,.78,.088,.036)
  box(hull,black,.84,.649,.09,0,.78,.1,.036)
  box(hull,ceramic,.779,.568,.046,0,.785,.132,.021)
  for(let i=-2;i<=2;i++)box(hull,bronze,.792,.021,.024,0,.783+i*.106,.165)
  for(let j=0;j<9;j++)box(hull,steel,.042,.409,.037,j*.091-.364,-.903,.082)
  for(const y of [-.601,-1.166])box(hull,bronze,.936,.043,.068,0,y,.09)
  box(hull,ceramic,.936,.144,.073,0,-.454,.08)
  for(let i=-3;i<=3;i++)box(hull,amber,.036,.091,.034,.11*i,-.458,.118).rotation.z=-s*.56
  const mount=group(hull,-s*.107,.121,.109)
  box(mount,dark,.67,.479,.074,0,0,0,.032)
  box(mount,bronze,.592,.43,.076,0,0,.037,.027)
  box(mount,black,.508,.377,.074,0,0,.086,.027)
  cylinder(mount,gold,.044,.419,0).position.z=.152
  for(const d of [-1,1])box(mount,steel,.188,.081,.182,0,d*.209,.075,.016)
  weld(hull)
  const grip=group(root,s*.44,-.135,-.87)
  const light=neon(0x61efff)
  cylinder(grip,light,.05,.28,0)
  const salt=crystal(grip)
  const fill=mesh(grip,new T.RingGeometry(.32,.339,80,1,pi/2),amber,0,0,.193)
  const aim=glow(grip,0x1efffc,.918,0,0,.18)
  const chev=group(grip,s*.39,0,.17)
  for(let j=0;j<3;j++)for(const d of [-1,1])box(chev,amber,.03,.101,.032,j*.104*s,.039*d).rotation.z=s*d*.727
  weld(chev)
  return {pieces:salt.pieces,update(g:Game,t:number,reduce:boolean){
    const i=Number(s>0)
    const f=g.kind==='ticket'||g.kind==='unseal'&&g.progress===4?1:g.arrival.doors[i]
    root.position.x=s*1.1*f
    const active=g.kind==='unseal'&&g.progress%2===i&&g.progress<4
    const locked=g.kind!=='ticket'&&(g.kind==='bell'||g.progress<=i)
    const tension=active&&locked?g.arrival.hold:0
    chev.visible=active&&!locked
    chev.position.x=s*(.39+.049*(reduce?0:Math.cos(6*t)))
    aim.visible=active
    aim.material.opacity=reduce?.64:.54+.23*Math.cos(5*t)
    light.color.setHex(active?0x69fffa:0x2b464f)
    fill.visible=active&&locked
    fill.geometry.setDrawRange(0,6*Math.ceil(80*(.034+.966*tension)))
    salt.parts.visible=locked
    salt.parts.scale.setScalar(1-.112*tension)
    salt.mat.emissive.setHex(!active?0x071223:g.arrival.primed?0xc07022:0x217c91)
    salt.parts.rotation.z=reduce?0:.051*tension*Math.sin(t*45)
    for(let j=0;j<6;j++)salt.pieces[j].position.z=.053+.054*(j%2)*tension
  }}
}
