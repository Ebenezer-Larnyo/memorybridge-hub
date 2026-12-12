"""Companion-parity checks: multi-turn guided history and safety, not clinical validation."""
import subprocess, time, urllib.request
from playwright.sync_api import sync_playwright, expect

server=subprocess.Popen(["python","-m","http.server","8021","--bind","127.0.0.1"],stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
try:
    for _ in range(40):
        try:
            urllib.request.urlopen("http://127.0.0.1:8021/",timeout=1).close()
            break
        except Exception: time.sleep(.25)
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        for width,height in [(390,844),(1280,900)]:
            page=browser.new_page(viewport={"width":width,"height":height})
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto("http://127.0.0.1:8021/#mira",wait_until="domcontentloaded")
            expect(page.locator("#mira")).to_be_visible()
            expect(page.locator("#status")).to_contain_text("resources",timeout=15000)
            page.locator("#mira-audience").select_option("person")
            page.locator("#mira-input").fill("hello")
            page.locator("#mira-form button[type=submit]").click()
            expect(page.locator("#mira-reply")).to_contain_text("Hello")
            expect(page.locator("#mira-history .mira-user")).to_have_count(1)
            page.locator("#mira-input").fill("respite care")
            page.locator("#mira-form button[type=submit]").click()
            expect(page.locator("#mira-reply")).to_contain_text("For yourself")
            expect(page.locator("#mira-links article")).not_to_have_count(0,timeout=15000)
            assert page.locator("#mira-history .mira-user").count()==2
            assert page.locator("#mira-history .mira-assistant").count()==1
            page.locator("#mira-input").fill("and in Ghana?")
            page.locator("#mira-form button[type=submit]").click()
            assert page.evaluate("lastMiraTopic")==="Respite & services", "Follow-up lost its previous topic"
            page.locator("#mira-input").fill("sudden confusion")
            page.locator("#mira-form button[type=submit]").click()
            expect(page.locator("#mira-reply")).to_contain_text("urgent")
            expect(page.locator("#mira-links article")).to_have_count(0)
            page.locator("#mira-clear-chat").click()
            expect(page.locator("#mira-history .mira-user")).to_have_count(0)
            expect(page.locator("#mira-reply")).to_contain_text("What would help today")
            expect(page.locator("#mira-links article")).to_have_count(0)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2")
            assert not errors,errors
            page.reload()
            expect(page.locator("#mira-history .mira-user")).to_have_count(0)
            page.close()
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
print("Naviboa companion smoke checks passed for mobile and desktop")
