# Naviboa Near Me: local resource directory and map pilot

## Purpose and geographic scope
This pilot adds **location-oriented discovery** to the existing Naviboa Hub website. It is **not** a mobile app, clinical service, transport service, emergency dispatcher, universal geocoder or comprehensive registry. It begins with eight public, sourced listings in Santa Barbara, Goleta, Montecito and Carpinteria, California. Users can discover dementia-specific day programs and memory cafés alongside clearly labeled general libraries, book clubs and senior social activities.

## Data model and publication rules
`data/local-places.json` is separate from the national/international website resource crawler. Each published entry must have an accountable public `source_url`, a publicly documented street address and organization, `source_checked_on`, category, a meaningful description and a `dementia_specific` Boolean. If any of these are missing, hold the listing back. The initial set was assembled from public provider pages and local government and library information on December 10, 2026.

**Important:** All initial marker coordinates are *manually estimated*, approximate neighborhood placements rather than surveyed building entrances. The exact street addresses are sourced; the pin points are not geocoded to parcel entrances. The map and cards explicitly disclose this. Directions use the provider's published **address**, not the approximate marker coordinate. Correct the marker points only after independent address-level geocoding and checking.

| Listing | Public source |
| --- | --- |
| Friendship Center Montecito | https://friendshipcentersb.org/contact/ |
| Friendship Center Carpinteria Healthy Aging Hub | https://carpinteriaartscenter.org/carpinteria-healthy-aging-club-x-friendship-center |
| Downtown Santa Barbara Memory Café (Louise Lowry Davis Center) | https://friendshipcentersb.org/memorycafe/ |
| Santa Barbara Central Library and its book clubs | https://library.santabarbaraca.gov/visit/library-hours-locations and https://library.santabarbaraca.gov/classes-events/library-book-clubs |
| Goleta Valley Library Express (TEMPORARY site at 6500 Hollister, Suite 105) | https://www.cityofgoleta.org/Home/Components/News/News/16783/3875 |
| Goleta Community Center Senior Program | https://www.cityofgoleta.org/your-city/neighborhood-services/senior-program |
| Montecito Library Book Club | https://library.santabarbaraca.gov/classes-events/library-book-clubs |

General library, book club and senior activities **must never** be described as dementia-friendly, supervised care or clinically appropriate without explicit source evidence. Memory cafés are social, not clinical care or drop-off respite. The mapped data currently contains no authoritative event calendar feed: public session dates, hours, eligibility and fees must be confirmed with the provider. Do not invent such details.

## Map implementation and privacy
The list loads by default. The user must explicitly click **Show interactive map** before external Leaflet libraries or OpenStreetMap map tiles are requested. Leaflet 1.9.4 is loaded with pinned subresource integrity hashes. Once activated, browsers contact the CDN/tile provider and disclose ordinary network information such as IP and viewed area. Provide visible OpenStreetMap attribution. Respect https://operations.osmfoundation.org/policies/tiles/ ; use an appropriate hosted mapping plan/provider and monitor traffic before scaling to a global audience.

**Use my location** is optional: the browser asks permission, retrieves approximate current coordinates through its own geolocation provider, and returns values to JavaScript only. The app computes great-circle distances locally, neither stores coordinates nor submits them to Naviboa or a geocoding API. Distances are approximate straight-line miles—not drive times, directions or safe-walking estimates. This mode does not cause the tile map to center on or mark the precise user location. ZIP/city searches use only a fixed set of coarse pilot-area points and do not send address searches to external servers. Unsupported areas explicitly display limited pilot coverage.

When the map CDN is unavailable, the map button reports an error and the independently usable accessible list with addresses, phone links, provider links and directions remains available. The list and cards use DOM text nodes rather than untrusted HTML insertion. Use the same layout and safeguards on mobile and desktop.

## Expansion / maintenance
1. Establish community review and verify street addresses/coordinates independently before expanding pins; ideally contact participating organizations about program suitability and accessible facilities.
2. Add appropriate provider categories: memory cafes, senior centers, caregiver groups, dementia care, book clubs, parks or social activities only with evidence. Do not add general facilities as certified dementia-friendly venues.
3. Consider authenticated provider submissions plus moderation and recurring monthly re-verification before enabling broad user-generated listings.
4. Expand regional coverage and language support explicitly; do not assume the existing `data/resources.json` page-level resources have physical addresses.
5. Keep private review dashboard/queue off GitHub Pages; the map only exposes non-sensitive public venue listings.
6. Add time/date-aware event feeds only after organizers provide a stable schedule source.

## Tests
Run `python -m unittest discover -s tests`, `node --check nearby.js`, and with `python -m http.server 8000`, run `python tests/map_smoke.py`. The map test checks privacy defaults, opt-in location, mobile layout and marker controls with a mocked Leaflet renderer. It does *not* certify real-world coordinates, clinical suitability or accessibility for people living with dementia. Conduct user research before making those claims.

## Chicago source-checked expansion — 10 December 2026
Four official-provider listings are added within five miles of downtown Chicago ZIP code **60602**, to ensure this test search has useful entries even if the public Overpass service is unavailable. This is **not** universal Chicago coverage or a guarantee that the providers accept walk-ins. Addresses are checked against the official websites, while marker coordinates are approximate. Read the posted street address and confirm eligibility with the provider before traveling.

| Entry | Official supporting page |
| --- | --- |
| Alzheimer’s Association Illinois Chapter, Chicago office | https://www.alz.org/illinois/about/contact-us |
| Northwestern Medicine Neurobehavior and Memory Clinic | https://www.nm.org/conditions-and-care-areas/neurosciences/neurobehavior-and-memory-clinic/contact-us |
| Rush Memory Center, Chicago Paulina | https://www.rush.edu/locations/rush-memory-center-chicago-paulina |
| Renaissance Court Regional Senior Center (general community activities, not dementia-specific) | https://www.chicago.gov/city/en/depts/fss/provdrs/senior/svcs/regional_senior_centers.html |

The source-checked directory now includes Santa Barbara-area and Chicago examples; worldwide discovery still depends on external map data and provider quotas. The `memory_clinic` category is separate from dementia day programs; clinic evaluation is not equivalent to respite care. Chicago office addresses may not be suitable for unscheduled in-person visits.
