"""Smoke tests for the Google Maps powered worldwide resource finder.
No live Google service or API key is required to test URL construction/UI.
"""
import os
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright, expect

base = os.environ.get("TEST_URL", "http://127.0.0.1:8000/")
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("https://www.google.com/maps/embed/**",
               lambda route: route.fulfill(status=200, content_type="text/html", body="<p>Google Maps mock</p>"))
    page.goto(base)
    page.locator("nav a[data-view=nearby]").click()
    expect(page.locator("#nearby")).to_be_visible()
    assert page.locator("#nearby-radius").count() == 0, "Legacy radius selector returned"
    assert page.locator("[data-nearby-kind]").count() >= 6
    assert page.locator("#nearby-map-wrap").is_hidden()
    assert "OpenStreetMap" not in page.locator("#nearby").inner_text(), "Legacy OpenStreetMap copy returned"
    assert page.locator("#nearby-map iframe").count() == 0, "Map must not load without search"

    page.locator("#nearby-area").fill("Accra, Ghana")
    page.locator("#nearby-search").fill("memory café")
    page.locator("#nearby-filters button[type=submit]").click()
    link = page.locator("#nearby-external-link")
    expect(link).to_be_visible()
    external = parse_qs(urlsplit(link.get_attribute("href")).query)
    assert "Accra, Ghana" in external["query"][0]
    assert "memory café" in external["query"][0]

    # Test both supported configurations: embedded when key provided,
    # and actionable Google Maps link when key is not configured.
    has_key = page.evaluate("Boolean(window.NAVIBOA_MAPS_EMBED_KEY)")
    if has_key:
        frame = page.locator("#nearby-map iframe")
        expect(frame).to_have_count(1)
        src = frame.get_attribute("src")
        qs = parse_qs(urlsplit(src).query)
        assert urlsplit(src).path == "/maps/embed/v1/search"
        assert "memory café" in qs["q"][0] and "Accra, Ghana" in qs["q"][0]
        assert qs.get("key", [""])[0]
        expect(page.locator("#nearby-map-wrap")).to_be_visible()
        page.locator("#nearby-view-list").click()
        expect(page.locator("#nearby-map-wrap")).not_to_be_visible()
        expect(page.locator("#nearby-results")).to_be_visible()
        expect(page.locator("#nearby-results")).to_contain_text("requires the Google Places API")
        page.locator("#nearby-view-map").click()
        expect(page.locator("#nearby-map-wrap")).to_be_visible()
    else:
        expect(page.locator("#nearby-results")).to_contain_text("separate Places API key")
        assert page.locator("#nearby-map iframe").count() == 0

    page.locator("#nearby-area").fill("Los Angeles, CA")
    page.locator("#nearby-search").fill("dementia care")
    page.locator("#nearby-filters button[type=submit]").click()
    qs = parse_qs(urlsplit(link.get_attribute("href")).query)
    assert "Los Angeles, CA" in qs["query"][0]
    assert "dementia care" in qs["query"][0]
    page.locator("[data-nearby-kind=memory_cafe]").click()
    quick = parse_qs(urlsplit(link.get_attribute("href")).query)
    assert "memory café" in quick["query"][0]
    assert "Los Angeles, CA" in quick["query"][0]
    expect(page.locator("[data-nearby-kind=memory_cafe]")).to_have_attribute("aria-pressed", "true")
    if has_key:
        frame = page.locator("#nearby-map iframe")
        expect(frame).to_have_class("nearby-google-frame")
        height = frame.evaluate("(e) => e.getBoundingClientRect().height")
        assert height >= 440, f"Embedded map too small: {height}"
    page.locator("#nearby-view-list").click()
    expect(page.locator("#nearby-results")).to_be_visible()
    assert page.locator("#nearby-view-list").get_attribute("aria-pressed") == "true"
    page.locator("#nearby-clear").click()
    expect(page.locator("#nearby-fallback")).not_to_be_visible()
    assert page.locator("#nearby-map iframe").count() == 0
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Mobile overflow"
    page.set_viewport_size({"width": 1280, "height": 900})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Desktop overflow"
    assert not errors, errors
    browser.close()
print("Google Maps smoke checks passed")
