import { mkdir, copyFile, writeFile, readFile, cp, stat } from 'node:fs/promises'
const source = 'node_modules/@mediapipe/tasks-vision'
await mkdir('public/vision',{recursive:true})
// Classic workers support the importScripts used by this version of the WASM loader.
const bundle = await readFile(source+'/vision_bundle.cjs','utf8')
await writeFile('public/vision/tasks.js','self.vision={};(function(exports){'+bundle+'\n})(self.vision);')
for(const file of ['vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_nosimd_internal.js','vision_wasm_nosimd_internal.wasm']){
  const to='public/vision/wasm/'+file,from=source+'/wasm/'+file
  const target=await stat(to).catch(()=>null)
  if(!target||target.mtimeMs<(await stat(from)).mtimeMs)await cp(from,to)
}
await copyFile(source+'/README.md','public/vision/README.md')
