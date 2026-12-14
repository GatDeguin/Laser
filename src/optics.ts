import * as T from 'three'

// Linear light resolved into sRGB. The optical pass only samples highlights
// at quarter resolution, keeping small text and hands sharp.
const vs=`varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
function pass(source:string,uniforms:Record<string,T.IUniform>){
  return new T.ShaderMaterial({uniforms,vertexShader:vs,depthTest:false,depthWrite:false,
    fragmentShader:'varying vec2 uv0;uniform sampler2D picture;uniform vec2 stride;\n'+source})
}
const filter=`
  void main(){
    vec4 light=texture2D(picture,uv0)*.227027;
    for(int i=1;i<5;i++){
      vec2 offset=stride*float(i);
      float w= i==1?.1945946:i==2?.1216216:i==3?.054054:.016216;
      light+=w*(texture2D(picture,uv0+offset)+texture2D(picture,uv0-offset));
    }
    gl_FragColor=light;
  }`
export class Optics{
  frame=new T.WebGLRenderTarget(1,1,{samples:4,colorSpace:T.SRGBColorSpace})
  inverse={value:new T.Matrix4()}
  project={value:new T.Matrix4()}
  table={value:0}
  occluders={value:[new T.Vector3(),new T.Vector3()]}
  eye={value:new T.Vector3()}
  constructor(){
    const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
    depth.minFilter=depth.magFilter=T.NearestFilter
    this.frame.depthTexture=depth
    this.final.uniforms.depthMap.value=depth
    this.pre.uniforms.depthMap.value=depth
  }
  bright=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  haze=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  pixel={value:new T.Vector2()}
  step={value:new T.Vector2()}
  flash={value:0}
  focusPlane={value:0}
  ripple={value:0}
  surface={value:0}
  origin={value:new T.Vector2()}
  strength={value:1}
  sun={value:new T.Vector2()}
  pre=pass(`
    uniform sampler2D depthMap;
    uniform mat4 unproject;
    vec4 pick(vec2 uv){
      vec3 c=texture2D(picture,uv).rgb;
      float brightest=max(max(c.r,c.g),c.b);
      vec4 p=unproject*vec4(2.*uv-1.,texture2D(depthMap,uv).r*2.-1.,1.);
      // Store a soft visibility mask in the spare alpha channel. Only sky
      // and distant haze can feed the shaft, never a glowing glove.
      float sky=smoothstep(17.,56.,-p.z/p.w)*smoothstep(.33,.86,c.r);
      return vec4(c*smoothstep(.56,1.,brightest)*(.4+.6*dot(c,vec3(.22,.65,.13))),sky);
    }
    void main(){
      vec2 d=stride;
      gl_FragColor=.25*(pick(uv0+d)+pick(uv0-d)+pick(uv0+vec2(-d.x,d.y))+pick(uv0+vec2(d.x,-d.y)));
    }`,{picture:{value:this.frame.texture},depthMap:{value:null},unproject:this.inverse,stride:this.pixel})
  blur=pass(filter,{picture:{value:this.bright.texture},stride:this.step})
  final=pass(`
    uniform sampler2D highlights;
    uniform sampler2D depthMap;
    uniform mat4 unproject;
    vec3 viewAt(vec2 uv){
      vec4 p=unproject*vec4(2.*uv-1.,texture2D(depthMap,uv).r*2.-1.,1.);
      return p.xyz/p.w;
    }
    uniform mat4 project;
    uniform vec3 keyDirection;
    // Contact shadow in front of the primary shadow map, including the
    // glove joints. Validate the receiver depth for every sample.
    float penumbra(vec2 uv,vec3 p,vec3 normal){
      if(-p.z>5.25||dot(normal,keyDirection)<.046)return 0.;
      vec3 start=p+normal*.0038;
      float darkness=.0;
      for(int i=1;i<=7;i++){
        float t=float(i)/7.;
        vec3 r=start+keyDirection*(.015+.22*t*t);
        vec4 q=project*vec4(r,1.);
        vec2 st=.5+.5*q.xy/q.w;
        if(any(lessThan(st,vec2(.002)))||any(greaterThan(st,vec2(.998))))break;
        float dist=viewAt(st).z-r.z;
        float block=smoothstep(.005,.014,dist)*(1.-smoothstep(.037,.09,dist));
        darkness=max(darkness,block*(1.-.81*t));
      }
      return darkness*.31;
    }
    // Local occlusion in view space, also valid for the asymmetric TV frustum.
    float contact(vec2 uv){
      vec3 p=viewAt(uv);
      vec3 raw=cross(dFdx(p),dFdy(p));
      float m=dot(raw,raw);
      if(-p.z>28.||m<1.e-14)return 1.;
      vec3 normal=raw*inversesqrt(m);
      vec2 dir=vec2(.934,.358);
      float radius=clamp(-p.z*.046,.105,.54);
      float width=clamp(radius/(max(.05,-p.z)*stride.y*.89),4.,32.);
      float occ=0.;
      for(int i=0;i<12;i++){
        float t=(float(i)+1.)/12.;
        vec3 d=viewAt(uv+dir*stride*(1.2+width*t*t))-p;
        float lengthD=max(.001,length(d));
        float visible=max(.0,dot(normal,d)/lengthD-.135);
        occ+=visible*(1.-smoothstep(0.,radius,lengthD));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      return 1.-min(.55,occ*.132+penumbra(uv,p,normal));
    }
    uniform vec3 eye;
    uniform float table;
    uniform vec3 occluders[2];
    // March in projected space, reconstructing ray depth by reciprocal
    // interpolation. Reject foreground hits and fade incomplete reflections.
    vec3 brass(vec2 uv,vec3 rgb){
      vec3 p=viewAt(uv);
      vec3 world=p+eye;
      float r=length(world.xz+vec2(0.,.58));
      if(abs(world.y+.885)>.008||r>2.175||r<.247)return rgb;
      // Soft penumbrae on the brass from the two gloved hands. The
      // overhead bounce is shorter and softer than the sunset shadow.
      for(int i=0;i<2;i++){
        vec3 hand=occluders[i];
        float h=max(.02,hand.y-world.y);
        vec2 under=world.xz-hand.xz;
        vec2 silhouette=under-vec2(.28,.74)*h;
        float reach=.032+.093*h;
        float penumbra=exp(-dot(silhouette,silhouette*vec2(1.6,.8))/reach);
        float ambient=exp(-dot(under,under)/(.031+h*.11));
        rgb*=1.-(.31*ambient+.26*penumbra)/(1.+h*1.8);
      }
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      vec3 ray=reflect(normalize(p),vec3(0.,1.,0.));
      vec3 to=p+ray*12.;
      vec4 q=project*vec4(to,1.);
      vec2 end=q.xy/q.w*.5+.5;
      vec2 d=end-uv;
      vec3 bounced=rgb;
      float coverage=0.;
      float last=.0;
      for(int i=1;i<=29;i++){
        float t=(float(i)-grain*.67)/29.;
        float f=t*(.42+.58*t);
        vec2 hit=uv+d*f;
        if(hit.y>=.996||hit.x<.004||hit.x>.996)break;
        float z=1./mix(1./p.z,1./to.z,f);
        float delta=viewAt(hit).z-z;
        if(delta>.0&&last<=.0&&delta<.135-1.14*z*f*.12){
          vec2 where=mix(hit-d*(.42+1.16*t)/29.,hit,clamp(-last/max(.0001,delta-last),0.,1.));
          vec2 edge=min(where,1.-where);
          float mask=smoothstep(0.,.06,min(edge.x,edge.y))*(1.-smoothstep(.51,1.,f));
          vec2 spread=stride*(.91+4.2*f);
          bounced=.4*texture2D(picture,where).rgb+.15*(
              texture2D(picture,where+spread).rgb+texture2D(picture,where-spread).rgb+
              texture2D(picture,where+vec2(-spread.x,spread.y)).rgb+
              texture2D(picture,where+vec2(spread.x,-spread.y)).rgb);
          coverage=mask;
          break;
        }
        last=delta;
      }
      float fresnel=pow(1.-abs(ray.y),3.);
      return mix(rgb,bounced*vec3(.79,.72,.64),coverage*(.145+fresnel*.49));
    }
    uniform vec2 sun;
    uniform float flash,strength,ripple,surface,focusPlane;
    // Resolve an aperture only outside the subject's depth band. Exclude
    // foreground surfaces from the far blur to keep silhouettes clean.
    vec3 lens(vec2 uv,vec3 center){
      float z=max(.06,-viewAt(uv).z);
      float coc=smoothstep(.22,.89,abs(1.-focusPlane/z));
      if(coc<.04)return center;
      float radius=coc*clamp(.0038/stride.y,1.3,6.);
      vec2 disk=vec2(1.,0.);
      float total=1.;
      vec3 result=center;
      for(int i=0;i<11;i++){
        disk=mat2(-.73737,.67549,-.67549,-.73737)*disk;
        vec2 st=uv+disk*stride*radius*sqrt((float(i)+.5)/11.);
        float w=smoothstep(.21,.52,abs(1.-focusPlane/max(.06,-viewAt(st).z)));
        vec3 c=texture2D(picture,st).rgb;
        w*=1.+dot(c,vec3(.28,.59,.13));
        result+=c*w;
        total+=w;
      }
      return result/total;
    }
    uniform vec2 origin;
    void main(){
      vec2 away=uv0-origin;
      float radius=length(away*vec2(stride.y/stride.x,1.));
      float bump=exp(-44.*abs(radius-.85*(1.-ripple)))*ripple;
      vec2 coord=uv0-away*bump*.042;
      vec3 scene=texture2D(picture,coord).rgb;
      if(focusPlane>0.)scene=lens(coord,scene);
      float shade=contact(coord);
      if(table>.5&&coord.y<.46)scene=brass(coord,scene);
      scene*=mix(shade,1.,smoothstep(.26,.76,max(scene.r,max(scene.g,scene.b))));
      if(bump>.01)scene.b=texture2D(picture,coord+away*bump*.013).b;
      vec3 halo=texture2D(highlights,uv0).rgb;
      vec2 v=sun-uv0;
      float rays=0.;
      float lensRadius=length(v*vec2(stride.y/stride.x,1.));
      if(strength>.01&&lensRadius<.824){
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        float air=smoothstep(.97,8.1,-viewAt(uv0).z);
        float flux=0.;
        for(int i=0;i<16;i++){
          float f=(float(i)+grain)/16.;
          vec4 light=texture2D(highlights,uv0+v*f*.95);
          flux+=light.a*(.35+light.g)*(.33+.67*f);
        }
        float source=texture2D(highlights,sun).a;
        float occlusion=(.08+.92*air)*(.54+.46*source);
        rays=flux*strength*.019*occlusion*(1.-smoothstep(.013,.824,lensRadius));
        float streak=exp(-abs(v.y)*412.-abs(v.x)*8.6)*source*strength;
        scene+=vec3(.34,.14,.041)*streak;
      }
      vec2 q=uv0-.5;
      scene+=halo*(.29+.18*flash)+vec3(1.,.57,.26)*rays;
      // Gentle shoulder keeps the saturated edges of hot glass legible.
      scene*=1.065-.37*dot(q,q);
      vec3 over=max(scene-.71,vec3(0.));
      scene=min(scene,vec3(.71))+over/(1.+over*1.06);
      scene+=bump*vec3(.027,.137,.18);
      scene=mix(scene,scene*vec3(.96,1.017,1.08)+vec3(.004,.008,.013),surface*.73);
      scene=mix(scene,scene*vec3(1.02,1.035,1.11)+vec3(.0008,.001,.002),1.-smoothstep(.0,.18,scene.g));
      gl_FragColor=vec4(scene,1.);
      #include <colorspace_fragment>
    }`,{picture:{value:this.frame.texture},highlights:{value:this.bright.texture},depthMap:{value:null},unproject:this.inverse,project:this.project,keyDirection:{value:new T.Vector3()},eye:this.eye,table:this.table,occluders:this.occluders,focusPlane:this.focusPlane,ripple:this.ripple,surface:this.surface,origin:this.origin,stride:this.pixel,sun:this.sun,flash:this.flash,strength:this.strength})
  quad=new T.Mesh(new T.PlaneGeometry(2,2),this.pre)
  draw(r:T.WebGLRenderer,scene:T.Scene,cam:T.Camera,night:number,flash:number){
    const {width:w,height:h}=r.domElement
    const x=Math.ceil(w/4),y=Math.ceil(h/4)
    this.frame.setSize(w,h);this.bright.setSize(x,y);this.haze.setSize(x,y)
    this.inverse.value.copy(cam.projectionMatrixInverse)
    this.project.value.copy(cam.projectionMatrix)
    this.eye.value.copy(cam.position)
    const key=this.final.uniforms.keyDirection.value
    key.set(-1.18,1.82+.82*night,-4.34).normalize().transformDirection(cam.matrixWorldInverse)
    this.pixel.value.set(1/w,1/h)
    this.flash.value=flash
    const sun=new T.Vector3(-.171,.083,-1).multiplyScalar(260).project(cam)
    this.sun.value.set(.5+.5*sun.x,.5+.5*sun.y)
    this.strength.value=sun.z>1?0:1-night
    r.setRenderTarget(this.frame)
    r.render(scene,cam)
    const run=(mat:T.ShaderMaterial,target:T.WebGLRenderTarget|null)=>{
      this.quad.material=mat
      r.setRenderTarget(target)
      r.render(this.quad,this.camera)
    }
    run(this.pre,this.bright)
    this.step.value.set(1.51/x,0)
    this.blur.uniforms.picture.value=this.bright.texture
    run(this.blur,this.haze)
    this.step.value.set(0,1.36/y)
    this.blur.uniforms.picture.value=this.haze.texture
    run(this.blur,this.bright)
    run(this.final,null)
  }
}
