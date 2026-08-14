# Weather

Version 1.1.

A small browser weather app powered by Open-Meteo. No API key is required.

## Default location

Dundas, Ontario, Canada (43.263771, -79.95237). The app also includes Canadian location search and remembers the last selected location in the browser.

## Version 1.1 changes

- App name changed from “Dundas Weather” to “Weather”.
- Humidity added to the main current-conditions summary.
- Visible version number added to the footer.
- Service-worker cache version bumped so the update is picked up promptly.

## Try it locally

Open `index.html` in a modern browser. Weather data requires an internet connection.

## GitHub Pages

Upload the files in this folder to the root of a GitHub repository. Then enable Settings → Pages → Deploy from a branch → `main` → `/ (root)`.

## Data

Weather forecasts: Open-Meteo Weather Forecast API.
Location search: Open-Meteo Geocoding API (GeoNames data).
