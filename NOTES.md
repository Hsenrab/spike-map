# Map spike

Checked 27 December 2026. Run on static hosting (for example `python -m http.server`); the pages fetch the JSON and ES modules, so opening via `file://` is not supported. The 500 records are fictional; 490 have coordinates and 10 do not.

## Components

Sizes are uncompressed bytes copied from the npm distributions, excluding licences. Versions were checked with `npm view` and are pinned by the files in `vendor/`.

| | Leaflet | MapLibre GL JS |
|---|---|---|
| Version and files | Leaflet **1.9.4**: `leaflet.js` 147,552; `leaflet.css` 14,806; five `images/*.png` 6,503 total. Leaflet.markercluster **2.0.0**: `leaflet.markercluster-global.js` 37,579; `MarkerCluster.Default.css` 751. | **6.23.1**: `maplibre-gl.mjs` 1,040,808; `maplibre-gl-worker.mjs` 506,836; `maplibre-gl.css` 71,325. |
| Clusters and symbols | Markercluster plugin; HTML/CSS circle, square and triangle marker icons. | Built-in clustered GeoJSON source; generated canvas images for point shapes and HTML buttons for cluster counts. No cluster plugin. |
| 500-record feel | In a short 390px Chromium viewport check, tapping a cluster responded and split it; no obvious hesitation in that interaction. Panning was not assessed. | Cluster tap and expansion worked in the same check, with no obvious hesitation in that interaction. Chromium reported software WebGL fallback; panning was not assessed. |
| Demo tiles / key | OSM standard raster tiles, no key. | The same OSM raster tiles, no key; MapLibre can alternatively use vector styles. |

This is not a performance benchmark: the tile host was blocked, only a desktop browser at phone width was used, and Hannah should compare pan/zoom with tiles on a real iPhone. The search host was also blocked, so search UI was checked with a simulated response rather than real UK results.

## Tiles

| Provider | Policy and attribution | Key and keeping it off the browser | Approximate cost at a few hundred views/month |
|---|---|---|---|
| [OSM standard](https://operations.osmfoundation.org/policies/tiles/) | Community-funded, best effort, no SLA or guaranteed quota. Display © OpenStreetMap contributors, identify requests, cache, and do not bulk download or prefetch. Review the policy for production. | No key. | Free; acceptable use is not guaranteed simply because usage is small. |
| [OpenFreeMap](https://openfreemap.org/) vector | Public service offers free vector maps, no stated request/view limit or SLA; display the attribution required by the style/data. Check its [terms](https://openfreemap.org/tos/), including limits on offline downloads. | No key for the public service. | Free, $0 of the $100/month budget; self-hosting would have infrastructure costs. |
| [Azure Maps](https://azure.microsoft.com/en-us/pricing/details/azure-maps/) | Commercial service, subject to Azure terms and service limits; retain map/data-provider attribution required by the returned tiles and Azure terms. | Azure subscription/authentication required. Keep a subscription key server-side behind an authenticated, caching proxy, or evaluate scoped Microsoft Entra ID credentials; a key embedded in page JS is public. | US list price for base tiles: 5,000 transactions/month free, then $4.50 per 1,000; 15 tile requests count as one transaction ([metering](https://learn.microsoft.com/en-us/azure/azure-maps/understanding-azure-maps-transactions)). A few hundred views could fit in the free allowance, but views are not transactions. Estimate tile requests and other charges; not a spending cap. |

## Place search

| Provider | Policy and UK quality | Key handling | Approximate cost |
|---|---|---|---|
| [Nominatim public service](https://operations.osmfoundation.org/policies/nominatim/) | Attribution and identifiable requests required; no autocomplete or systematic queries; absolute maximum **1 request/second for the entire application**, not per user. Service must be switchable without an app update; proxying/caching recommended. UK names/postcodes depend on OSM coverage; postcode results may be approximate. Compare representative UK places, addresses and Northern Ireland in person. | No key. This demo only throttles one open page and is **not** an application-wide limiter; use a server-side shared limiter, caching, identifiable requests and configurable provider before multi-user use. | Free, subject to acceptable-use policy and availability. |
| [Azure Maps search](https://learn.microsoft.com/en-us/azure/azure-maps/migrate-search-v1-api) | Commercial terms and quotas apply. UK geocoding/address coverage is provider-dependent; compare a representative set with Nominatim before deciding, rather than assuming either is better. | Authenticate; keep subscription keys server-side behind a proxy or use appropriately scoped Entra ID authentication. | US list price: 5,000 Search transactions/month free, then $4.50 per 1,000, shared across Search services; batch and autocomplete meters differ. Hundreds of ordinary queries may fit the free allowance. |

Azure prices are indicative US list prices, not a guarantee: check current region, currency, taxes, exact meter and other application costs before committing. No Azure account or key was created. The official pricing and policy pages were not directly reachable from this environment; the figures above come from indexed official sources and should be rechecked.

## Recommendation and Django security headers

Start with **MapLibre GL JS**, because built-in clustering avoids a second component; use **OpenFreeMap** vector tiles if its terms and real-iPhone performance are acceptable. Its larger download and WebGL requirement are reasons to revisit Leaflet if the phone test is poor. Use **Nominatim** only for this low-volume, explicitly submitted search after adding a configurable server-side proxy, shared rate limiting and caching; evaluate Azure if coverage, reliability or policy limits are inadequate.

For these exact demos, a Django CSP needs same-origin scripts/modules, worker and JSON; allow `https://tile.openstreetmap.org` for images and connections (MapLibre fetches tiles), and `https://nominatim.openstreetmap.org` for search connections. Leaflet and MapLibre set inline style attributes; test the actual CSP and account for those (for example an appropriate `style-src-attr` policy), rather than blindly allowing all inline scripts. MapLibre may also require `blob:` in `worker-src` depending on version/configuration. For OpenFreeMap, inspect the chosen style's tile, sprite and glyph URLs and allow their exact hosts for `connect-src`, `img-src` and, if needed, `font-src`; don't assume the style host is the only one. A server proxy can keep external search hosts out of browser CSP. Keep attribution visible and validate headers in a real browser.
