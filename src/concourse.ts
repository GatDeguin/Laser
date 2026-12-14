import * as T from 'three'
import {group,mesh,ring,box,cylinder,sphere,glow,weld,black,dark,bronze,gold,steel,cyan,amber,white,lit,neon,patina,soft,V} from './models.ts'
import {clamp,mix} from './game.ts'

const pi=Math.PI
export const fired=lit(0xdf6b19,.59,.32),linen=lit(0xf9dca1,.36,.36),ceramic=lit(0x096769,.52,.28)
const slate=lit(0x383a47,.36,.65)
for(const m of [fired,linen,ceramic,slate]){
  m.map=m.bumpMap=m.roughnessMap=patina
  m.bumpScale=.0018
}
const glass=lit(0x0c262e,.51,.14),peach=neon(0xffce86)
export function sign(root:T.Group,text:string,x:number,y:number,z:number,w:number,h:number,ink='#ffda92',base='#0d242a'){
  const cn=document.createElement('canvas')
  cn.width=512;cn.height=Math.round(512*h/w)
  const c=cn.getContext('2d')!
  c.fillStyle=base;c.fillRect(0,0,512,cn.height)
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(8,8,496,cn.height-16)
  c.fillStyle=ink;c.font='bold '+Math.round(cn.height*.76)+'px sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,cn.height*.55,465)
  for(let i=0;i<cn.height;i+=4){c.fillStyle='#01091227';c.fillRect(0,i,512,1)}
  const map=new T.CanvasTexture(cn);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
  return mesh(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
}

function vault(parent:T.Group){
  const g=group(parent)
  box(g,slate,56,.16,13,0,-1.784,1.45)
  box(g,dark,64,.4,12,0,-2.42,-6)
  for(let x=-10;x<=10;x++){
    for(let j=0;j<6;j++){
      box(g,j%2?steel:slate,.804,.04,.537,x*.812,-1.724,.026+j*.55)
    }
    box(g,dark,.71,.13,.68,x*.812,-1.697,-.648)
    for(let j=-3;j<=3;j++)box(g,j%3?gold:amber,.054,.02,.21,x*.812+j*.088,-1.618,-.585)
    box(g,black,.18,.125,5,x*1.43,-2.14,-3.55)
  }
  for(const z of [-4.49,-1.86]){
    box(g,steel,54,.1,.14,0,-2.04,z)
    box(g,amber,54,.024,.015,0,-1.99,z+.069)
  }
  for(const z of [-.967,-.291]){
    box(g,bronze,45,.175,.073,0,-1.666,z)
    box(g,cyan,45,.011,.021,0,-1.571,z)
  }
  box(g,slate,62,11,.58,0,1.8,-12.04)
  box(g,dark,62,1,17,0,6.86,-5)
  for(let i=-5;i<=5;i++){
    const x=i*4.5
    for(const z of [-10.4,-6.12]){
      const post=group(g,x+2.25,0,z)
      cylinder(post,bronze,.255,6.4,1.08,.31,12)
      for(const y of [-1,-.67,.3,2.6,3.65,4.2])cylinder(post,steel,.35,.112,y,.354,12)
      for(const s of [-1,1]){
        box(post,steel,.221,2.97,.228,s*.71,4.24).rotation.z=-s*.68
        box(post,amber,.049,3.6,.027,s*.19,1.19,.258)
      }
      box(post,bronze,4.51,.25,.31,0,4.98,0)
    }
    const arch=group(g,x,1.43,-10.82)
    box(arch,glass,3.9,4.94,.161,0,-.48)
    for(let j=0;j<17;j++){
      const section=group(arch);section.rotation.z=(j-8)*pi/17
      box(section,bronze,.408,.292,.47,0,1.968,.096)
      box(section,j%3===0?amber:gold,.342,.038,.106,0,1.796,.281)
      box(section,dark,.055,1.75,.066,0,.874,.15)
    }
    for(let j=-5;j<=5;j++){
      box(arch,bronze,.058,2.74,.12,j*.342,-1.35,.14)
      box(arch,j%3===0?white:peach,.255,2.59,.082,j*.342,-1.36,.071)
    }
    for(const y of [-1.91,-.93,0])box(arch,steel,3.97,.091,.12,0,y,.157)
    const ceiling=group(g,x,0,-4.15)
    box(ceiling,steel,4.49,.16,.27,0,2.78,0)
    box(ceiling,bronze,.31,.18,9,0,3.35,0)
    for(const s of [-1,1]){
      box(ceiling,bronze,.043,2.28,.062,s*1.39,3.14,.27)
      box(ceiling,steel,.118,.171,.89,s*1.39,2.72,0)
    }
    box(ceiling,black,3.87,.154,.441,0,2.041,.178)
    box(ceiling,white,3.68,.042,.354,0,1.953,.221)
    box(ceiling,amber,3.75,.039,.031,0,1.993,.41)
    if(Math.abs(i)<=2)glow(parent,0xffb050,5.4,x,-.24,-9.74,.48)
  }
  for(let i=-1;i<=1;i++){
    box(g,bronze,38,.068,.067,0,1.48+i*.114,-5.6)
  }
  weld(g)
  // Lamps leave broad vertical reflections in the wet platform between the rails.
  const spill=new T.MeshBasicMaterial({map:soft,transparent:true,blending:T.AdditiveBlending,color:0xffac51,opacity:.47,depthWrite:false})
  for(let i=-5;i<=5;i++)mesh(parent,new T.PlaneGeometry(1.2,3),spill,1.11*i,-1.691,-.019).rotation.x=-pi/2
  const signs=group(parent,-2.91,1.13,-3.34)
  box(signs,bronze,1.49,.49,.129,0,0,0,.032)
  for(const s of [-1,1])box(signs,bronze,.038,1.51,.044,s*.59,.96,0)
  weld(signs)
  sign(signs,'03   OCASO',0,0,.069,1.4,.396)
  const clock=group(parent,2.71,1.05,-3.83)
  const face=group(clock)
  ring(face,bronze,.415,.051,0,false,48)
  ring(face,amber,.373,.012)
  mesh(face,new T.CircleGeometry(.41,48),dark,0,0,-.016)
  for(let i=0;i<60;i++){
    const tooth=group(face);tooth.rotation.z=i*pi/30
    box(tooth,i%5?gold:white,.014,i%5?.032:.064,.016,0,.316)
  }
  box(face,gold,.041,.26,.02,0,.101,.044).rotation.z=.63
  box(face,bronze,.043,1.36,.055,0,1,-.03)
  sphere(face,amber,.034,0,0,.065)
  weld(face)
  const needle=group(clock)
  box(needle,cyan,.015,.369,.019,0,.122,.05)
  return needle
}

// Continuous openings give real parallax between the frame, travellers and seats.
const pane=new T.MeshStandardMaterial({color:0x79c3c6,roughness:.17,metalness:.48,bumpMap:patina,bumpScale:.002,transparent:true,opacity:.14,depthWrite:false})
function commuter(parent:T.Group,side:number){
  const short=side>0
  const root=group(parent,side*2.158,short?-.137:-.017,-1.974)
  const jacket=short?linen:ceramic
  const body=group(root)
  sphere(body,jacket,.354,0,-.52).scale.set(1.08,1.34,.84)
  for(let i=0;i<4;i++)cylinder(body,i%2?bronze:steel,.105,.041,-.177-i*.045)
  ring(body,gold,.246,.021,-.258,true)
  const head=group(root)
  if(short){
    box(head,gold,.43,.34,.31,0,0,0,.126)
    box(head,black,.383,.178,.097,0,.01,.135,.046)
    for(const s of [-1,1])sphere(head,cyan,.039,s*.085,.014,.179)
    cylinder(head,ceramic,.231,.06,.15,.261)
    cylinder(head,bronze,.012,.156,.232)
    sphere(head,amber,.033,0,.313)
  }else{
    sphere(head,fired,.242).scale.y=1.123
    cylinder(head,bronze,.255,.118,.009)
    ring(head,gold,.255,.012,.069,true)
    ring(head,steel,.255,.015,-.049,true)
    const lens=group(head,0,0,.219)
    lens.rotation.x=pi/2
    cylinder(lens,black,.126,.101,0)
    cylinder(lens,amber,.092,.045,.038)
    cylinder(lens,glass,.062,.045,.05)
    cylinder(lens,white,.026,.017,.077)
    for(let i=-2;i<=2;i++)box(head,bronze,.018,.068,.034,i*.027,-.146,.191)
  }
  weld(body);weld(head)
  const hand=group(root,-side*.331,-.366,.121)
  cylinder(hand,steel,.04,.246,.104)
  sphere(hand,jacket,.081,0,.229)
  for(let i=-1;i<=1;i++)box(hand,bronze,.036,.126,.036,i*.051,.31,0,.011).rotation.z=-i*.138
  weld(hand)
  return (t:number,door:number,reduce:boolean)=>{
    const amp=reduce?.09:1
    head.rotation.y=-side*(.39+door*.41+.23*Math.sin(t*1.4+side)*amp)
    head.rotation.z=.117*Math.cos(2.2*t+side)*amp
    head.position.y=.018*Math.sin(t*3.15+side)*amp
    hand.rotation.z=side*(2.16-1.85*door+.41*Math.sin(t*7+side)*amp*door)
  }
}

function carriage(parent:T.Group,number:number){
  const g=group(parent)
  const frame=group(g)
  // The back wall, benches, windows and sliding panels are separate solids.
  box(frame,slate,9.54,.205,3.61,0,-1.66,-3.12)
  box(frame,dark,9.47,2.86,.28,0,-.193,-4.93,.12)
  box(frame,linen,9.43,.18,3.18,0,1.12,-3.11,.09)
  for(let i=-4;i<=4;i++){
    const x=i*1.03
    box(frame,amber,.91,1.013,.121,x,-.047,-4.76,.059)
    box(frame,glass,.824,.93,.105,x,-.046,-4.684,.041)
    box(frame,ceramic,.935,.647,.54,x,-.894,-4.43,.1)
    box(frame,ceramic,.93,.19,.946,x,-1.231,-4.238,.071)
    box(frame,bronze,.055,2.61,.057,x+.473,-.197,-3.73)
    const grip=group(frame,x,1,-3.39)
    cylinder(grip,bronze,.017,.282,-.114)
    ring(grip,gold,.093,.021,-.316)
    box(frame,white,.763,.071,.326,x,.991,-2.89)
    box(frame,steel,.024,.027,3.416,x,-1.55,-3.06)
  }
  for(const side of [-1,1]){
    const hull=group(frame,side*2.96,0,-1.592)
    box(hull,fired,3.665,.931,.491,0,-.986,0,.032)
    box(hull,fired,3.665,.528,.491,0,.865,0,.032)
    for(const d of [-1,1]){
      box(hull,fired,.226,1.211,.491,d*.5745,.04,0)
      box(hull,fired,.228,1.211,.491,d*1.72,.04,0)
    }
    box(hull,ceramic,3.668,.14,.053,0,-1.02,.248)
    box(hull,linen,3.668,.068,.055,0,-.85,.249)
    box(hull,bronze,3.667,.076,.046,0,-1.296,.256)
    box(hull,amber,3.653,.021,.029,0,-1.07,.281)
    for(let j=-1;j<=1;j++){
      const x=j*1.149
      for(const d of [-1,1]){
        box(hull,steel,.088,1.274,.16,x+d*.479,.044,.214,.024)
        box(hull,bronze,.056,1.224,.077,x+d*.462,.044,.312,.012)
        box(hull,bronze,.979,.067,.079,x,.044+d*.566,.31,.021)
        box(hull,steel,.91,.07,.76,x,.044+d*.57,-.078)
        box(hull,ceramic,.038,1.166,.64,x+d*.449,.044,-.049)
      }
      mesh(hull,new T.PlaneGeometry(.912,1.119),pane,x,.044,.297)
      for(const d of [-1,1])box(hull,bronze,.026,1.16,.027,x+d*.316,.04,.381)
      box(hull,bronze,.966,.037,.029,x,.398,.383)
      box(hull,bronze,1.116,.058,.165,x,-.619,.328)
      box(hull,linen,1.06,.047,.28,x,.725,.344)
      for(let k=0;k<7;k++)box(hull,steel,.026,.028,.025,x+(k-3)*.132,-1.212,.258)
      for(let k=0;k<5;k++)box(hull,dark,.823,.016,.025,x,.838+.051*k,.247)
      box(hull,peach,.875,.038,.087,x,.55,-.316)
    }
    box(frame,bronze,.12,2.81,.35,side*1.145,-.151,-1.381)
    box(frame,white,.031,2.35,.037,side*1.09,-.153,-1.229)
    for(const i of [0,1]){
      const wheel=group(frame,side*(3.987-i*.85),-1.744,-1.77)
      ring(wheel,steel,.267,.067)
      mesh(wheel,new T.CircleGeometry(.251,24),black)
      ring(wheel,bronze,.124,.027)
    }
    box(frame,dark,.437,2.622,2.78,side*4.907,-.239,-3.32,.077)
    for(let j=0;j<12;j++)box(frame,steel,.067,2.26,.123,side*(4.66+j*.045),-.199,-1.872)
  }
  box(frame,bronze,9.63,.42,3.46,0,1.209,-3,.198)
  box(frame,fired,9.53,.285,3.48,0,1.205,-3,.131)
  box(frame,linen,9.67,.066,.146,0,1.067,-1.312)
  box(frame,amber,9.633,.034,.073,0,1.127,-1.25)
  box(frame,black,2.179,.216,.346,0,1.147,-1.19,.073)
  box(frame,bronze,2.377,.091,.71,0,-1.622,-1.19)
  for(let j=-7;j<=7;j++)box(frame,j%2?gold:amber,.081,.014,.252,j*.146,-1.568,-1.08)
  weld(frame)
  sign(g,'0'+number+'    •    OCASO',0,1.146,-1.005,1.239,.184)
  return g
}

export function concourse(parent:T.Group){
  const station=vault(parent),train=group(parent)
  const lead=carriage(train,1)
  const commuters=[-1,1].map(side=>commuter(lead,side))
  const rear=carriage(train,2)
  const panels=group(rear)
  for(const d of [-1,1]){
    box(panels,fired,1.093,2.572,.208,d*.547,-.256,-1.17,.04)
    box(panels,glass,.867,.696,.065,d*.547,.384,-1.039,.03)
    box(panels,gold,.045,.494,.069,d*.129,-.198,-1.026,.022)
  }
  weld(panels)
  rear.position.x=-10.23
  const last=rear.clone()
  last.position.x=-20.46
  last.remove(last.children[1])
  sign(last,'03    •    OCASO',0,1.146,-1.005,1.239,.184)
  train.add(last)
  const nose=group(train,4.73,-.282,-3.017)
  box(nose,fired,2.47,2.48,3.41,0,0,0,.487)
  box(nose,ceramic,1.92,.14,3.385,.144,-.831,0)
  box(nose,linen,1.93,.072,3.402,.143,-.642,0)
  box(nose,glass,1.636,1.12,3.384,.182,.264,0,.334)
  box(nose,steel,.077,1.1,.069,.346,.29,1.703)
  box(nose,white,.24,.095,.14,.857,-.445,1.651,.047)
  weld(nose)
  glow(nose,0xffd47c,2.4,.896,-.39,1.781,.88)
  return {train,station,commuters}
}
