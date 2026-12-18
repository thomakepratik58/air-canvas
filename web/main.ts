import './style.css'
import {createIcons,Video,CircleQuestionMark,Hand,Pencil,Eraser} from 'lucide'
import {btn} from './ui'
import {camera} from './camera'
const canvas=document.querySelector('canvas')!,ctx=canvas.getContext('2d')!
canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight
let drawing=false
btn('tools','Pen',()=>ctx.globalCompositeOperation='source-over','pencil')
btn('tools','Erase',()=>ctx.globalCompositeOperation='destination-out','eraser')
function act(k:string,p:{x:number,y:number}){
 const r=canvas.getBoundingClientRect(),x=p.x-r.left,y=p.y-r.top
 if(k==='start'){drawing=true;ctx.beginPath();ctx.moveTo(x,y)}
 if(k==='move'&&drawing){ctx.lineWidth=5;ctx.lineTo(x,y);ctx.stroke()}
 if(k==='end')drawing=false
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);act('start',e)}
canvas.onpointermove=e=>act('move',e)
canvas.onlostpointercapture=e=>act('end',e)
camera(act)
createIcons({icons:{Video,CircleQuestionMark,Hand,Pencil,Eraser}})
