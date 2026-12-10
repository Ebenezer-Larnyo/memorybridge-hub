"""Naviboa Near Me smoke coverage: lists, filters, location privacy, and map."""
import os
from playwright.sync_api import sync_playwright,expect
base=os.environ.get("TEST_URL","http://127.0.0.1:8000/")
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(viewport={"width":390,"height":844})
    errors=[];outbound=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:outbound.append(r.url) if "tile.openstreetmap.org" in r.url or "unpkg.com/leaflet" in r.url else None)
    page.goto(base)
    page.locator('nav a[data-view=nearby]').click()
    expect(page.locator("#nearby")).to_be_visible()
    expect(page.locator("#nearby-results article")).to_have_count(8,timeout=15000)
    expect(page.locator("#nearby-count")).to_contain_text("8 places")
    assert not outbound, "Leaflet or map tiles must not load until explicit map activation"
    expect(page.locator("#nearby")).to_contain_text("dementia-focused")
    expect(page.locator("#nearby-results")).to_contain_text("General community activity")
    page.locator("#nearby-kind").select_option("memory_cafe")
    expect(page.locator("#nearby-results article")).to_have_count(1)
    expect(page.locator("#nearby-results")).to_contain_text("Downtown Santa Barbara Memory Café")
    page.locator("#nearby-clear").click()
    page.locator("#nearby-dementia-only").check()
    expect(page.locator("#nearby-results article")).to_have_count(3)
    page.locator("#nearby-dementia-only").uncheck()
    page.locator("#nearby-area").fill("Carpinteria")
    page.locator("#nearby-radius").select_option("5")
    page.locator("#nearby-filters button[type=submit]").click()
    expect(page.locator("#nearby-status")).to_contain_text("Carpinteria")
    expect(page.locator("#nearby-results")).to_contain_text("Carpinteria Healthy Aging Hub")
    expect(page.locator("#nearby-results")).not_to_contain_text("Goleta Community Center")
    page.locator("#nearby-clear").click()
    # Browser location is used only on click. With a simulated coordinate,
    # a 5-mile search displays approximate distances; no network geocoder.
    page.evaluate("""() => {navigator.geolocation.getCurrentPosition = ok => ok({
        coords: {latitude:34.424,longitude:-119.704}})}""")
    page.locator("#nearby-radius").select_option("5")
    page.locator("#nearby-use-location").click()
    expect(page.locator("#nearby-status")).to_contain_text("your current area")
    expect(page.locator("#nearby-results")).to_contain_text("Approximately")
    page.locator("#nearby-clear").click()
    page.locator("#nearby-area").fill("99999")
    page.locator("#nearby-filters button[type=submit]").click()
    expect(page.locator("#nearby-status")).to_contain_text("only have a Santa Barbara County pilot")
    page.locator("#nearby-clear").click()
    # Fake map rendering to test control flow without reaching external CDNs.
    page.evaluate("""() => {
      window.__mapPins = 0;
      const obj=()=>({setView(){return this},fitBounds(){return this},
         invalidateSize(){return this},panTo(){return this}});
      window.L={
        map:()=>obj(),
        tileLayer:()=>({addTo(){return this}}),
        layerGroup:()=>({addTo(){return this},clearLayers(){}}),
        marker:coords=>{window.__mapPins++;return {
          bindPopup(){return this},addTo(){return this},
          getLatLng(){return coords},openPopup(){return this}}},
        latLngBounds:()=>({pad(){return this}})
      };
    }""")
    page.locator("#nearby-toggle-map").click()
    expect(page.locator("#nearby-map-wrap")).to_be_visible()
    expect(page.locator("#nearby-toggle-map")).to_have_attribute("aria-expanded","true")
    assert page.evaluate("window.__mapPins")>0,"No markers rendered"
    page.locator("#nearby-toggle-map").click()
    expect(page.locator("#nearby-map-wrap")).not_to_be_visible()
    page.locator("#nearby-map-pin").count() if False else None
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),"Mobile horizontal overflow"
    page.set_viewport_size({"width":1280,"height":900})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),"Desktop horizontal overflow"
    assert not errors,errors
    browser.close()
print("Near Me map smoke checks passed")
