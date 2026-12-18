import {cpSync,mkdirSync} from 'node:fs'
mkdirSync('public',{recursive:true})
for(const file of ['wasm','vision_bundle.mjs'])cpSync('node_modules/@mediapipe/tasks-vision/'+file,'public/'+file,{recursive:true})
cpSync('../hand_landmarker.task','public/model.task')
cpSync('node_modules/@techstark/opencv-js/dist/opencv.js','public/opencv.js')
