"""Controlled 60 s run on the sample with the repository demo as video."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as w:
    b = w.chromium.launch(executable_path="/usr/bin/chromium",args=["--enable-unsafe-swiftshader"])
    p = b.new_page()
    p.route('**/reference.gif', lambda r:r.fulfill(path=str(Path(__file__).resolve().parents[1]/'assets/demo.gif'),content_type='image/gif'))
    p.add_init_script("""window.ink=[];window.times=[];window.frames=0;window.detected=0
    const stroke=CanvasRenderingContext2D.prototype.stroke
    CanvasRenderingContext2D.prototype.stroke=function(...args){
       stroke.apply(this,args)
       if(window.result&&this.lineWidth===6){
          ink.push(performance.now()-window.result);window.result=0
       }
    }
    window.Worker=class extends Worker{
     constructor(...args){
      super(...args)
      this.addEventListener('message',({data})=>{
        if(!data.time)return
        times.push(data.ms)
        if(data.h.length)detected++
        window.result=performance.now()
        queueMicrotask(()=>{setTimeout(()=>window.result=0,0)})
      })
     }
    }""")
    p.goto("http://localhost:4181")
    p.evaluate("""async()=>{
        const img=new Image();img.src='/reference.gif';await img.decode()
        const c=document.createElement('canvas');c.width=640;c.height=480
        const ctx=c.getContext('2d')
        function tick(){ctx.drawImage(img,0,0,640,480);frames++;requestAnimationFrame(tick)}
        tick();navigator.mediaDevices.getUserMedia=async()=>c.captureStream(24)
    }""")
    p.click("#cam")
    expect(p.locator("#stats")).to_contain_text("Worker",timeout=15000)
    p.evaluate('times=[];frames=0;detected=0;ink=[]')
    p.wait_for_timeout(60000)
    print(b.version,p.evaluate("""()=>{
       const p95=a=>a.sort((a,b)=>a-b)[Math.floor(a.length*.95)]
       return {delivered:times.length,detected,animationCallbacks:frames,inference95:p95(times),inkCount:ink.length,ink95:p95(ink)}
    }"""))
