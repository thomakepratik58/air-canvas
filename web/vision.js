let model
onmessage=async ({data})=>{
 const {frame,time}=data
 try{
 if(!frame){
 const {FilesetResolver,HandLandmarker}=await import(/* @vite-ignore */ location.origin+'/vision_bundle.mjs')
 model=await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('/wasm'),{baseOptions:{modelAssetPath:'/model.task',delegate:'CPU'},runningMode:'VIDEO'})
 postMessage({ready:true});return
 }
 const start=performance.now()
 const r=model.detectForVideo(frame,time)
 postMessage({time,h:r.landmarks[0]||[],side:r.handedness[0]?.[0]?.categoryName,ms:performance.now()-start})
 }catch{postMessage({error:true})}finally{frame?.close()}
}
