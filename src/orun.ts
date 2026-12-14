import {RailLink} from './link.ts'
import {Dispatch} from './dispatch.ts'
import {trainOffset} from './line.ts'
import {station} from './station.ts'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {mesh,group,glow,patina} from './models.ts'

import {clamp,mix,speakers,type Game} from './game.ts'
import {radio} from './transmission.ts'
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){return .53*noise2(p)+.27*noise2(p*2.04)+.13*noise2(p*4.3)+.07*noise2(p*8.5);}
`
function heavens(p:T.Scene,night:{value:number},time:{value:number},storm:{value:number},bolt:{value:number}){
  const uniforms={night,time,storm,bolt}
  const sky=mesh(p,new T.SphereGeometry(345,48,32),new T.ShaderMaterial({uniforms,
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noise+`
    uniform float night,time,storm,bolt;
    varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      vec3 sun=normalize(vec3(-.171,.083,-1.));
      float radius=length(d-sun);
      vec3 c=mix(vec3(1.,.64,.35),vec3(.42,.24,.38),smoothstep(.0,.49,d.y));
      vec2 uv=vec2(atan(d.x,-d.z),d.y);
      float clouds=fbm(uv*vec2(8.,37.)+vec2(time*.008,0.)+fbm(uv*5.));
      c+=vec3(.30,.17,.092)*(clouds-.43);
      c+=vec3(.19,.18,.11)*exp(-4.*radius)+vec3(.36,.26,.12)*exp(-17.*radius);
      c+=vec3(1.,.91,.75)*exp(-54.*radius)*.48+vec3(.64)*(1.-smoothstep(.010,.012,radius));
      c+=vec3(.59,.26,.16)*exp(-abs(d.y-.082)*550.-radius*10.);
      // A moving occulting disc. Stars remain fixed as the viewer leans.
      vec3 dusk=mix(vec3(.38,.20,.28),vec3(.038,.068,.155),smoothstep(-.08,.28,d.y));
      vec2 grid=uv*296.;
      float h=hash(floor(grid));
      float star=step(.979,h)*(1.-smoothstep(.01,.29,length(fract(grid)-.5)));
      dusk+=vec3(.57,.78,1.)*(.66+.22*sin(7.*h+time*1.7))*star;
      dusk+=vec3(.11,.19,.25)*pow(clouds,3.);
      vec2 sd=d.xy-sun.xy;
      float a=atan(sd.y,sd.x);
      float flare=.65+.35*noise2(vec2(a*15.,radius*30.-time*.18));
      dusk+=vec3(1.,.57,.25)*exp(-radius*25.)*1.25*flare;
      dusk+=vec3(1.,.82,.52)*exp(-abs(radius-.018)*510.)*1.7;
      float disc=length(sd-vec2(.056*(1.-night),0.));
      dusk=mix(dusk,vec3(.035,.018,.057),1.-smoothstep(.015,.0175,disc));
      c=mix(c,dusk,night);
      // Being above the roof reveals the leading edge of the storm and the aurora.
      float veil=fbm(vec2(uv.x*3.7-time*.039,uv.y*9.2)+clouds*.91);
      float wave=.228+.035*sin(uv.x*9.73+time*.16)+.019*sin(uv.x*24.-time*.41);
      float curtain=exp(-abs(d.y-wave)*13.)*smoothstep(.12,.22,d.y);
      c+=mix(vec3(.29,.049,.43),vec3(.04,.58,.53),veil)*night*curtain*(.22+.84*noise2(vec2(uv.x*195.+time*.38,d.y*4.)));
      vec3 rain=mix(vec3(.021,.064,.134),vec3(.28,.395,.52),veil)+.091*clouds;
      c=mix(c,rain,storm*(.32+.52*smoothstep(.025,.38,d.y)));
      c+=bolt*vec3(.43,.63,.81)*(.23+veil);
      gl_FragColor=sRGBTransferEOTF(vec4(max(c,vec3(0.)),1.));
      #include <colorspace_fragment>

    }`
  }))
  sky.renderOrder=-20
  const planet=group(p,18.5,40,-195)
  planet.rotation.z=.32
  const gas=mesh(planet,new T.SphereGeometry(20.2,96,64),new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 n;void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noise+`
    uniform float night,storm,bolt; varying vec3 n;void main(){
      vec3 N=normalize(n);
      float e=pow(1.-abs(N.z),2.);
      float light=max(0.,dot(N,normalize(vec3(-.93,.15,-.32))));
      float f=fbm(N.xy*vec2(4.,63.)+1.8*fbm(N.xy*8.));
      vec3 c=mix(vec3(.76,.386,.294),vec3(.99,.69,.39),light);
      c+=.075*(f-.5)+vec3(.38,.26,.093)*e*(.13+light);
      c=mix(c,vec3(1.,.643,.408),.53*(1.-smoothstep(-1.,.5,N.y)));
      c=mix(c,vec3(.115,.16,.29)+vec3(.33,.16,.12)*(f+light)+vec3(.59,.48,.26)*e*(.31+light),night);
      c=mix(c,vec3(.16,.23,.34)+.08*f,storm*.66)+bolt*.18;
      gl_FragColor=sRGBTransferEOTF(vec4(max(c,vec3(0.)),1.));
      #include <colorspace_fragment>

    }`
  }))
  gas.renderOrder=-10
  const rings=mesh(planet,new T.RingGeometry(25,42,180),new T.ShaderMaterial({uniforms,
    side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 plane;void main(){plane=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 plane;void main(){
      float d=length(plane);
      float intensity=.23+.1*cos(d*3.)+.068*sin(d*14.)+.036*sin(28.*d);
      if(d>33.5&&d<35.)intensity*=.09;
      gl_FragColor=vec4(1.,.83,.54,intensity);
    }`
  }))
  rings.rotation.x=1.57
}

