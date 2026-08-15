# Weather

Version 1.2.

A small browser weather app powered by Open-Meteo. No API key is required.

## Default location

Dundas, Ontario, Canada (43.263771, -79.95237). The app also includes Canadian location search and remembers the last selected location in the browser.

## Version 1.2 changes

- Fixed the top summary bar so the values line up more consistently.
- Kept humidity in the top summary.
- Replaced the lower humidity card with Air Quality.
- Added current US AQI-based air-quality status from Open-Meteo.
- Bumped the service-worker cache version so the update is picked up promptly.

## Try it locally

Open `index.html` in a modern browser. Weather data requires an internet connection.

## GitHub Pages

Upload the files in this folder to the root of a GitHub repository. Then enable Settings → Pages → Deploy from a branch → `main` → `/ (root)`.

## Data

Weather forecasts: Open-Meteo Weather Forecast API.
Air quality: Open-Meteo Air Quality API.
Location search: Open-Meteo Geocoding API (GeoNames data).
