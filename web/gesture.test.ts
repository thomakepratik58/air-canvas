import {expect,test} from 'vitest'
import {Grip,mirror} from './gesture'
test('mirror',()=>expect(mirror({x:.25,y:.3}).x).toBe(.75))
test('release, stable pinch, hysteresis, swap and loss',()=>{
 const g=new Grip()
 const step=(x:number,t:number,s='R')=>g.step(Array.from({length:21},(_,i)=>({x:i===4?x:i===17?.5:0,y:0})),s,t)
 expect(step(.1,1)).toBe('Hover')
 step(.4,10);step(.1,20);expect(step(.1,100)).toBe('Drawing')
 expect(step(.2,120)).toBe('Drawing')
 expect(step(.1,150,'L')).toBe('Hover')
 expect(g.step([],'L',200)).toBe('Lost')
 expect(step(.1,300,'L')).toBe('Hover')
})