const vert=`
varying vec2 tex;
varying vec3 point;
varying vec3 vn;
varying float occ,sunVis,blink;
uniform float time,reaction,guide,cheer,scan;
uniform vec3 clatter;
uniform vec3 attentionPoint;
varying vec2 lens;
#ifdef CAST
attribute vec2 _cast;
attribute vec3 hinge;
attribute vec3 seat;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
#endif
void main(){
  vec3 pos=position,dir=normal;
  lens=guide>.5&&pos.z>-4.023?vec2(abs(pos.x)-.094,pos.y-1.933):vec2(1.);
  blink=1.;
  sunVis=color.g;
  #ifdef CAST
  float actor=_cast.x;
  float joint=_cast.y;
  if(joint>.5){
    float response=reaction*(actor>=7. && actor<=9. ? .50 : 1.);float ph=actor*13.21;
    float t=time*(.85+.04*actor)+ph;
    float lag=.076*abs(seat.x*.31-clatter.x)+.047*mod(actor,3.);
    float heard=max(0.,clatter.y-lag);
    float startle=clatter.z*smoothstep(.0,.14,heard)*(1.-smoothstep(.17,.96,heard));
    response=max(response,startle*.81);
    float breath=.009*sin(t*2.08)+.004*cos(t*3.23);
    float answer=cheer*(.85+.15*sin(ph));
    float speak=smoothstep(.79,1.,sin(t*.49+ph))*(1.-reaction);
    // Nearest patrons follow the player's hands. Actors catch up in
    // different phases so the room does not turn to look in unison.
    float gaze=attentionPoint.z*(.36+.64*smoothstep(.08,.9,sign(seat.x)*attentionPoint.x))*(.67+.25*sin(ph+t*.82));
    float nod=gaze*(.17*attentionPoint.y-.047)+sin(t*2.3)*.042+response*.12+.068*answer*sin(8.*t)+speak*.063*sin(t*6.);
    vec3 offset=pos-hinge;
    if(abs(joint-2.)<.5||joint>4.5){
      vec3 guest=(modelMatrix*vec4(hinge,1.)).xyz;
      vec3 toEye=cameraPosition-guest;
      float attention=scan*(1.-smoothstep(1.4,3.24,length(toEye)));
      float turnToGuest=clamp(toEye.z*.75,-.57,.57)*sign(guest.x);
      mat2 yaw=turn(.38*startle*(clatter.x-sign(seat.x)*.54)+attention*turnToGuest+gaze*(.19*attentionPoint.x-.37*sign(seat.x))+.21*sin(t*.69)+.076*cos(t*1.53)-sign(seat.x)*(.34*response+.51*answer)+.098*speak);
      mat2 pitch=turn(nod);
      offset.yz=pitch*offset.yz;dir.yz=pitch*dir.yz;
      offset.xz=yaw*offset.xz;dir.xz=yaw*dir.xz;
      if(joint>4.5)blink=smoothstep(.0,.045,abs(fract(.21*t)-.6));
    }else if(joint>2.5){
      float gesture=joint<3.5?.44*speak:.51*answer*(1.+.24*sin(t*5.7));
      gesture+=startle*(joint<3.5?.28:.63);
      gesture+=.34*gaze*smoothstep(.1,.8,sin(t*1.13))+.39*response;
      mat2 lift=turn(sin(t*2.)*.09+.08*response+.16*gesture);
      mat2 reach=turn(sign(seat.x)*gesture);
      offset.xy=reach*offset.xy;dir.xy=reach*dir.xy;
      offset.yz=lift*offset.yz;dir.yz=lift*dir.yz;
    }
    pos=offset+hinge;
    float dy=max(pos.y-seat.y,0.);
    pos.y+=smoothstep(.02,.60,dy)*(breath-.066*response);
    pos.z+=dy*(sin(.8*t)*.016+.035*response);
  }
  #endif
  point=(modelMatrix*vec4(pos,1.)).xyz;
  vn=normalize(mat3(modelMatrix)*dir);
  tex=uv;
  occ=color.r;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`
