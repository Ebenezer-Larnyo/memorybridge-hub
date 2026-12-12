"""Smoke checks for the illustrated Naviboa homepage hero."""
import base64
import pathlib
import re
import subprocess
import time
import urllib.request
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[1]
css=(ROOT/"style.css").read_text(encoding="utf-8")
m=re.search(r'data:image/webp;base64,([A-Za-z0-9+/=]+)',css)
assert m, "Flyer family illustration is missing from the stylesheet"
image=base64.b64decode(m.group(1),validate=True)
assert image[:4]==b"RIFF" and image[8:12]==b"WEBP", "The family illustration is not a valid WebP payload"
assert len(image)>2500, "Hero illustration appears truncated"
server=subprocess.Popen(["python","-m","http.server","8018","--bind","127.0.0.1"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
try:
    for _ in range(40):
        try:
            urllib.request.urlopen("http://127.0.0.1:8018/",timeout=1).close()
            break
        except Exception:
            time.sleep(.25)
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        for width,height in [(390,844),(1280,900)]:
            page=browser.new_page(viewport={"width":width,"height":height},device_scale_factor=1)
            page.goto("http://127.0.0.1:8018/",wait_until="domcontentloaded")
            page.locator(".hero-redesign h1").wait_for()
            assert page.locator(".hero-redesign h1").inner_text()=="Dementia Resource Hub"
            assert page.locator(".hero-action").count()==3
            assert page.locator(".hero-illustration").is_visible()
            assert page.locator(".hero-family-photo").count()==1, "Expected HD family illustration"
            page.locator(".hero-family-photo").evaluate("(img)=>img.decode()")
            assert page.locator(".hero-family-photo").evaluate("(img)=>img.naturalWidth")>=1000, "High-resolution image did not load"
            scene=page.locator(".hero-redesign").evaluate("(e)=>getComputedStyle(e).backgroundImage")
            assert "naviboa-integrated-landscape.svg" in scene, "Integrated landscape background not loaded"
            assert page.locator(".hero-family-photo").is_visible(), "HD family image is hidden"
            mask=page.locator(".hero-family-photo").evaluate("(e)=>getComputedStyle(e).maskImage")
            assert "gradient" in mask, "Family image edges are not softly masked"
            if width==1280:
                font_size=page.locator(".hero-redesign h1").evaluate("(e)=>parseFloat(getComputedStyle(e).fontSize)")
                assert font_size<=65, f"Desktop title remains oversized: {font_size}"

            geometry=page.locator(".hero-redesign").evaluate("(e)=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {left:r.left,right:r.right,radius:s.borderTopLeftRadius,border:s.borderTopWidth}}")
            assert abs(geometry["left"])<3 and abs(geometry["right"]-width)<3, f"Hero not full-bleed: {geometry}"
            assert geometry["radius"]=="0px" and geometry["border"]=="0px", f"Hero still framed: {geometry}"
            assert page.locator(".trustbar").is_visible(), "Transition into resources is missing"


            bg=page.locator(".hero-illustration").evaluate("(e)=>getComputedStyle(e).backgroundImage")
            assert bg == "none", "Legacy compressed family background must be removed"
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"),f"horizontal overflow: {width}"
            if width==390:
                gap=page.evaluate("()=>{const a=document.querySelector('.hero-illustration').getBoundingClientRect();const b=document.querySelector('.hero-copy').getBoundingClientRect();return a.top-b.bottom}")
                assert -2<=gap<=28,f"Mobile text-to-art gap too large: {gap}"
            page.locator("#hero-search-field").fill("respite")
            page.locator(".hero-search-row button").click()
            assert page.locator("#query").input_value()=="respite"
            assert page.url.endswith("#find"),"Hero search did not navigate to resource list"
            page.close()
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
print("Naviboa hero smoke tests passed: valid artwork, mobile/desktop layout, and search navigation")
