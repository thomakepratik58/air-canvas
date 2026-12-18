"""Run against a production preview. No physical camera required."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = "http://localhost:4181"
DOCS = Path(__file__).resolve().parents[1] / "docs"


def button(page, name):
    page.get_by_role("button", name=name, exact=True).click()


def export(page, name):
    button(page, "Export")
    with page.expect_download() as event:
        button(page, name)
    return event.value.path().read_bytes()


def studio(p):
    p.evaluate("document.fonts.ready")
    p.screenshot(path=DOCS / "studio.png")
    assert not p.evaluate("window.cameraCalls")
    button(p, "Add page")
    expect(p.locator("#count")).to_have_text("2 / 3")
    button(p, "Undo")
    expect(p.locator("#count")).to_have_text("1 / 2")
    button(p, "Redo")
    p.mouse.move(300, 300)
    p.mouse.down()
    for x, y in [(650, 300), (650, 480), (300, 480), (300, 300)]:
        p.mouse.move(x, y, steps=10)
    p.mouse.up()
    button(p, "Sketch to Structure")
    button(p, "Apply Box")
    assert p.evaluate("window.shapeResult") == 'Box', "Expected a real OpenCV result"
    p.fill("#name", "Specimen")
    expect(p.locator("#saved")).to_have_text("Saved locally")
    p.reload()
    expect(p.locator("#name")).to_have_value("Specimen")
    button(p, "Present")
    button(p, "Marker")
    p.mouse.move(400, 310)
    p.mouse.down()
    p.mouse.move(500, 420, steps=8)
    p.mouse.up()
    backup = export(p, "Project JSON")
    board = json.loads(backup)
    assert board["pages"][1]["base"][0]["type"] == "Box"
    assert board["pages"][1]["marks"][0]["type"] == "Marker"
    assert b"<path" in export(p, "SVG")
    assert export(p, "PNG").startswith(b"\x89PNG")
    button(p, "Clean view")
    button(p, "Exit clean view")
    button(p, "Studio")
    button(p, "Boards")
    p.once("dialog", lambda d: d.accept())
    p.set_input_files("#file", dict(name="bad.json", mimeType="application/json", buffer=b"{}"))
    p.set_input_files("#file", dict(name="good.json", mimeType="application/json", buffer=backup))
    expect(p.locator("dialog")).not_to_be_visible()
    button(p, "Next")
    expect(p.locator("#count")).to_have_text("3 / 3")
    p.focus("canvas")
    for key in ["Enter","ArrowRight","ArrowDown","Enter"]:
        p.keyboard.press(key)
    assert json.loads(export(p, "Project JSON"))["pages"][2]["base"][-1]["type"] == "Pen"
    button(p, "Boards")
    p.set_input_files("#file",str(DOCS / "studio.png"))
    expect(p.locator("#count")).to_have_text("4 / 4")
    expect(p.locator("#saved")).to_have_text("Saved locally")
    p.reload()
    expect(p.locator("#count")).to_have_text("4 / 4")
    assert b"data:image/png;base64," in export(p,"SVG")
    p.evaluate("""()=>{window.print=()=>{window.printSize=document.querySelector('#print').width}}""")
    button(p,"Export")
    button(p,"Print / PDF")
    assert p.evaluate("window.printSize")==2400
    button(p, "Motion Lab")
    button(p, "Five targets")
    for x,y in [(240,220),(590,130),(950,290),(740,565),(320,600)]:
        p.mouse.click(528+(x-600)*.572,425+(y-400)*.572)
    expect(p.locator("#score")).to_contain_text("Trace")
    print("Studio, OpenCV, recovery, export, presentation, keyboard and Lab passed")


def camera(p):
    p.reload()
    p.click("#cam")
    expect(p.locator("#stats")).to_contain_text("Worker")
    p.evaluate("window.track=document.querySelector('video').srcObject.getTracks()[0]")
    p.click("#pause")
    expect(p.locator("#status")).to_have_text("Paused")
    p.click("#cam")
    assert p.evaluate("track.readyState==='ended'")
    p.click("#cam")
    expect(p.locator("#settings")).to_be_visible()
    p.evaluate("document.querySelector('video').srcObject.getVideoTracks()[0].dispatchEvent(new Event('ended'))")
    expect(p.locator("#status")).to_contain_text("disconnected")
    p.evaluate("window.Worker=undefined")
    p.click("#cam")
    expect(p.locator("#stats")).to_contain_text("CPU fallback")
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    expect(p.locator("#status")).to_have_text("Paused")
    p.click("#cam")
    p.route("**/model.task",lambda r:r.abort())
    p.click("#cam")
    expect(p.locator("#status")).to_contain_text("Model unavailable")
    for reason, message in [("NotAllowedError","denied"),("NotFoundError","unavailable")]:
        p.evaluate("(reason)=>navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('test',reason)}",reason)
        p.click("#cam")
        expect(p.locator("#status")).to_contain_text(message)
    print("Camera worker, stop, disconnect, fallback, blur, model failure, denial and missing camera passed")


with sync_playwright() as w:
    b = w.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--enable-unsafe-swiftshader"])
    p = b.new_page(has_touch=True)
    p.set_default_timeout(12000)
    expect.set_options(timeout=12000)
    errors, requests = [], []
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("request",lambda r:requests.append((r.method,r.url)))
    p.add_init_script("""window.cameraCalls=0
    const media=navigator.mediaDevices,original=media.getUserMedia.bind(media)
    media.getUserMedia=(args)=>{cameraCalls++;return original(args)}
    window.Worker=class extends Worker{
      constructor(...args){super(...args);if(String(args[0]).includes('shape'))this.addEventListener('message',e=>window.shapeResult=e.data)}
    }""")
    p.goto(URL)
    studio(p)
    camera(p)
    for width,height in [(768,1024),(390,844),(320,650)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.reload()
        p.locator('[title="Add page"]').tap()
        p.wait_for_timeout(500)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.screenshot(path=DOCS / f"layout-{width}.png",full_page=True)
    p.evaluate("()=>{IDBObjectStore.prototype.put=()=>{throw new DOMException('test','QuotaExceededError')}}")
    p.locator('[title="Add page"]').tap()
    expect(p.locator("#saved")).to_have_text("Save failed")
    assert not errors, errors
    assert all(method=="GET" and url.startswith(URL+"/") for method,url in requests),requests
    print("Touch layouts and local-only requests passed")