const frag=`
varying vec2 tex;
varying vec3 point;
varying vec3 vn;
varying float occ,sunVis,blink;
uniform vec3 albedo;
uniform sampler2D imageMap;
uniform float metallic,emit,city,stone,floorMat,glass,fabric,rail;
uniform float time,night,reaction,guide,train,beacon,guidePower,storm,bolt,shift,network;
uniform float shutter,scan,signalBeat;
uniform vec3 transfer;
uniform vec3 attentionPoint;
uniform vec3 cone;
varying vec2 lens;
uniform vec3 guidePos,saberPos,pendant[2],fire[2];
uniform vec3 spark;
uniform vec3 tint;
vec3 lamp(vec3 pos,vec3 p,vec3 norm,vec3 look,float shine,vec3 hue){
  vec3 l=pos-p;
  float fall=1./(.38+dot(l,l));
  vec3 L=normalize(l);
  float N=max(dot(L,norm),0.);
  float h=max(dot(reflect(-L,norm),look),.0);
  return hue*fall*(.095+.94*N+shine*pow(h,32.)*1.56);
}
void main(){
  vec3 n=normalize(vn),view=normalize(cameraPosition-point);
  if(dot(n,view)<0.)n=-n;
  vec3 p=point+vec3(0.,1.7,-2.25-shift);
  vec3 al=albedo;
  vec3 q=texture2D(imageMap,tex).rgb;
  float g=(q.r+q.g)*.5;
  vec3 detail=mix(.39+q*1.64,.41+q*vec3(.74,.96,1.1),stone);
  vec3 s=normalize(vec3(-.171,.083,-1.));
  float distanceToEye=length(point-cameraPosition);
  float dSun=length(-view-s);
  float ao=mix(.10,1.,occ);
  vec3 hdr=al*detail;
  // Perturb the surface using the gradient in its tangent plane.
  vec3 dx=dFdx(point),dy=dFdy(point),r1=cross(dy,n),r2=cross(n,dx);
  float det=dot(dx,r1);
  float bump=mix(.0028,.024,stone);
  n=normalize(n-sign(det)*bump*(dFdx(g)*r1+dFdy(g)*r2)/max(.0000001,abs(det)));
  float shine=(.16+metallic*.86)*clamp(1.47-g,.52,1.29);
  vec3 c;
  if(city>.5){
    float dirt=max(.65,detail.g);
    float nl=max(0.,dot(n,s));
    vec3 irradiance=vec3(.41,.36,.4)+.095*n.y+vec3(.73,.67,.48)*nl;
    c=(al*irradiance*dirt+vec3(.1,.049,.068))*(.51+.49*ao);
    c*=.74+.26*sunVis;
    c=mix(c,c*vec3(.22,.36,.59)+vec3(.043,.075,.147)*(.78+.36*n.y)*ao,night);
    if(train>.5)c+=vec3(.082,.054,.016)+.087*al;
    if(emit>.5)c=al*(1.31+.26*night+.08*cos(1.8*time+9.*p.z));
    if(train>.5&&emit>.5){
      float rx=p.x-rail;
      float pane=fract(rx*3.45);
      float shade=.13*cos(floor(rx*3.45)*4.1);
      if(p.y>.872&&p.y<1.08){
        float head=length(vec2((pane-.52)*.29,p.y-.947));
        shade-=.32*(1.-smoothstep(.034,.056,head))*(.66+.34*sin(rx*2.));
      }
      c*=vec3(.78,.66,.51)*(.79+shade+.16*n.y);
      c+=signalBeat*vec3(.32,1.1,.87)*smoothstep(-.45,.78,rx);
    }
    if(transfer.z>.0&&abs(p.z+23.6)<1.05){
      float distanceToCar=abs(p.x-rail-transfer.y);
      float age=transfer.x-.34;
      float fade=smoothstep(-.05,.14,age)*(1.-smoothstep(.56,1.24,age));
      float front=abs(distanceToCar-age*6.);
      vec3 relay=mix(vec3(1.,.47,.13),vec3(.07,.91,1.),smoothstep(.14,.27,network));
      float flash=exp(-front*3.8)+.5*exp(-distanceToCar*1.74);
      float strength=train>.5?.21+emit*.87:exp(-abs(p.y-.32)*7.);
      c+=relay*transfer.z*flash*fade*strength;
    }
    float mist=1.-exp(-.010*max(0.,distanceToEye-9.)-.029*max(0.,-p.y));
    c=mix(c,mix(vec3(.986,.564,.335),vec3(.19,.195,.346),night),mist*(1.-emit*.57));
    if(emit>.5&&train<.5){
      float phase=fract(sin(floor(p.x*.74)*13.65+floor(p.y*1.34)*7.67+floor(p.z*.76))*272.373);
      c*=mix(.22+phase*.27,1.,smoothstep(phase-.11,phase+.04,.63+.36*network-.27*storm));
    }
    c=mix(c,c*vec3(.58,.76,.98)+vec3(.024,.08,.13)*mist,storm*(1.-.84*emit));
    c+=storm*vec3(.054,.141,.168)*pow(max(n.y,0.),3.);
    c+=vec3(.24,.46,.72)*bolt*(.23+.77*max(0.,n.y));
    if(abs(p.z+23.6)<.9&&p.y<.57&&p.y>.04)c+=vec3(.045,.57,.76)*network*exp(-18.*abs(p.y-.346))*(.61+.37*cos(3.25*p.x-5.*time));
    c+=beacon*vec3(.32,.72,1.)*exp(-.6*length(vec3(p.x-4.,.46*(p.y-1.5),p.z+31.)));
    c+=vec3(.55,.31,.11)*exp(-dSun*7.4)*(1.-night*.93);
  }else{
    float side=sign(p.x);
    float sideDist=abs(p.x);
    vec3 warm=vec3(1.,.56,.235),cold=vec3(.12,.82,1.);
    vec3 lum=vec3(.22,.22,.253)*(.89+.14*n.y);
    float lightPath=1.-smoothstep(2.7,3.62,abs(p.x-.17*(10.2+p.z)));
    lightPath*=1.-smoothstep(3.65,4.84,p.y+.09*(10.2+p.z));
    lightPath*=(1.-.91*night)*(.24+.76*sunVis);
    warm*=.984+.022*cos(7.*time)+.022*sin(11.13*time+.5*p.y);
    lum=mix(lum,vec3(.108,.164,.289)+.036*n.y,night);
    cold*=1.+1.12*night;
    warm=mix(warm,vec3(.85,.38,.21),night*.88);
    float sunlit=max(dot(n,s),.0);
    float glint=pow(max(dot(view,reflect(-s,n)),.0),54.);
    lum+=vec3(1.,.65,.36)*lightPath*(sunlit+.29+shine*glint*1.7);
    lum+=lamp(vec3(side*3.74,3.4,-7.45),p,n,view,shine,warm)*1.7;
    lum+=lamp(vec3(side*3.65,3.07,-5.45),p,n,view,shine,warm)*1.28;
    lum+=lamp(vec3(side*3.6,2.76,2.4),p,n,view,shine,warm)*1.71;
    lum+=lamp(vec3(side*4.87,1.71,clamp(p.z,-8.5,-1.1)),p,n,view,shine,warm)*.79;
    lum+=lamp(vec3(side*6.31,2.56,clamp(p.z,-8.55,-1.2)),p,n,view,shine,cold)*.64;
    lum+=lamp(vec3(side*4.76,1.37,2.34),p,n,view,shine,warm)*.93;
    lum+=lamp(vec3(0.,2.45,3.85),p,n,view,shine,vec3(1.,.52,.32))*2.;
    lum+=vec3(.36,.61,.93)*bolt*(.146+.84*lightPath);
    lum+=lamp(spark,point,n,view,.55,tint);
    lum+=lamp(pendant[0],point,n,view,shine,fire[0])+lamp(pendant[1],point,n,view,shine,fire[1]);
    lum+=lamp(guidePos,point,n,view,shine,vec3(.018,.23,.27))*.77;
    lum+=lamp(saberPos,point,n,view,shine,vec3(.028,.64,.79));
    lum+=reaction*vec3(.05,.17,.22)*max(n.z,.0);
    if(guide>.5){
      lum+=vec3(.12,.26,.35)*storm;
      lum+=vec3(.59,.52,.49)*max(0.,dot(n,normalize(vec3(-.54,.58,.73))))+.22;
      lum+=vec3(.09,.43,.57)*max(0.,n.x);
    }
    float rim=pow(1.-clamp(dot(view,n),0.,1.),3.);
    c=hdr*lum*(.33+.67*ao);
    c+=shine*warm*ao*rim*.13;
    // Reflected arch and opposing copper lamp rows. A patina-dependent
    // lobe and a sharper machining glint share the same perturbed normal.
    if(metallic>.12||glass>.5){
      vec3 r=reflect(-view,n);
      float slope=clamp(.18+g*.59,.19,.81);
      float arch=1.-smoothstep(.48-slope*.36,.54+slope*.18,length(r.xy*vec2(.88,1.43)-vec2(.0,.09)));
      float facing=smoothstep(.17,.78,-r.z);
      float edge=pow(1.-clamp(dot(n,view),0.,1.),4.);
      vec3 window=mix(vec3(1.,.58,.27),vec3(.19,.45,.98),night)*arch*facing;
      float coil=pow(max(0.,cos(r.x*7.+r.z*2.)),48.)*smoothstep(.1,.5,r.y);
      float strip=exp(-abs(abs(r.x)-.85)*18.)*(1.-smoothstep(.18,.55,abs(r.y-.25)));
      vec3 reflection=window+.57*coil*warm+strip*(.49*warm+.17*cold);
      c+=reflection*ao*(.21+.39*edge)*shine*(.72+.28*sunVis);
      c+=mix(warm,cold,night)*.061*edge*ao;
    }
    if(stone>.5){
      float chalk=smoothstep(.34,.83,g)*smoothstep(.08,.93,n.y);
      c+=chalk*ao*mix(vec3(.079,.048,.021),vec3(.013,.027,.052),night);
      c*=.88+.12*smoothstep(.12,.66,occ);
    }
    if(fabric>.5){
      float thread=.76+.24*texture2D(imageMap,tex*5.3).r;
      c*=thread*vec3(1.1,.98,.94);
      c+=vec3(.16,.105,.084)*rim*ao;
    }
    if(sideDist>3.28&&sideDist<4.86&&p.z<0.&&p.y<2.3&&emit<.5){
      float edge=max(0.,dot(n,normalize(vec3(-side*.75,.31,-.77))));
      c+=mix(vec3(.43,.218,.086),vec3(.034,.13,.26),night)*edge*(.11+rim)*ao;
    }
    if(glass>.5&&sideDist>4.4&&p.y>1.04&&p.z<-.4){
      vec3 refl=reflect(-view,n);
      float strip=pow(max(0.,cos(refl.x*9.+refl.z*3.)),38.);
      float through=1.-abs(dot(view,n));
      c+=strip*vec3(.43,.39,.31)+vec3(.1,.19,.2)*through;
      float seed=floor((-p.z-.76)/.174)+7.*floor(p.y*1.43)+23.*side;
      vec3 glassTint=mix(vec3(.83,.27,.081),vec3(.042,.51,.47),smoothstep(-.49,.61,sin(seed*4.19)));
      c+=glassTint*(.33+rim)*ao;
      c+=vec3(.22,.28,.31)*pow(max(0.,cos(refl.y*6.3)),68.);
      if(sideDist>6.54)c*=.85+.22*sin(seed*12.36);
    }
    if(sideDist>6.53&&p.y>1.05&&p.y<3.2&&p.z<-.75){
      float highlights=exp(-22.*abs(fract((p.y-1.1)/.67)-.08));
      c+=vec3(.49,.196,.054)*highlights;
    }
    if(sideDist>4.3&&p.z<-.85&&p.y<1.1)c+=vec3(.74,.27,.064)*exp(-7.*abs(p.y-.94));
    if(floorMat>.5){
      vec3 refl=reflect(-view,n);
      float film=clamp(1.35-2.*g,.03,.71);
      vec3 atLamp=p+refl*(3.36/max(.06,refl.y));
      vec2 delta=vec2(abs(atLamp.x)-3.68,min(abs(atLamp.z+5.45),abs(atLamp.z+7.45)));
      c+=warm*.49*film*exp(-dot(delta,delta)*.94);
      c+=cold*.13*film*exp(-abs(abs(atLamp.x)-6.68)*1.18);
      c+=vec3(.02,.14,.19)*network*exp(-abs(sideDist-1.88)*13.)*(.44+.32*sin(p.z*3.5+time*3.));
      float water=cos(p.x*7.+2.4*q.r+time*.77)*sin(p.z*7.7+time*.57+q.g*2.);
      float caustic=pow(1.-abs(water),9.);
      c+=vec3(.078,.16,.235)*storm*film*(.41+.34*cos(7.*p.z+q.g*2.)+.44*caustic);
      float puddle=smoothstep(.16,.54,film)*storm;
      c*=1.-.13*puddle;
      c+=puddle*vec3(.034,.15,.247)*exp(-abs(sideDist-3.4+.28*water)*2.8);
      float lane=exp(-abs(view.x-.17+(g-.32)*.4)*16.);
      c+=vec3(1.,.57,.225)*lane*lightPath*(.48+g)*.48;
      c+=vec3(.88,.45,.14)*exp(-abs(sideDist-3.6)*2.)*g*.52;
      float row=clamp(round((-p.z-1.5)/1.35),0.,5.);
      vec2 st=vec2(sideDist-3.91,p.z+1.5+1.35*row);
      float shadow=1.-.76*exp(-dot(st,st)*4.);
      vec2 toe=abs(st)-.194;
      shadow*=1.-.94*exp(-dot(toe,toe)*142.);
      vec2 rear=vec2(sideDist-4.763,p.z-2.342);
      shadow*=1.-.93*exp(-dot(rear,rear)*1.42);
      shadow*=1.-.78*smoothstep(3.82,4.68,sideDist)*smoothstep(-.31,.12,-p.z);
      float along=clamp((p.z+1.5)+1.35*floor((-p.z+1.15)/1.35),0.,2.65);
      float reach=sideDist-3.91-side*.17*along;
      shadow*=1.-.32*exp(-reach*reach*16.)*(1.-night);
      c*=shadow;
    }
    if(scan>.01){
      vec3 aim=normalize(cone);
      float a=length(view+aim);
      float spot=1.-smoothstep(.069,.237,a);
      float outer=exp(-abs(a-.184)*117.);
      float fresnel=pow(max(.0,dot(n,view)),14.);
      float fall=1./(.38+distanceToEye*distanceToEye*.12);
      float beam=(.21+.79*max(.0,dot(n,view))+.55*shine*fresnel)*fall;
      c+=scan*vec3(.69,.91,1.)*(.048+spot+.14*outer)*(.13+hdr)*beam;
      c+=scan*vec3(.03,.106,.125)*spot*(1.-exp(-distanceToEye*.43));
    }
    if(emit>.5)c=(al*1.25+.06)*blink;
    if(guide>.5){
      c+=rim*vec3(.22,.14,.11);
      if(emit<.5)c=c/(1.+max(c-.72,vec3(0.))*.72);
      else c*=guidePower;
      if(length(lens)<.066){
        float edge=abs(lens.y)-.067*shutter;
        float weight=attentionPoint.z*guidePower;
        vec2 glint=lens-vec2(sign(point.x-guidePos.x)*attentionPoint.x*.014,attentionPoint.y*.018)-vec2(-.008,.006);
        c+=weight*vec3(.47,.85,.91)*exp(-dot(glint,glint)*9300.);
        vec3 shell=vec3(.27,.19,.12)+vec3(.37,.26,.11)*exp(-abs(edge-.003)*375.);
        c=mix(c,shell,smoothstep(-.002,.002,edge));
      }
    }
    float fog=1.-exp(-.013*distanceToEye);
    c=mix(c,mix(vec3(.81,.36,.19),vec3(.055,.23,.38),night),fog*.47);
    c+=vec3(.52,.22,.11)*exp(-dSun*6.5)*(1.-.91*night)*clamp(distanceToEye*.09,0.,1.);
  }
  gl_FragColor=sRGBTransferEOTF(vec4(max(c,vec3(0.)),1.));
      #include <colorspace_fragment>

}`

