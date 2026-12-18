"""Inject deterministic hand positions. The real model is covered separately."""
import os

from playwright.sync_api import sync_playwright, expect

with sync_playwright() as w:
    b = w.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    p = b.new_page()
    p.add_init_script("""const Original=Worker
    window.samples=[]
    const stroke=CanvasRenderingContext2D.prototype.stroke
    CanvasRenderingContext2D.prototype.stroke=function(...args){
      stroke.apply(this,args)
      if(window.received&&this.lineWidth===6){samples.push(performance.now()-window.received);window.received=0}
    }
    window.Worker=class {
      constructor(url){
        if(!String(url).includes('vision'))return new Original(url)
        window.input={x:400,y:320,pinch:false}
      }
      terminate(){}
      postMessage(data){
        if(!data.frame)return this.onmessage({data:{ready:true}})
        data.frame.close()
        const {x,y,pinch,missing}=window.input
        const h=Array.from({length:21},()=>({x:1-(.1+.8*x/innerWidth),y:.1+.8*y/innerHeight}))
        h[5].x=.3;h[17].x=.55;h[4].x+=pinch?.03:.18
        window.received=performance.now();this.onmessage({data:{time:data.time,h:missing?[]:h,side:'Right',ms:0}})
      }
    }""")
    p.goto('http://localhost:4181')

    p.click('#cam')
    expect(p.locator('#status')).to_have_text('Hover')

    p.evaluate('''()=>{
       let t=0
       setInterval(()=>{t+=.12;window.input={x:500+150*Math.cos(t),y:400+100*Math.sin(t),pinch:true}},40)
    }''')
    p.wait_for_timeout(60000)
    print(p.evaluate('''()=>({count:samples.length,p95:samples.sort((a,b)=>a-b)[Math.floor(samples.length*.95)]})'''))
