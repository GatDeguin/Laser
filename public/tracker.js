// Dedicated local workers return landmarks only. A single worker handles smaller CPUs.
// The worker and all its assets share the same project directory.
const asset=path=>new URL(path,self.location.href).href
importScripts(asset('vision/tasks.js'))
const {FilesetResolver,HandLandmarker,FaceLandmarker,PoseLandmarker}=self.vision
let hands, face, pose, frame=0
const options = file => ({baseOptions:{modelAssetPath:asset('models/'+file+'.task'),delegate:'CPU'},runningMode:'VIDEO'})
async function setup(role){
  const files=await FilesetResolver.forVisionTasks(asset('vision/wasm'))
  if(role!=='view')hands=await HandLandmarker.createFromOptions(files,{...options('hand'),numHands:2,
    minHandDetectionConfidence:.44,minHandPresenceConfidence:.42,minTrackingConfidence:.44})
  if(role!=='hands')face=await FaceLandmarker.createFromOptions(files,{...options('face'),numFaces:1,minFaceDetectionConfidence:.45})
  if(role!=='hands')pose=await PoseLandmarker.createFromOptions(files,{...options('pose'),numPoses:1,minPoseDetectionConfidence:.45})
  postMessage({ready:true})
}
const point=p=>({x:1-p.x,y:p.y,z:p.z,visibility:p.visibility})
self.onmessage=({data:{image,time,role}})=>{
  if(!image) {setup(role).catch(e=>postMessage({error:String(e)}));return}
  try {
    const out={time}
    if(hands){
      const h=hands.detectForVideo(image,time)
      out.hands=h.landmarks.map((lm,i)=>({
        points:lm.map(point),world:h.worldLandmarks[i].map(({x,y,z})=>({x,y,z})),
        right:h.handedness[i][0].categoryName==='Right',confidence:h.handedness[i][0].score
      }))
    }
    if(face&&(!hands||frame%2===0)){
      const f=face.detectForVideo(image,time).faceLandmarks[0]
      out.face=f?[33,133,362,263,468,473,1,10,152].map(j=>point(f[j])):null
    }
    if(pose&&(hands?frame%4===1:frame%2===0)){
      const body=pose.detectForVideo(image,time).landmarks[0]
      out.body=body?[11,12,13,14,15,16,23,24].map(j=>point(body[j])):null
    }
    frame++
    postMessage(out)
  } catch(e) {postMessage({error:String(e)})} finally {image.close()}
}
