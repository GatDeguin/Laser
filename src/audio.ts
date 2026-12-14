import {Dubbing} from './dubbing.ts'
import {clamp,type Effect} from './game.ts'
export class Sound {
  ctx?:AudioContext
  bus!:GainNode
  master!:GainNode
  score!:GainNode
  music=.8
  effects=1
  private scoring=false
  hall!:ConvolverNode
  noise!:AudioBuffer
  hum!:GainNode
  wind!:GainNode
  filter!:BiquadFilterNode
  hz!:OscillatorNode
  dub=new Dubbing()
  private duck=1
  volume=.64
  muted=false
  next=0
  step=0
  rotor?:{pan:PannerNode,gain:GainNode,osc:OscillatorNode,cut:BiquadFilterNode}
  running=false
  // Position is relative to the current listener, including yaw during free exploration.
  engine(p:{x:number,y:number,z:number},power:number,pitch:number){
    const c=this.ctx
    if(!c)return
    if(!this.rotor){
      const pan=c.createPanner(),gain=c.createGain(),osc=c.createOscillator(),cut=c.createBiquadFilter()
      pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=1.25;pan.rolloffFactor=.48
      gain.gain.value=0;osc.type='triangle';cut.type='lowpass';cut.Q.value=2.6
      osc.connect(cut)
      const air=c.createBufferSource()
      air.buffer=this.noise;air.loop=true;air.connect(cut);air.start()
      cut.connect(gain).connect(pan)
      pan.connect(this.bus);pan.connect(this.hall)
      osc.start()
      this.rotor={pan,gain,osc,cut}
    }
    const {pan,gain,osc,cut}=this.rotor,t=c.currentTime
    gain.gain.setTargetAtTime(power,t,.067)
    osc.frequency.setTargetAtTime(pitch,t,.06)
    cut.frequency.setTargetAtTime(3.45*pitch,t,.04)
    pan.positionX.setTargetAtTime(p.x,t,.034)
    pan.positionY.setTargetAtTime(p.y,t,.034)
    pan.positionZ.setTargetAtTime(p.z,t,.034)
  }
  foot(x:number,stone:boolean){
    const f=stone?110:163
    this.tone(f,f*.44,.24,.174,'triangle',x)
    this.rush(1300,165,.18,x,.129)
    this.tone(357,239,.138,.042,'sine',x,.054)
  }
  contact(x:number,energy:number,ceramic:boolean){
    const f=(ceramic?808:1310)*(.974+Math.random()*.052),size=clamp(energy,.04,1)
    this.tone(224,79,.14,.114*size,'triangle',x)
    for(const r of [1,1.58,2.33,3.07])this.tone(f*r,f*r*.991,.42/r,.089*size/r,'sine',x)
    this.rush(4850,290,.107,x,.1*size)
  }
  init(){
    if(this.ctx){void this.ctx.resume();return}
    if(!window.AudioContext)return
    const c=this.ctx=new AudioContext()
    this.bus=c.createGain()
    const limiter=c.createDynamicsCompressor()
    this.master=c.createGain()
    this.score=c.createGain()
    this.bus.connect(this.master)
    this.score.connect(this.master)
    this.master.connect(limiter).connect(c.destination)
    this.dub.connect(c,this.master,v=>{
      this.duck=v
      this.level()
    })
    this.hall=c.createConvolver()
    const impulse=c.createBuffer(2,c.sampleRate*1.8,c.sampleRate)
    for(let i=0;i<2;i++){
      const data=impulse.getChannelData(i)
      for(let j=0;j<data.length;j++)data[j]=(Math.random()-.5)*Math.pow(1-j/data.length,3.7)
    }
    this.hall.buffer=impulse
    const reverb=c.createGain()
    reverb.gain.value=.27
    this.hall.connect(reverb).connect(this.bus)
    this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
    const array=this.noise.getChannelData(0)
    for(let i=0;i<array.length;i++)array[i]=Math.random()*2-1
    const air=c.createBufferSource()
    air.buffer=this.noise;air.loop=true
    this.wind=c.createGain();this.wind.gain.value=0
    this.filter=c.createBiquadFilter()
    this.filter.type='bandpass';this.filter.frequency.value=530;this.filter.Q.value=.52
    air.connect(this.filter).connect(this.wind).connect(this.bus)
    air.start()
    this.hum=c.createGain()
    this.hum.gain.value=0
    this.hum.connect(this.bus)
    this.hz=c.createOscillator()
    this.hz.type='sawtooth'
    const low=c.createBiquadFilter()
    low.frequency.value=410
    this.hz.connect(low).connect(this.hum)
    this.hz.start()
    this.level()
  }
  level(){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.master.gain.setTargetAtTime(this.muted?0:this.volume,t,.03)
    const fade=this.duck<1?.053:.237
    this.score.gain.setTargetAtTime(this.music*this.duck,t,fade)
    this.bus.gain.setTargetAtTime(this.effects*(.18+.82*this.duck),t,fade)
  }
  private connect(p:StereoPannerNode){
    if(this.scoring)p.connect(this.score)
    else {p.connect(this.bus);p.connect(this.hall)}
  }
  // Cue short sounds from the shot clock so a pause cannot fire future hits.
  foley(shot:string,previous:number,now:number){
    const cross=(t:number)=>previous<t&&now>=t
    if(shot==='answer'&&(cross(1.06)||cross(2.06)))this.tone(440,440,1.18,.14,'sine',.35)
    if(shot==='alarm'&&(cross(.24)||cross(1.34)||cross(2.44))){
      this.tone(248,192,.49,.113,'triangle',-.12)
      this.rush(1650,238,.28,.16,.067)
    }
    if(shot==='broken'&&cross(1.34)){
      this.contact(-.5,.75,false)
      this.rush(5210,973,.43,-.48,.087)
    }
    if(shot==='promise'&&cross(1.42)){
      this.tone(247,370,1.04,.079,'sine',-.34)
      this.tone(370,494,1.17,.075,'sine',.42,.22)
    }
    if(shot==='memory'&&cross(2.34))this.contact(.11,.31,true)
    if(shot==='transfer'&&cross(.54)){
      this.tone(395,38,2.51,.13,'triangle',-.09,0,.21)
      this.rush(1810,101,2.2,.18,.082)
    }
    if(shot==='home'&&Math.floor(previous*3.82)!==Math.floor(now*3.82)){
      const pan=clamp(.54-now*.18,-.66,.54)
      this.rush(920,215,.13,pan,.037)
      this.tone(1640,1280,.108,.014,'sine',pan)
    }
    if(shot==='sky'&&cross(2.48)){
      this.scoring=true
      for(const [i,f] of [293.66,369.99,440,369.99,293.66,440].entries())
        this.tone(f,f,1.63,.079,'sine',-.42+i*.14,i*.32,.063)
      this.scoring=false
    }
  }
  scene(theme:number,reply:boolean){
    const root=reply?73.416:[73.416,55,65.406,48.999][theme%4]
    this.scoring=true
    for(const [i,ratio] of [1,1.5,2,3,4.5,6].entries()){
      const f=root*ratio
      this.tone(f*.996,f,4.16-i*.21,.136/Math.sqrt(ratio),'triangle',.24*Math.cos(i*3),i*.16,.49)
    }
    this.scoring=false
    this.rush(167,872,1.38,-.43,.082)
  }
  tone(freq:number,to:number,dur:number,gain:number,wave:OscillatorType='sine',pan=0,delay=0,attack=.01){
    const c=this.ctx
    if(!c||this.muted)return
    const src=c.createOscillator(),amp=c.createGain(),p=c.createStereoPanner(),t=c.currentTime+delay
    p.pan.value=clamp(pan,-1,1);src.type=wave
    src.frequency.setValueAtTime(freq,t);src.frequency.exponentialRampToValueAtTime(to,t+dur)
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(gain,t+attack)
    amp.gain.exponentialRampToValueAtTime(.0001,t+dur)
    src.connect(amp).connect(p);this.connect(p)
    src.start(t);src.stop(t+dur+.02)
  }
  rush(hz:number,to:number,dur:number,pan:number,gain=.26,delay=0){
    const c=this.ctx
    if(!c||this.muted)return
    const src=c.createBufferSource(),amp=c.createGain(),filter=c.createBiquadFilter(),p=c.createStereoPanner()
    const t=c.currentTime+delay
    src.buffer=this.noise;src.loop=true;filter.type='bandpass';filter.Q.value=.86
    filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(to,t+dur)
    p.pan.value=clamp(pan,-1,1)
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(gain,t+.03)
    amp.gain.exponentialRampToValueAtTime(.0001,t+dur)
    src.connect(filter).connect(amp).connect(p);this.connect(p)
    src.start(t);src.stop(t+dur+.03)
  }
  weather(amount:number){
    const c=this.ctx
    if(!c)return
    const t=c.currentTime
    this.wind.gain.setTargetAtTime(amount*(.103+.036*Math.sin(t*1.26)),t,.18)
    this.filter.frequency.setTargetAtTime(386+145*Math.sin(.765*t)+amount*520,t,.24)
  }
  thunder(pan:number){
    this.rush(1680,128,.67,pan,.29)
    this.rush(154,64,3.88,pan,.96)
    for(let i=0;i<7;i++)this.tone(62+7*i,33,1.68,.126,'triangle',pan*(1-i*.28),i*.17,.077)
  }
  glass(x:number,smash:boolean){
    this.tone(964,941,.54,.085,'sine',x)
    this.tone(2101,2089,.41,.072,'sine',x,.025)
    if(smash){
      this.rush(6800,1200,.83,x,.53)
      for(let j=0;j<13;j++){
        const hz=1123+Math.random()*3479
        this.tone(hz,hz*.973,.37,.058,'sine',x,j*.028)
      }
    }
  }
  depart(){
    this.rush(224,440,6.5,.18,.32)
    for(let i=0;i<26;i++){
      const t=Math.sqrt(i)*1.12
      this.tone(99,45,.45,.144,'triangle',i/18-.39,t)
      this.tone(217,83,.24,.069,'sine',i/18-.39,t+.09)
    }
    for(const f of [196,293.66,391])this.tone(f*.98,f*1.01,3.51,.116,'triangle',.42,.8,.52)
  }
  cue({cue,x,index}:Effect){
    const f=[392,493.88,587.33,783.99,880][index%5]
    switch(cue){
      case 'unlock':{
        const hz=[293.66,369.99,440][index-9]??440
        this.tone(147,53,.219,.13,'triangle',x)
        this.rush(2844,270,.24,x,.22)
        for(const m of [1,2,3])this.tone(hz*m,hz*m,1.41/m,.17/m,'sine',x,.08)
        break
      }
      case 'dawn':
        for(const [i,hz] of [293.66,369.99,440,587.33,739.99,880,1174.66].entries()){
          this.tone(hz*.989,hz,3.73,.108,'sine',Math.sin(2*i)*.6,.15+i*.216,.09)
          this.tone(hz*.5,hz*.501,3.77,.062,'triangle',-.36,.22+i*.216,.16)
        }
        this.rush(174,2112,2.45,0,.093,.13)
        break
      case 'toll':
      case 'dull':{
        const note=cue==='dull'?139:[293.66,440,369.99,587.33][index]
        for(const [j,k] of [1,2.008,2.512,3.055,4.172,5.43].entries()){
          this.tone(note*k,note*k*.997,2.95/(1+j*.34),.142/(j+1),'sine',x,.003*j,.005)
          this.tone(note*k*1.003,note*k,1.64/(1+j*.27),.054/(j+1),'sine',-x,.053,.01)
        }
        this.rush(1558,186,.16,x,.145)
        if(index===3)for(const f of [196,294])this.tone(f,f*.982,2.14,.112,'triangle',.26,.45,.34)
        break
      }
      case 'salt':
        this.glass(x,true)
        this.rush(420,89,.64,x,.28)
        break
      case 'slide':
        this.rush(1566,91,.73,x,.39)
        this.tone(127,39,.31,.291,'triangle',x)
        this.tone(317,115,.173,.121,'triangle',x,.1)
        break
      case 'piece':
        this.rush(4214,1433,.24,x,.191)
        this.tone(f,f*1.005,1.1,.096,'sine',x)
        break
      case 'greet':
        this.tone(587.33,880,.27,.084,'sine',.24)
        this.tone(740,1174.66,.38,.072,'sine',.24,.17)
        this.tone(440,587.33,.68,.083,'sine',-.23,.53)
        break
      case 'fare':
        this.rush(3256,429,.42,x,.096,1.22)
        for(const [j,hz] of [293.66,369.99,440,369.99,293.66,440,440,587.33].entries()){
          this.tone(hz,hz,1.61,.102,'sine',.22*Math.cos(j),1.69+.47*j)
          this.tone(hz*1.5,hz*1.506,1.26,.047,'triangle',-.21,1.715+.47*j)
        }
        break
      case 'beat':
        this.tone(880,440,.12,.033,'sine',x)
        break
      case 'pollen':
      case 'water':
      case 'song':{
        const key=[293.66,369.99,440][x<-.18?0:x>.18?2:1]
        for(const [i,r] of [1,2.003,3.01,4.19].entries())this.tone(key*r,key*r*.998,1.66/(1+.38*i),.128/(i+1),'sine',x,.009*i,.004)
        if(cue==='water')this.tone(212,926,.27,.093,'sine',x,.046)
        if(cue==='song')this.tone(key*.5,key*.5,.94,.082,'triangle',x,.26)
        break
      }
      case 'crack':
      case 'peel':
        this.rush(5700,490,cue==='peel'?.58:.14,x,.25)
        this.tone(144,39,.36,.2,'triangle',x)
        if(cue==='peel')this.glass(x,true)
        break
      case 'flutter':
      case 'splash':
        for(let j=0;j<4;j++)this.tone(cue==='flutter'?730:410,198,.16,.055,'sine',x,j*.067)
        this.rush(1900,260,.36,x,.16)
        break
      case 'tick':
        this.tone(409+index*11,198,.076,.083,'triangle',x)
        this.rush(2750,370,.088,x,.14);break
      case 'spring':
        this.tone(353,172,.39,.081,'triangle',x);this.rush(1760,210,.18,x,.19);break
      case 'catch':
        this.rush(322,2180,.22,x,.15)
        this.tone(180,1040,.17,.075,'sine',x)
        this.contact(x,.56,true);break
      case 'latch':
        this.tone(141,36,.62,.39,'triangle',x);this.rush(3450,168,.392,x,.39)
        this.tone(510,218,.13,.11,'triangle',x,.106)
        this.tone(f*.5,f,.66,.089,'sine',x,.184)
        if(index===2)this.rush(280,1109,1.36,x,.32)
        break
      case 'awake':
        this.rush(109,580,4.31,.05,.48)
        for(const [i,hz] of [220,330,440,554,494,660,830,988].entries()){
          this.tone(hz*.97,hz,3,.148,'sine',.39*Math.sin(i),.238*i+.62,.09)
          this.tone(hz/2,hz/2,2.66,.11,'triangle',-.53*Math.cos(i),.238*i+.53,.14)
        }
        break
      case 'rail':
        this.rush(170,870,.52,x,.36)
        for(const h of [220,440,554,659])this.tone(h,h*.965,.89,.079,'sine',x)
        break
      case 'splinter':
        this.glass(x,true);this.tone(110,38,.98,.27,'triangle',x);break
      case 'brake':
        this.rush(1888,176,1.15,-.17,.41)
        this.tone(369,59,.68,.114,'triangle',x);this.tone(988,987,1.17,.107,'sine',x,.12);break
      case 'link':
        this.tone(66,145,.245,.18,'sawtooth',x)
        this.tone(660,880,.39,.15,'sine',x,.133);break
      case 'chime':case 'reserve':
        ;[392,587,784,988,1174,1568].forEach((note,i)=>this.tone(note,note*1.004,1.72,.095,'sine',x,.087*i,.03))
        this.rush(487,1456,.68,x,.13);break
      case 'stress':
        this.tone(137,87,.41,.06,'sawtooth',x);this.rush(3600,224,.44,x,.196);break
      case 'shield':
        this.rush(330,2400,.45,x,.37)
        this.tone(145,485,.52,.25,'sine',x);this.tone(f*2,f*1.97,.85,.055,'sine',x,.04);break
      case 'breach':
        this.glass(x,true);this.rush(1530,107,.77,x,.75)
        this.tone(193,34,.76,.42,'triangle',x);break
      case 'parry':case 'cut':
        this.rush(5600,230,.51,x,.57);this.tone(830,76,.31,.13,'triangle',x);this.tone(1174,1160,.67,.05,'sine',x);break
      case 'wave':case 'break':
        this.rush(1600,80,.83,x,.68);this.tone(154,36,1.2,.45,'sine',x);this.tone(330,1320,.33,.15,'triangle',x);break
      case 'wrong':case 'damage':case 'lost':
        this.rush(640,112,.75,x,.41);this.tone(162,49,.82,.26,'triangle',x);break
      case 'launch':
        this.tone(1050,92,.6,.15,'triangle',x);this.rush(2100,370,.41,x);break
      case 'ignite':
        this.rush(260,3100,.82,x,.78);this.tone(41,322,.82,.17,'sawtooth',x);break
      case 'swing':
        this.rush(320,1550,.37,x,.42);this.tone(94,277,.31,.089,'triangle',x);break
      case 'win':
        ;[196,294,392,494,587,784].forEach((n,i)=>this.tone(n,n,2.5,.115,'sine',Math.sin(i)*.4,.14*i,.055))
        this.tone(73.42,73.42,3,.29,'triangle',0,0,.16)
        break
      default:
        this.tone(f,f,.96,.18,'sine',x);this.tone(2*f,2*f,.45,.05,'sine',x,.027)
        this.tone(f/2,f/2,1.4,.091,'triangle',x,.04)
    }
  }
  update(active:boolean,blade:boolean,level:number,x:number,drive=0,inFilm=false){
    const c=this.ctx
    if(!c)return
    const now=c.currentTime
    this.hum.gain.setTargetAtTime(active&&blade?.094:0,now,.07)
    this.hz.frequency.setTargetAtTime(68+12*x,now,.043)
    if(!active&&!inFilm&&this.rotor)this.rotor.gain.gain.setTargetAtTime(0,now,.054)
    if(!active||this.muted||this.next>now)return
    const i=this.step++,bar=(i>>4)%4
    const root=[73.416,55,65.406,48.999][bar]
    if(level>20&&drive>.04&&i%2===0){
      this.tone(93,39,.22,.126*drive,'triangle',.38)
      this.tone(87,42,.19,.095*drive,'triangle',-.38,.078)
      this.rush(1050,187,.23,.68*Math.sin(i),drive*.085)
    }
    const beat=level>20?.36-.16*drive:level===18?.214:level>=8&&level!==19?.258:.36
    if((level===5||level===9||level===17)&&i%4===0){
      this.tone(116,72,.37,.087,'triangle',.32);this.tone(118,65,.36,.065,'triangle',-.32,.091)
    }
    if(level>10&&level<19&&i%8===5)this.rush(5500,1720,.45,-.63,.108)
    this.next=now+beat
    this.scoring=true
    if(i%16===0){
      for(const ratio of [1,1.005,1.5,2,3]){
        this.tone(root*ratio,root*ratio*1.008,beat*25,.11/Math.sqrt(ratio),'triangle',Math.cos(ratio)*.58,0,beat*3.5)
      }
      this.rush(400,200,6,Math.sin(i),.068)
    }
    if([0,3,6,10,12,15].includes(i%16)){
      const n=root*[4,6,8,9,6,4.5,8,6,4,3,6,9,8,6,4,3][i%16]
      this.tone(n*1.013,n,1.36,.052,'triangle',.53*Math.sin(i))
      this.tone(n*2,n*2,.75,.023,'sine',-.53*Math.sin(i))
    }
    if(i%8===0||level>=4&&i%4===2){
      this.tone(142,42,.53,.19);this.rush(930,84,.33,.18,.08)
    }
    this.scoring=false
  }
}
