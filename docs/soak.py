"""Measure fake-camera worker delivery on the built sample at localhost:4173."""
from playwright.sync_api import sync_playwright
import platform
with sync_playwright() as w:
    b = w.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader'],executable_path='/usr/bin/chromium')
    p = b.new_page()
    p.add_init_script("""window.deltas=[];window.lat=[];window.Worker=class extends Worker{
    constructor(...args){super(...args);this.addEventListener('message',({data})=>{
    if(data.time){lat.push(performance.now()-data.time);deltas.push(data.ms)}
    })}}""")
    p.goto('http://localhost:4173')
    p.click('#cam')
    p.locator('#stats', has_text='Worker').wait_for()
    print(platform.machine(),b.version,p.evaluate("document.querySelector('video').videoWidth+'x'+document.querySelector('video').videoHeight"))
    p.evaluate('lat=[];deltas=[]')
    for duration in [60,540]:
        p.wait_for_timeout(duration*1000)
        print(p.evaluate("""()=>{const q=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length*.95)]
        return [lat.length,q(deltas),q(lat),document.querySelector('#stats').innerText]}"""))
