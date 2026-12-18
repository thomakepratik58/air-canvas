"""Inject deterministic hand positions. The real model is covered separately."""
import os
import json
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as w:
    b = w.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    p = b.new_page()
    p.add_init_script("""const Original=Worker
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
        this.onmessage({data:{time:data.time,h:missing?[]:h,side:'Right',ms:0}})
      }
    }""")
    p.goto('http://localhost:4181')
    p.click('[title="Add page"]')
    p.click('#cam')
    expect(p.locator('#status')).to_have_text('Hover')
    def move(x,y,pinch=False,missing=False):
        p.evaluate('value=>window.input=value',dict(x=x,y=y,pinch=pinch,missing=missing))
        p.wait_for_timeout(420)
    box=p.locator('[title="Marker"]').bounding_box()
    x,y=box['x']+15,box['y']+15
    move(x,y)
    move(x,y,True)
    expect(p.locator('#tool')).to_have_text('Marker')
    move(350,330,True)
    move(350,330)
    move(350,330,True)
    move(440,330,True)
    move(440,330,True,True)
    move(675,330,True)
    p.click('#cam')
    p.click('#export')
    with p.expect_download() as event:
        p.get_by_text('Project JSON').click()
    layer=json.loads(event.value.path().read_bytes())['pages'][1]['base']
    assert len(layer)==1 and layer[0]['type']=='Marker',layer
    points=layer[0]['pts']
    assert len(points)>2 and max(t['x'] for t in points)<550,points
    print('Synthetic toolbar capture, pinch release, no bridge after loss passed')
