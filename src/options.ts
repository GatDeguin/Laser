export function defaultOptions(){
  return {reach:1,response:1,volume:.64,music:.8,effects:1,muted:false,parallax:1,
    assisted:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    quality:'auto',immersive:true,voices:1,captionSize:1,reading:1,contrast:false,
    showScore:true,pauseGesture:true}
}
type Options=ReturnType<typeof defaultOptions>
export type Tab='Partida'|'Imagen'|'Sonido'|'Cámara'|'Lectura'
type Handlers={
  tab:(id:Tab)=>void
  change:()=>void
  reset:()=>void
  fullscreen:()=>void
  check:()=>void
  confirmDefaults:()=>void
}
export function renderOptions(opts:HTMLElement,id:Tab,data:Options,info:string,handlers:Handlers){
  const tabs=document.createElement('div')
  tabs.className='tabs'
  tabs.setAttribute('role','group')
  tabs.ariaLabel='Categorías'
  opts.append(tabs)
  function action(label:string,fn:()=>void,parent=opts){
    const b=document.createElement('button')
    b.textContent=label;b.onclick=fn
    parent.append(b)
    return b
  }
  for(const name of ['Partida','Imagen','Sonido','Cámara','Lectura'] as const){
    const b=action(name,()=>handlers.tab(name),tabs)
    b.ariaPressed=String(name===id)
  }
  function row(key:keyof Options,text:string,config?:[number,number,number]|[string|number,string][]){
    const label=document.createElement('label')
    label.append(text)
    const control=document.createElement('span')
    label.append(control)
    opts.append(label)
    const value=data[key]
    const itemId=key==='assisted'?'assist':key==='parallax'?'depth':key
    if(config&&Array.isArray(config[0])){
      const list=document.createElement('select')
      list.id=itemId
      for(const [n,caption] of config as [string|number,string][]){
        list.add(new Option(caption,String(n)))
      }
      list.value=String(value)
      list.oninput=()=>{
        Object.assign(data,{[key]:typeof value==='string'?list.value:+list.value})
        handlers.change()
      }
      control.append(list)
    }else{
      const item=document.createElement('input')
      item.id=itemId
      const output=document.createElement('output')
      const paint=()=>{output.value=Math.round(+item.value*100)+'%'}
      if(config){
        const [min,max,step]=config
        Object.assign(item,{type:'range',min,max,step,value})
        control.append(output);paint()
      }else Object.assign(item,{type:'checkbox',checked:value})
      control.append(item)
      item.oninput=()=>{
        Object.assign(data,{[key]:config?+item.value:item.checked})
        if(config)paint()
        handlers.change()
      }
    }
  }
  function text(copy:string){
    const p=document.createElement('p')
    p.textContent=copy
    opts.append(p)
  }
  switch(id){
    case 'Partida':
      text(info)
      row('assisted','Modo asistido')
      row('showScore','Puntuación en pantalla')
      text('La asistencia amplía los objetivos y da más tiempo. Las dos vidas extra se aplican al iniciar cada prueba.')
      action('Reiniciar progreso',handlers.reset).id='resetProgress'
      break
    case 'Imagen':
      row('quality','Resolución',[['auto','Automática'],['high','Alta'],['low','Rendimiento']])
      row('reduced','Reducir movimiento')
      row('immersive','Vista inmersiva con cámara')
      text('La vista inmersiva deja los indicadores en los guantes. Reducir movimiento fija la cámara en las cinemáticas y atenúa el paralaje y los destellos.')
      action(document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa',handlers.fullscreen)
      break
    case 'Sonido':
      row('muted','Silenciar')
      row('volume','Volumen general',[0,1,.01])
      row('voices','Voces en español',[0,1,.01])
      row('music','Música',[0,1,.01])
      row('effects','Efectos y ambiente',[0,1,.01])
      action('Probar voz y sonido estéreo',handlers.check)
      break
    case 'Cámara':
      row('parallax','Profundidad',[0,1.4,.05])
      row('reach','Alcance de manos',[.75,1.5,.05])
      row('response','Seguimiento',[[1,'Equilibrado'],[1.6,'Rápido'],[.6,'Estable']])
      row('pauseGesture','Pausa con ambas palmas')
      text('Sube el alcance si no llegas a los bordes. La profundidad regula cuánto cambia la perspectiva cuando mueves la cabeza.')
      break
    case 'Lectura':
      row('captionSize','Tamaño de texto',[[.88,'Pequeño'],[1,'Normal'],[1.23,'Grande'],[1.45,'Muy grande']])
      row('reading','Tiempo de lectura',[[1,'Normal'],[1.35,'Pausado'],[1.7,'Extendido']])
      row('contrast','Fondo oscuro en subtítulos')
      text('Ajusta los diálogos, las pistas y las cinemáticas. El tiempo de lectura no cambia el ritmo de los desafíos.')
      const sample=document.createElement('p')
      sample.className='sample'
      sample.textContent='Nim   ·   La primera luz es para ti.'
      opts.append(sample)
      break
  }
  const link=action('Restaurar ajustes',handlers.confirmDefaults)
  link.className='restoreDefaults'
}
