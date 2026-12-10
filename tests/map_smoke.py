"""Naviboa Near Me smoke coverage: lists, filters, location privacy, and map."""
import os,json
from urllib.parse import urlsplit,parse_qs,unquote
from playwright.sync_api import sync_playwright,expect
base=os.environ.get("TEST_URL","http://127.0.0.1:8000/")
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(viewport={"width":390,"height":844})
    errors=[];outbound=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:outbound.append(r.url) if "tile.openstreetmap.org" in r.url or "unpkg.com/leaflet" in r.url else None)
    # Public providers are mocked: tests must not consume Photon/Overpass quota.
    lookups=[]
    def service(route):
        url=route.request.url
        lookups.append(url)
        if "photon.komoot.io" in url:
            q=parse_qs(urlsplit(url).query).get("q",[""])[0].lower()
            def place(name,country,lon,lat):
                return {"geometry":{"coordinates":[lon,lat]},"properties":{"name":name,"country":country}}
            if "accra" in q:
                features=[place("Accra","Ghana",-0.20,5.56)]
            elif "london" in q:
                features=[place("London","United Kingdom",-0.13,51.51),place("London","Canada",-81.25,42.99)]
            else:features=[]
            route.fulfill(status=200,content_type="application/json",body=json.dumps({"features":features}))
        else:
            # A 200-level Overpass error must not be interpreted as "no services".
            query=parse_qs(urlsplit(url).query).get("data",[""])[0]
            if "41.88,-87.63" in query:
                route.fulfill(status=200,content_type="application/json",
                    body=json.dumps({"elements":[],"remark":"runtime error: Query timed out"}))
                return
            # A public library and community center in Accra; generic OSM listings.
            data={"elements":[
              {"type":"node","id":3001,"lat":5.559,"lon":-0.201,"tags":{"name":"Accra Community Library","amenity":"library"}},
              {"type":"node","id":3002,"lat":5.559,"lon":-0.203,"tags":{"name":"Accra Community Center","amenity":"community_centre"}},
              {"type":"node","id":3003,"lat":34.424,"lon":-119.704,"tags":{"name":"Santa Barbara General Library","amenity":"library"}}
            ]}
            route.fulfill(status=200,content_type="application/json",body=json.dumps(data))
    page.route("**/api/interpreter?**",service)
    page.route("https://photon.komoot.io/**",service)
    page.goto(base)
    assert not lookups, "No worldwide provider call on initial load"
    page.locator('nav a[data-view=nearby]').click()
    expect(page.locator("#nearby")).to_be_visible()
    expect(page.locator("#nearby-results article")).to_have_count(12,timeout=15000)
    expect(page.locator("#nearby-count")).to_contain_text("12 places")
    assert not outbound, "Leaflet or map tiles must not load until explicit map activation"
    expect(page.locator("#nearby")).to_contain_text("dementia-focused")
    expect(page.locator("#nearby-results")).to_contain_text("General community activity")
    page.locator("#nearby-kind").select_option("memory_cafe")
    expect(page.locator("#nearby-results article")).to_have_count(1)
    expect(page.locator("#nearby-results")).to_contain_text("Downtown Santa Barbara Memory Café")
    page.locator("#nearby-clear").click()
    page.locator("#nearby-dementia-only").check()
    expect(page.locator("#nearby-results article")).to_have_count(6)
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
    assert any("34.42" in unquote(u) and "-119.7" in unquote(u) for u in lookups if "interpreter" in u), "Provider must receive coarse coordinates"
    expect(page.locator("#nearby-results")).to_contain_text("Approximately")
    page.locator("#nearby-clear").click()
    page.locator("#nearby-area").fill("99999")
    page.locator("#nearby-filters button[type=submit]").click()
    expect(page.locator("#nearby-status")).to_contain_text("geocoder could not locate")
    page.locator("#nearby-clear").click()
    page.locator("#nearby-area").fill("60602")
    page.locator("#nearby-radius").select_option("5")
    page.locator("#nearby-filters button[type=submit]").click()
    expect(page.locator("#nearby-status")).to_contain_text("provider could not complete",timeout=15000)
    expect(page.locator("#nearby-results")).to_contain_text("Rush Memory Center")
    expect(page.locator("#nearby-results")).to_contain_text("Northwestern Medicine")
    expect(page.locator("#nearby-results")).to_contain_text("Renaissance Court")
    expect(page.locator("#nearby-results article")).to_have_count(4)
    expect(page.locator("#nearby-fallback")).to_be_visible()
    assert "60602" in page.locator("#nearby-external-link").get_attribute("href")
    # Changing the radius triggers a new search, without displaying a stale state.
    before_calls=len(lookups)
    page.locator("#nearby-radius").select_option("50")
    expect(page.locator("#nearby-status")).to_contain_text("provider could not complete",timeout=15000)
    assert len(lookups)>before_calls, "Radius change must start another query"
    expect(page.locator("#nearby-count")).to_contain_text("4 places")
    page.locator("#nearby-clear").click()
    page.locator("#nearby-area").fill("Accra, Ghana")
    page.locator("#nearby-filters button[type=submit]").click()
    expect(page.locator("#nearby-status")).to_contain_text("Accra",timeout=15000)
    expect(page.locator("#nearby-results")).to_contain_text("Accra Community Library")
    expect(page.locator("#nearby-results")).to_contain_text("Unverified map listing")
    assert page.locator("#nearby-results .nearby-tag.specific").count()==0, "OSM result must not be labelled verified"
    expect(page.locator("#nearby-external-link")).to_be_visible()
    page.locator("#nearby-area").fill("London")
    page.locator("#nearby-filters button[type=submit]").click()
    expect(page.locator("#nearby-match-wrap")).to_be_visible()
    expect(page.locator("#nearby-match option")).to_have_count(2)
    page.locator("#nearby-match").select_option("0")
    page.locator("#nearby-confirm").click()
    expect(page.locator("#nearby-status")).to_contain_text("London")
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
    assert page.locator("#nearby-match-wrap").is_hidden()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),"Mobile horizontal overflow"
    page.set_viewport_size({"width":1280,"height":900})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),"Desktop horizontal overflow"
    assert not errors,errors
    browser.close()
print("Near Me map smoke checks passed")
