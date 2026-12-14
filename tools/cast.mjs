import {Game,trials} from '../src/game.ts'
import {route,response} from '../src/story.ts'
import {screenplay} from '../src/film.ts'
import {memories} from '../src/walk.ts'
import {actorName,extraLines,lineId} from '../src/voicebook.ts'
import {writeFileSync,mkdirSync} from 'node:fs'
export function script(){
  const cast=new Map()
  function add(s,text,scene=''){
    const who=actorName(s),id=lineId(who,text),prev=cast.get(id)
    if(prev&&prev.text!==text)throw Error('Line collision '+id)
    cast.set(id,{who,id,text,scene:scene||prev?.scene||''})
  }
  for(const level of [...route,undefined])for(const choice of [0,1,2])for(const cells of [0,7]){
    for(const [shot,,s,line] of screenplay(level,choice,cells)?.shots??[])add(s,line,shot)
  }
  for(const l of Object.values(extraLines))add(...l)
  for(const [,,,s,line] of memories)add(s,line)
  for(const level of [...route,trials.length]){
    const g=new Game()
    g.start(level)
    for(const story of [true,false])for(const scenario of [0,1,2]){
      g.story=story
      g.ending=scenario
      g.reserves=scenario===2?7:0
      g.bruma=g.restored=scenario>0
      add(g.speaker,g.dialogue)
      const last=response(g)
      if(last)add(...last)
    }
    if(g.boss)for(const i of [0,4,9]){
      g.rehearsal=i;g.start(18);add(g.speaker,g.dialogue)
    }
    if(level>=0&&(g.guard||level<trials.length&&!g.saber&&level!==19))add('Nim',g.trial[1])
  }
  return [...cast.values()]
}
if(process.argv[1]?.endsWith('cast.mjs')){
  mkdirSync('.cache/dub',{recursive:true})
  writeFileSync('.cache/dub/script.json',JSON.stringify(script(),null,2))
  console.log(script().length+' intervenciones')
}
