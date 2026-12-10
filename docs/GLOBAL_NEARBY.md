# Worldwide on-demand location discovery — Naviboa Near Me

## Scope and truth in labeling
The original *Santa Barbara/Goleta pilot* remains a small curated set of sources with manually checked addresses and clear dementia-specific classifications. The additional **Find places anywhere** beta uses two live public OpenStreetMap ecosystem services on user request:
- Photon (komoot demo) translates an entered city/town/postcode into a location. It returns alternatives when place names are ambiguous. There is **no automatic IP-based geolocation**, no autocomplete and no background geocoding.
- Overpass API retrieves nearby OpenStreetMap *libraries, community/arts centers, clinics/hospitals, and senior-oriented care facilities*. These are **community map records**, not proof of accessible, dementia-specific or available services. Their individual detail cards link to the original OSM feature and, when mapped, a provider website. Non-reviewed places may include incomplete addresses and changed operations.

**Users anywhere in the world can attempt a location-based search.** This does not mean Naviboa has a verified local resource list for every city: coverage, metadata, geocoder accuracy and public provider availability vary. The visitor can also open an external map search for local dementia support if OpenStreetMap cannot provide helpful matches. A provider outage must never be presented as zero resources.

## Privacy
The initial page load only retrieves the existing curated Naviboa JSON; no third-party geocoder or search request fires until a user submits a location or explicitly clicks **Use my location**. The browser first requests location permission; the site holds precise coordinates only in current JavaScript memory and rounds them to **two decimal degrees** (roughly a kilometre) before querying Overpass. This is *area-level* precision, not a guarantee of anonymity. The Overpass provider receives approximate coordinates and network metadata (IP address); Photon receives a text search and IP/network metadata. The external OpenStreetMap tile server/CDN is contacted only after **Show interactive map**. Naviboa does not persist location data to localStorage, analytics or a backend. This prototype is not appropriate for storing an individual patient's exact address or routine movements.

## Provider limits and deployment caution
- Photon is a public **demonstration service**; the maintainers allow reasonable use but may throttle. Source: https://github.com/komoot/photon
- Overpass is shared, rate-limited public OSM infrastructure. Source: https://wiki.openstreetmap.org/wiki/Overpass_API
- Map tiles follow OpenStreetMap tile policy. Source: https://operations.osmfoundation.org/policies/tiles/
- The app does not use the free public Nominatim geocoder because its server imposes a strict application-wide limit of one request per second and forbids autocomplete. Source: https://operations.osmfoundation.org/policies/nominatim/

Calls happen **once per explicit search/permission**, with a 20 km maximum Overpass search radius and 120-feature return cap. Repeated identical searches are cached for the current tab for 15 minutes. This is a small-scale prototype for evaluation: move to a licensed/provider-backed geocoding + places API or a controlled backend with aggregated quotas and caching before large-scale deployment. Public demo providers cannot guarantee worldwide uptime or comprehensive results.

## Governance, clinical and safety safeguards
- The `dementia_specific` flag for all automatically discovered OpenStreetMap results is **false**. The **Dementia-focused only** filter therefore shows only manually verified curated programs.
- Libraries, senior centers and hospitals are clearly labeled **not Naviboa-reviewed**. Do not infer dementia-friendly certification, specialist clinical care, memory café events, opening hours, fees, vacancies, or accessibility.
- Explicitly distinguish source-verified street addresses from coordinate-only map records. Distance is straight-line, not driving/walking time. Navigational links use official addresses for curated entries and map coordinates for OSM features without an address.
- Duplicate names near curated entries are suppressed in the combined list. The curated record takes precedence.
- Live results are not written into the human-review ledger or the private admin queue. If provider data proves useful, add a separate verified resource after independent checking.
- No app/PWA is being built; this is a map feature for the current web hub.

## Tests
Run `node --test tests/global_places.test.cjs`, `node --check nearby-global.js`, `python -m unittest discover -s tests` and the headless map test (`python tests/map_smoke.py`). Browser tests mock external endpoints so tests are deterministic and cannot overload public map-data providers.

## December 2026 zero-results and ZIP-code regression fix
A search for Chicago ZIP `60602` exposed an important experience problem: the application could report **0 places** without explaining whether Overpass actually returned zero matching listings, failed its query, or was still loading. When the radius was changed, the UI also displayed a stale-results instruction rather than executing the new search. These cases are now distinguished explicitly. A completed empty Overpass reply is **not evidence that nearby dementia care does not exist**; it only means this provider did not return a matching record. Overpass can also reply with HTTP 200 plus a `remark` describing a timeout/error; the client now treats that as a provider failure, not a successful empty search.

The interface places a prominent **Search for more local dementia services on Google Maps** link *under the results*, available for a searched place even if the geocoder fails. Google Maps and OpenStreetMap contain different listings. Google results **cannot be copied into Naviboa** without authorized access to a Places API provider, with applicable API credentials, licensing, API charges, and publisher review. The Google link is an external user-controlled fallback, not an API integration or evidence of verified status.

Changing radius now explicitly re-runs the nearby lookup for an established place rather than leaving stale results. Auto-refresh uses a direct user interaction, not background polling. Public provider rate limits still apply; frequent manual searches can be rejected. The global query is still capped at 20 km, which the user interface already discloses, even if a larger display-filter radius is selected. The dementia-only filter continues to show only manually sourced, dementia-focused records, not general map facilities. The review dashboard remains private.

A screenshot of **0 places shown** should be diagnosed with the *provider search status*, not interpreted as an assertion that the town/ZIP has no resources. Regression tests now exercise mocked ZIP 60602, HTTP 200 `remark` failure, an actual empty provider response, and a visible fallback.

The December 2026 Chicago ZIP `60602` regression is now covered by four source-checked nearby listings with explicitly approximate marker coordinates. These remain distinct from live OSM results and do not solve the external-provider coverage or quota limitations for other locations. The user-facing website separates map-service errors from legitimate empty results and offers an external search alternative.
