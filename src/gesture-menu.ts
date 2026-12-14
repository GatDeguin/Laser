import {clamp,type Hand} from './game.ts'

// Lock to one open palm before accepting a sustained pinch. Keeps a fist
// left over from play from immediately activating a menu entry.
export class GestureMenu{
  focus?:HTMLElement
  side=0
  time=0
  clear(){
    this.focus?.classList.remove('pointed')
    this.focus?.style.removeProperty('--press')
    this.focus=undefined
    this.side=this.time=0
  }
  update(options:HTMLElement,hands:Hand[],dt:number){
    if(hands.every(h=>h.active&&h.open&&h.y>.55)){this.clear();return}
    const h=this.side?hands.find(h=>h.side===this.side&&h.active):hands.find(h=>h.active&&h.open)
    if(!h){this.clear();return}
    const items=[...options.querySelectorAll<HTMLElement>('button:enabled,label')]
    if(!items.length)return
    this.side=h.side
    if(!h.grip){
      const index=Math.floor(clamp((.62-h.y)/1.24,0,.999)*items.length)
      const next=items[index]
      if(next!==this.focus){
        this.focus?.classList.remove('pointed')
        this.focus=next
        next.classList.add('pointed')
        next.scrollIntoView({block:'nearest'})
      }
      this.time=0
    }
    const b=this.focus
    if(!b)return
    const range=b.querySelector<HTMLInputElement>('input[type=range]')
    if(range&&h.grip){
      range.value=String(+range.min+clamp((h.x+.55)/1.1)*(+range.max-+range.min))
      range.dispatchEvent(new Event('input'))
      return
    }
    if(h.grip)this.time=clamp(this.time+dt*1.84)
    b.style.setProperty('--press',this.time*100+'%')
    if(this.time>=1){
      this.clear()
      const select=b.querySelector('select')
      if(select){
        select.selectedIndex=(select.selectedIndex+1)%select.options.length
        select.dispatchEvent(new Event('input'))
      }else b.click()
    }
  }
}
