import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {script} from '../tools/cast.mjs'
import {durations} from '../src/durations.ts'
import {voiceDuration} from '../src/dubbing.ts'
import {lineId} from '../src/voicebook.ts'

test('El reparto cubre el guion, sus variantes y los recuerdos con audio local',()=>{
  const lines=script()
  assert.deepEqual([...new Set(lines.map(l=>l.who))].sort(),['Lía','Nim','Ona','Helio','Teo','Sae','Madre de Sae'].sort())
  assert.deepEqual(lines.map(l=>l.id).sort(),Object.keys(durations).sort())
  assert.deepEqual(lines.map(l=>l.id+'.ogg').sort(),readdirSync('public/es').sort())
  for(const {who,text,id} of lines){
    assert.ok(voiceDuration(who,text)>.45,text)
    const bytes=readFileSync('public/es/'+id+'.ogg')
    assert.equal(bytes.toString('ascii',0,4),'OggS')
    const frames=bytes.readBigUInt64LE(bytes.lastIndexOf('OggS')+6)
    assert.ok(Math.abs(Number(frames)/24-durations[id])<=1,text)
  }
  assert.equal(lineId('Lía · Maquinista','¡Hola!'),lineId('Lía','¡Hola!'))
  assert.equal(lineId('Carta para Sae','Te espero.'),lineId('Madre de Sae','Te espero.'))
})