export class Orun{
  root:T.Group
  ready:Promise<void>
  onModelProgress?:(loaded:number,total:number)=>void
  craft:T.Object3D[]=[]
  nim:T.Group
  train?:T.Object3D
  dispatch!:Dispatch
  link!:RailLink
  joints=new Map<string,T.Group>()
  jet:T.Sprite
  beaconFlare:T.Sprite
  board:ReturnType<typeof station>
  greeting=0
  readonly cone={value:new T.Vector3(0,0,-1)}
  readonly scan={value:0}
  readonly storm={value:0}
  readonly shift={value:0}
  readonly bolt={value:0}
  readonly network={value:0}
  readonly rail={value:0}
  readonly attentionPoint={value:new T.Vector3()}
  readonly signalBeat={value:0}
  readonly guidePower={value:1}
  readonly shutter={value:1}
  call?:ReturnType<typeof radio>
  readonly night={value:0}
  readonly reaction={value:0}
  readonly clatter={value:new T.Vector3(0,5,0)}
  readonly cheer={value:0}
  readonly pendant={value:[new T.Vector3(),new T.Vector3()]}
  readonly fire={value:[new T.Color(0),new T.Color(0)]}
  readonly beacon={value:0}
  readonly guidePos={value:new T.Vector3()}
  readonly saberPos={value:new T.Vector3(0,50,0)}
  readonly time={value:0}
  readonly spark={value:new T.Vector3()}
  readonly tint={value:new T.Color()}
  constructor(readonly scene:T.Scene){
    this.root=group(scene)
    this.root.position.set(0,-1.7,2.25)
    heavens(scene,this.night,this.time,this.storm,this.bolt)
    this.nim=group(this.root,0,1.76,-4.2)
    this.jet=glow(this.nim,0x36ffff,.52,0,-.195,0,.8)
    const signal=mesh(this.root,new T.CylinderGeometry(.09,.12,9,18,1,true),new T.ShaderMaterial({
      uniforms:{beacon:this.beacon,time:this.time},
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform float beacon,time;void main(){
        gl_FragColor=vec4(.27,.89,1.,beacon*(.64+.32*sin(v.y*58.-time*7.))*(1.-smoothstep(.19,.88,v.y)));}`,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide
    }),4,5.45,-31)
    this.beaconFlare=glow(this.root,0x57dfff,4.22,4,2.55,-30.77,0)
    signal.frustumCulled=false
    this.board=station(this.root)
    this.ready=this.load()
  }
  async load(){
    const [model,stucco]=await Promise.all([
      new GLTFLoader().loadAsync('./art/orun.glb',e=>this.onModelProgress?.(e.loaded,e.total)),
      new T.TextureLoader().loadAsync('./art/arcilla.png')
    ])
    stucco.wrapS=stucco.wrapT=T.MirroredRepeatWrapping
    stucco.anisotropy=4
    const cache=new Map<string,T.ShaderMaterial>()
    const cast=model.scene.getObjectByName('ORUN')!.userData.cast
    this.call=radio(this.scene,model.scene,cast)
    this.link=new RailLink(this.root)
    this.train=model.scene.getObjectByName('Train')
    for(const [name,x,y] of [['NimBody',0,1.76],['NimHead',0,1.87],['NimFinL',-.17,1.70],['NimFinR',.17,1.70]] as const){
      const node=model.scene.getObjectByName(name)!
      const pivot=group(this.nim,x,y-1.76,0)
      node.position.set(-x,-y,4.2)
      pivot.add(node)
      this.joints.set(name,pivot)
    }
    this.root.add(model.scene)
    this.root.traverse(o=>{
      if(/^Skiff/i.test(o.name)&&!/^Skiff/i.test(o.parent?.name??''))this.craft.push(o)
      if(!(o instanceof T.Mesh)||!o.material.isMeshStandardMaterial)return
      const m=o.material as T.MeshStandardMaterial
      const role=m.name
      let root:T.Object3D|null=o,isCity=false,guide=false,train=false
      while(root){
        if(/^(30_city|Skiff|Train)/i.test(root.name))isCity=true
        if(root===this.nim)guide=true
        if(root===this.train)train=true
        root=root.parent
      }
      const attr=o.geometry.getAttribute('_cast')
      if(attr){
        const h=new Float32Array(attr.count*3),s=new Float32Array(h.length)
        for(let i=0;i<attr.count;i++){
          const rig=cast[attr.getX(i)]
          if(!rig)continue
          const k=attr.getY(i)
          const [x,y,z]=k===3?rig.left:k===4?rig.right:rig.neck
          h.set([x,z,-y],3*i)
          s.set([rig.base[0],rig.base[2],-rig.base[1]],3*i)
        }
        o.geometry.setAttribute('hinge',new T.BufferAttribute(h,3))
        o.geometry.setAttribute('seat',new T.BufferAttribute(s,3))
      }
      const id=role+isCity+guide+train+!!attr
      if(!cache.has(id)){
        const stone=['clay','sand','ochre','plaster','distant','haze'].includes(role)
        const mat=new T.ShaderMaterial({
          defines:attr?{CAST:1}:{},
          vertexShader:vert,fragmentShader:frag,side:T.DoubleSide,vertexColors:true,
          uniforms:{clatter:this.clatter,transfer:this.link.transfer,attentionPoint:this.attentionPoint,signalBeat:this.signalBeat,scan:this.scan,cone:this.cone,fire:this.fire,pendant:this.pendant,cheer:this.cheer,network:this.network,storm:this.storm,bolt:this.bolt,shift:this.shift,rail:this.rail,fabric:{value:role==='leather'?1:0},night:this.night,reaction:this.reaction,guidePos:this.guidePos,saberPos:this.saberPos,
            shutter:this.shutter,beacon:this.beacon,guidePower:this.guidePower,guide:{value:+guide},train:{value:+train},albedo:{value:m.color.clone().convertLinearToSRGB()},imageMap:{value:stone?stucco:patina},
            metallic:{value:m.metalness},emit:{value:m.emissive.getHex()>0?1:0},city:{value:isCity?1:0},
            stone:{value:stone?1:0},floorMat:{value:role==='floor'?1:0},glass:{value:['bottle','teal'].includes(role)?1:0},time:this.time,spark:this.spark,tint:this.tint}
        })
        cache.set(id,mat)
      }
      o.material=cache.get(id)!
    })
    this.dispatch=new Dispatch(this.root)
    for(const s of [-1,1]){
      for(const [x,y,z] of [[3.74,7.45,3.53],[3.65,5.45,3.14],[3.6,-2.4,3.15]]){
        const flare=glow(this.root,0xff9228,2.3,s*x,z,-y+.30,.41)
        flare.renderOrder=2
      }
      for(let j=0;j<4;j++)glow(this.root,0xffa14f,1.85,s*4.39,1.08,-2.1-j*1.95,.23)
    }
  }
  update(t:number,light:T.PointLight,dt:number,game?:Game,tourNight=false,reduce=false){
    this.time.value=t
    this.clatter.value.y=reduce?5:this.clatter.value.y+dt
    if(!game)this.board(t,this.night.value)
    this.dispatch.update(game,t,reduce,this.night.value)
    const finished=game?.kind==='choice'&&game.state==='won'
    const fade=1-Math.exp(-dt*1.45)
    this.network.value=mix(this.network.value,game?.garden?.78:game?clamp((game.level+game.progress/game.trial[2])/17):.08,fade)
    const eclipse=game?.story&&game.level>=6?clamp(.61+.096*(game.level-6)):clamp(((game?.level??0)-2)/10)
    this.night.value=mix(this.night.value,game?.garden?(game.story?.37+.059*game.blossom:.87+.043*game.blossom):game?.aboard?(game.kind==='dock'&&game.state==='won'?0:[.19,.31,.76,1,.81][game.section]):game?finished?(game.ending===2?.052:game.ending?.75:.26):game.guard?.86+.14*Math.sin(game.wave*2):eclipse:Number(tourNight),fade)
    const sending=game?.kind==='aria'&&game.state==='won'
    const count=sending?(game.since-1.25)/.51:-1
    this.signalBeat.value=count>=0&&count<7?(reduce?.38:.26+.74*Math.sin(Math.PI*(count%1))**2):0
    this.reaction.value=Math.max(0,this.reaction.value-dt*.78)
    this.cheer.value=mix(this.cheer.value,(game?.state==='won'||this.greeting>0)&&!(game?.kind==='choice'&&game.ending===1)?1:0,1-Math.exp(-dt*3.48))
    this.beacon.value=mix(this.beacon.value,finished&&game.ending!==0?1:0,fade)
    this.beaconFlare.material.opacity=this.beacon.value*(.95+.24*Math.sin(t*7))
    const nim=this.nim
    nim.visible=!!game&&!game.aboard
    this.call?.(game,reduce)
    const syllable=game?.speaking==='Nim'?game.articulation:0
    const talking=game?.speaking==='Nim'||game?.state==='intro'&&game.speaker==='Nim'
    const depleted=game?.boss&&game.state==='won'
    const asleep=depleted||game?.kind==='choice'&&(!finished||game.ending===1)
    this.guidePower.value=asleep?.08:game?.boss&&game.kind==='core'?clamp(1-(game.progress-9+game.strain+game.hold)*.23,.08):talking?.93+.73*syllable:1.
    this.greeting=Math.max(0,this.greeting-dt)
    const happy=(game?.state==='won'||this.greeting>0)&&!asleep
    const m=reduce?.21:1
    const wave=Math.sin(t*2.42)*m
    const side=game?.kind==='choice'?-1:1
    const focus=talking&&!game?.boss||finished&&happy
    const velocity=1-Math.exp(-dt*(depleted?1.48:3.9))
    const n=nim.position
    if(nim.userData.shift!==this.shift.value){
      n.z+=Number(nim.userData.shift||0)-this.shift.value
      nim.userData.shift=this.shift.value
    }
    n.x=mix(n.x,side*(focus?1.15:depleted?1.36:game?.boss?1.51:game?.garden?2.39:game?.exterior?1.94:game?.dispatch?1.72:2.37)+.073*Math.cos(t*1.5)*m,velocity)
    n.y=mix(n.y,(depleted?1.38:asleep?1.8:focus?1.94:game?.boss?3.018:game?.garden?2.56:game?.dispatch?2.58:2.1)+wave*.068+(happy?.092:0),velocity)
    n.z=mix(n.z,(focus?-2.86:-4.29)-this.shift.value,velocity)
    nim.rotation.set((asleep?.31:.034*wave)-.16*this.reaction.value+.14*Math.sin(this.greeting*Math.PI*4)*this.greeting,-side*(focus?.31:.58)+.073*wave,asleep?-.27:.081*wave)
    const head=this.joints.get('NimHead')!.rotation
    const subject=game?.garden?game.kind==='flight'?game.grove.moth:game.grove.point:game?.bonus??game?.targets.find(o=>o.hot)
    const blink=clamp(Math.abs((t+.29*Math.sin(.67*t))%4.72-3.32)*11-.16)
    this.shutter.value=asleep?.07:reduce?1:Math.min(blink,clamp(1.38-this.reaction.value))
    const track=subject&&!asleep&&game?.state==='live'
    head.y=mix(head.y,(asleep?0:talking?.184*Math.sin(3*t):track?subject.x*.39-.21:.141*Math.sin(t*1.34)+.044*Math.sin(7*t))*m,velocity*1.6)
    head.x=mix(head.x,(track?.13-subject.y*.23:talking?.054*Math.cos(4.1*t)+.18*syllable:0)*m,velocity*1.6)
    const attention=this.attentionPoint.value
    if(!talking&&!asleep&&!track){
      head.y+=attention.z*(attention.x-.54)*.22*velocity*m
      head.x-=attention.z*attention.y*.12*velocity*m
    }
    const flap=asleep?-.26:.14*syllable*m+(happy?.285*Math.sin(12*t):.15*wave+.07*Math.cos(4.8*t))
    const waveBack=Math.sin(this.greeting*17)*this.greeting*.38*m
    this.joints.get('NimFinL')!.rotation.z=-flap-waveBack
    this.joints.get('NimFinR')!.rotation.z=flap-.083*attention.x*attention.z*m
    this.jet.material.opacity=asleep?.04:.71+.15*Math.sin(t*18)
    if(nim.visible)this.guidePos.value.copy(n).add(this.root.position)
    else this.guidePos.value.set(0,50,0)
    if(this.train){
      this.train.visible=!game?.guard
      this.train.position.x=trainOffset(game)
      this.train.position.y=finished&&!reduce?.003*(1+Math.sin(t*12.7)):0
    }
    this.rail.value=this.train?.visible?this.train.position.x:90
    this.link.update(game,dt,t,reduce,this.rail.value)
    this.spark.value.copy(light.position)
    this.tint.value.copy(light.color).multiplyScalar(light.intensity)
    this.craft.forEach((c,i)=>{
      c.position.x=.19*Math.sin(t*.31+i*2.72)
      c.position.y=.045*Math.sin(t*.67+i)
    })
  }
}
