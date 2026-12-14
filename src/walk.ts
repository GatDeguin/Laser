import {clamp,type Hand} from './game.ts'
export const memories=[
  [0,0,'La mesa','Nim','La mesa se hunde para dejar pasar el equipaje. Cuando sube, tus guantes vuelven a controlar las vías del andén 03.'],
  [2.94,5.5,'La cantinera','Ona','Cuando automatizaron la línea, abrí la cantina en esta sala. Dejé los mandos conectados por si volvía a fallar el centinela.'],
  [-2.94,7.4,'El viajero','Sae','El centinela se guía por el sol. En el último eclipse confundió los trenes con meteoritos.'],
  [0,11.4,'El andén','Lía','Desde la baranda se ve todo el viaducto. El túnel de la derecha da al andén, justo debajo de la cantina.'],
  [0,-3,'El archivo','Nim','El taller está tras esa puerta. Lía guarda allí mi ala de repuesto. La hizo con un trozo de raíl de la vía de ceniza.']
] as const
export const memoryAt=[[0,1.37,-1.57],[3.42,1.67,-5.5],[-3.42,1.67,-7.4],[0,1.51,-13.26],[0,1.52,4.52]]
export function travel(h?:Hand){
  if(!h?.active||!h.grip)return {turn:0,speed:0}
  // Non-overlapping zones. Turning in place never moves the player forward.
  const x=Math.abs(h.x)
  if(x>.32)return {turn:-Math.sign(h.x)*clamp((x-.32)*3.4)*1.73,speed:0}
  if(x>.26)return {turn:0,speed:0}
  return {turn:0,speed:h.y<-.35?-.71:h.y<-.22?0:1}
}
export function roomBounds(x:number,z:number){
  // Stop at the posts, then widen onto the terrace. Leave a shoulder's
  // width between the viewer and the occupied stools on the side aisles.
  z=clamp(z,-4.22,12.39)
  const edge=z<.34?1.98:z>9.2&&z<10.9?2.62:2.97
  return {z,x:clamp(x,-edge,edge)}
}
export class Aim{
  target=-1
  hold=0
  lock=false
  step(id:number,dt:number){
    if(id!==this.target){this.hold=0;this.lock=false;this.target=id}
    if(id<0||this.lock)return false
    this.hold=clamp(this.hold+dt*1.6)
    if(this.hold!==1)return false
    this.lock=true
    return true
  }
}
