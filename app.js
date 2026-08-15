const DEFAULT_LOCATION = {
  name: 'Dundas',
  admin1: 'Ontario',
  country: 'Canada',
  latitude: 43.263771,
  longitude: -79.95237,
};

const STORAGE_KEY = 'dundas-weather-location-v1';

const $ = (id) => document.getElementById(id);
const els = {
  locationName: $('locationName'),
  locationSub: $('locationSub'),
  locationButton: $('locationButton'),
  refreshButton: $('refreshButton'),
  heroSymbol: $('heroSymbol'),
  currentTemp: $('currentTemp'),
  currentCondition: $('currentCondition'),
  feelsLike: $('feelsLike'),
  highTemp: $('highTemp'),
  lowTemp: $('lowTemp'),
  rainChance: $('rainChance'),
  heroHumidity: $('heroHumidity'),
  hourlyStrip: $('hourlyStrip'),
  precipChart: $('precipChart'),
  precipSummary: $('precipSummary'),
  dailyList: $('dailyList'),
  updatedText: $('updatedText'),
  windValue: $('windValue'),
  windDirection: $('windDirection'),
  airQualityValue: $('airQualityValue'),
  airQualityNote: $('airQualityNote'),
  sunriseValue: $('sunriseValue'),
  sunsetValue: $('sunsetValue'),
  daylightValue: $('daylightValue'),
  statusMessage: $('statusMessage'),
  locationDialog: $('locationDialog'),
  closeLocation: $('closeLocation'),
  locationSearch: $('locationSearch'),
  searchLocationButton: $('searchLocationButton'),
  locationResults: $('locationResults'),
  dundasButton: $('dundasButton'),
};

let currentLocation = loadLocation();
let currentWeatherData = null;

function loadLocation() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Number.isFinite(saved.latitude) && Number.isFinite(saved.longitude)) return saved;
  } catch (_) {}
  return DEFAULT_LOCATION;
}

function saveLocation(location) {
  currentLocation = location;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
}

function setLocationHeader() {
  els.locationName.textContent = currentLocation.name || 'Weather';
  const parts = [currentLocation.admin1, currentLocation.country].filter(Boolean);
  els.locationSub.textContent = parts.join(', ');
}

function forecastUrl(location) {
  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: 'auto',
    forecast_days: '8',
    current: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'precipitation',
      'is_day',
    ].join(','),
    hourly: [
      'temperature_2m',
      'apparent_temperature',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'wind_speed_10m',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_probability_max',
      'precipitation_sum',
      'sunrise',
      'sunset',
      'wind_speed_10m_max',
    ].join(','),
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

function airQualityUrl(location) {
  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: 'auto',
    current: ['us_aqi'].join(','),
  });
  return `https://air-quality-api.open-meteo.com/v1/air-quality?${params}`;
}

async function fetchWeather() {
  setLocationHeader();
  els.refreshButton.classList.add('loading');
  setStatus('Updating forecast…');
  try {
    const [weatherResponse, airResponse] = await Promise.all([
      fetch(forecastUrl(currentLocation)),
      fetch(airQualityUrl(currentLocation)).catch(() => null),
    ]);

    if (!weatherResponse.ok) throw new Error(`Weather request failed (${weatherResponse.status})`);
    const data = await weatherResponse.json();
    if (!data.current || !data.hourly || !data.daily) throw new Error('The weather service returned incomplete data.');

    let airData = null;
    if (airResponse && airResponse.ok) {
      airData = await airResponse.json();
    }

    currentWeatherData = data;
    renderWeather(data, airData);
    setStatus('');
  } catch (error) {
    console.error(error);
    setStatus('Could not update the weather. Check your internet connection and try Refresh.', true);
    els.currentCondition.textContent = 'Weather unavailable';
    els.airQualityValue.textContent = '—';
    els.airQualityNote.textContent = 'Unavailable';
  } finally {
    els.refreshButton.classList.remove('loading');
  }
}

function renderWeather(data, airData) {
  const c = data.current;
  const d = data.daily;
  const descriptor = describeWeather(c.weather_code, c.is_day === 1);

  els.heroSymbol.textContent = descriptor.icon;
  els.currentTemp.textContent = round(c.temperature_2m);
  els.currentCondition.textContent = descriptor.label;
  els.feelsLike.textContent = round(c.apparent_temperature);
  els.highTemp.textContent = round(d.temperature_2m_max[0]);
  els.lowTemp.textContent = round(d.temperature_2m_min[0]);
  els.rainChance.textContent = round(d.precipitation_probability_max[0] ?? 0);
  const humidity = `${round(c.relative_humidity_2m)}%`;
  els.heroHumidity.textContent = humidity;
  els.windValue.textContent = `${round(c.wind_speed_10m)} km/h`;
  els.windDirection.textContent = directionName(c.wind_direction_10m);
  els.sunriseValue.textContent = formatClock(d.sunrise[0]);
  els.sunsetValue.textContent = formatClock(d.sunset[0]);
  els.daylightValue.textContent = daylightLength(d.sunrise[0], d.sunset[0]);

  renderAirQuality(airData);
  renderHourly(data);
  renderPrecip(data);
  renderDaily(data);

  const update = new Date(c.time);
  els.updatedText.textContent = `Updated ${update.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}`;
}

function renderAirQuality(airData) {
  const aqi = Number(airData?.current?.us_aqi);
  if (!Number.isFinite(aqi)) {
    els.airQualityValue.textContent = '—';
    els.airQualityNote.textContent = 'Unavailable';
    return;
  }
  const rounded = Math.round(aqi);
  const { label, note } = describeAirQuality(rounded);
  els.airQualityValue.textContent = String(rounded);
  els.airQualityNote.textContent = `${label} · ${note}`;
}

function describeAirQuality(aqi) {
  if (aqi <= 50) return { label: 'Good', note: 'US AQI' };
  if (aqi <= 100) return { label: 'Moderate', note: 'US AQI' };
  if (aqi <= 150) return { label: 'Unhealthy for sensitive groups', note: 'US AQI' };
  if (aqi <= 200) return { label: 'Unhealthy', note: 'US AQI' };
  if (aqi <= 300) return { label: 'Very unhealthy', note: 'US AQI' };
  return { label: 'Hazardous', note: 'US AQI' };
}

function currentHourlyIndex(hourlyTimes, currentTime) {
  const current = new Date(currentTime).getTime();
  let best = 0;
  for (let i = 0; i < hourlyTimes.length; i++) {
    const t = new Date(hourlyTimes[i]).getTime();
    if (t <= current) best = i;
    else break;
  }
  return best;
}

function renderHourly(data) {
  const h = data.hourly;
  const start = currentHourlyIndex(h.time, data.current.time);
  const count = 12;
  els.hourlyStrip.innerHTML = '';
  for (let i = start; i < Math.min(start + count, h.time.length); i++) {
    const desc = describeWeather(h.weather_code[i], isDayHour(h.time[i], data.daily));
    const rain = h.precipitation_probability[i] ?? 0;
    const item = document.createElement('div');
    item.className = 'hour-item';
    item.innerHTML = `
      <div class="hour-time">${i === start ? 'Now' : formatHour(h.time[i])}</div>
      <div class="hour-icon" aria-hidden="true">${desc.icon}</div>
      <div class="hour-temp">${round(h.temperature_2m[i])}°</div>
      <div class="hour-rain">${rain >= 10 ? `${round(rain)}%` : ''}</div>`;
    els.hourlyStrip.appendChild(item);
  }
}

function renderPrecip(data) {
  const h = data.hourly;
  const start = currentHourlyIndex(h.time, data.current.time);
  const count = Math.min(12, h.time.length - start);
  const probs = [];
  els.precipChart.innerHTML = '';
  for (let offset = 0; offset < count; offset++) {
    const i = start + offset;
    const p = Number(h.precipitation_probability[i] ?? 0);
    probs.push(p);
    const col = document.createElement('div');
    col.className = 'precip-column';
    col.innerHTML = `
      <div class="precip-bar-track"><div class="precip-bar" style="height:${Math.max(3, p)}%"></div></div>
      <div class="precip-label">${offset === 0 ? 'Now' : formatHourCompact(h.time[i])}</div>`;
    col.title = `${formatHour(h.time[i])}: ${round(p)}% chance of precipitation`;
    els.precipChart.appendChild(col);
  }
  const max = Math.max(...probs, 0);
  const nextWet = probs.findIndex((p) => p >= 40);
  if (max < 20) els.precipSummary.textContent = 'Little rain expected';
  else if (nextWet === 0) els.precipSummary.textContent = `${round(max)}% peak chance`;
  else if (nextWet > 0) els.precipSummary.textContent = `Rain chance rises around ${formatHour(h.time[start + nextWet])}`;
  else els.precipSummary.textContent = `${round(max)}% peak chance`;
}

function renderDaily(data) {
  const d = data.daily;
  els.dailyList.innerHTML = '';
  const highs = d.temperature_2m_max.slice(0, 7).map(Number);
  const lows = d.temperature_2m_min.slice(0, 7).map(Number);
  const minT = Math.min(...lows);
  const maxT = Math.max(...highs);
  const span = Math.max(1, maxT - minT);

  for (let i = 0; i < Math.min(7, d.time.length); i++) {
    const desc = describeWeather(d.weather_code[i], true);
    const high = Number(d.temperature_2m_max[i]);
    const low = Number(d.temperature_2m_min[i]);
    const left = ((low - minT) / span) * 65;
    const width = Math.max(12, ((high - low) / span) * 65);
    const row = document.createElement('div');
    row.className = 'day-row';
    row.innerHTML = `
      <div class="day-name">${i === 0 ? 'Today' : new Date(`${d.time[i]}T12:00:00`).toLocaleDateString([], {weekday:'short'})}<span>${new Date(`${d.time[i]}T12:00:00`).toLocaleDateString([], {month:'short', day:'numeric'})}</span></div>
      <div class="day-icon" aria-label="${desc.label}" title="${desc.label}">${desc.icon}</div>
      <div class="day-temps">
        <span class="day-high">${round(high)}°</span>
        <div class="temp-track"><span class="temp-range" style="left:${left}%;width:${Math.min(width, 100-left)}%"></span></div>
        <span class="day-low">${round(low)}°</span>
      </div>
      <div class="day-rain">${round(d.precipitation_probability_max[i] ?? 0)}% rain</div>`;
    els.dailyList.appendChild(row);
  }
}

function describeWeather(code, isDay = true) {
  const map = {
    0: [isDay ? '☀' : '☾', 'Clear'],
    1: [isDay ? '🌤' : '☾', 'Mostly clear'],
    2: ['⛅', 'Partly cloudy'],
    3: ['☁', 'Overcast'],
    45: ['🌫', 'Fog'],
    48: ['🌫', 'Rime fog'],
    51: ['🌦', 'Light drizzle'],
    53: ['🌦', 'Drizzle'],
    55: ['🌧', 'Heavy drizzle'],
    56: ['🌧', 'Freezing drizzle'],
    57: ['🌧', 'Freezing drizzle'],
    61: ['🌦', 'Light rain'],
    63: ['🌧', 'Rain'],
    65: ['🌧', 'Heavy rain'],
    66: ['🌧', 'Freezing rain'],
    67: ['🌧', 'Freezing rain'],
    71: ['🌨', 'Light snow'],
    73: ['🌨', 'Snow'],
    75: ['❄', 'Heavy snow'],
    77: ['❄', 'Snow grains'],
    80: ['🌦', 'Rain showers'],
    81: ['🌧', 'Rain showers'],
    82: ['🌧', 'Heavy showers'],
    85: ['🌨', 'Snow showers'],
    86: ['❄', 'Heavy snow showers'],
    95: ['⛈', 'Thunderstorm'],
    96: ['⛈', 'Thunderstorm with hail'],
    99: ['⛈', 'Thunderstorm with hail'],
  };
  const [icon, label] = map[code] || ['•', 'Weather'];
  return {icon, label};
}

function isDayHour(time, daily) {
  const t = new Date(time).getTime();
  const date = time.slice(0, 10);
  const idx = daily.time.indexOf(date);
  if (idx < 0) return true;
  const sunrise = new Date(daily.sunrise[idx]).getTime();
  const sunset = new Date(daily.sunset[idx]).getTime();
  return t >= sunrise && t < sunset;
}

function formatHour(value) {
  return new Date(value).toLocaleTimeString([], {hour:'numeric'});
}
function formatHourCompact(value) {
  return new Date(value).toLocaleTimeString([], {hour:'numeric'}).replace(' ', '');
}
function formatClock(value) {
  return new Date(value).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'});
}
function daylightLength(sunrise, sunset) {
  const mins = Math.round((new Date(sunset) - new Date(sunrise)) / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m daylight`;
}
function round(value) { return Math.round(Number(value)); }
function directionName(deg) {
  if (!Number.isFinite(Number(deg))) return '—';
  const names = ['N','NE','E','SE','S','SW','W','NW'];
  return `${names[Math.round(Number(deg) / 45) % 8]} · ${round(deg)}°`;
}
function setStatus(text, error = false) {
  els.statusMessage.textContent = text;
  els.statusMessage.classList.toggle('error', error);
}

async function searchLocations() {
  const term = els.locationSearch.value.trim();
  if (term.length < 2) {
    els.locationResults.innerHTML = '<div class="location-result"><span>Type at least two characters.</span></div>';
    return;
  }
  els.searchLocationButton.disabled = true;
  els.searchLocationButton.textContent = 'Searching…';
  try {
    const params = new URLSearchParams({name: term, count: '8', language: 'en', countryCode: 'CA', format: 'json'});
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
    if (!response.ok) throw new Error('Search failed');
    const data = await response.json();
    renderLocationResults(data.results || []);
  } catch (error) {
    console.error(error);
    els.locationResults.innerHTML = '<div class="location-result"><span>Could not search locations right now.</span></div>';
  } finally {
    els.searchLocationButton.disabled = false;
    els.searchLocationButton.textContent = 'Search';
  }
}

function renderLocationResults(results) {
  els.locationResults.innerHTML = '';
  if (!results.length) {
    els.locationResults.innerHTML = '<div class="location-result"><span>No Canadian locations found.</span></div>';
    return;
  }
  results.forEach((r) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'location-result';
    const secondary = [r.admin1, r.country].filter(Boolean).join(', ');
    button.innerHTML = `<strong>${escapeHtml(r.name)}</strong><span>${escapeHtml(secondary)}</span>`;
    button.addEventListener('click', () => {
      saveLocation({
        name: r.name,
        admin1: r.admin1 || '',
        country: r.country || 'Canada',
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
      });
      els.locationDialog.close();
      fetchWeather();
    });
    els.locationResults.appendChild(button);
  });
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>'"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
}

els.refreshButton.addEventListener('click', fetchWeather);
els.locationButton.addEventListener('click', () => {
  els.locationDialog.showModal();
  setTimeout(() => els.locationSearch.focus(), 30);
});
els.closeLocation.addEventListener('click', () => els.locationDialog.close());
els.locationDialog.addEventListener('click', (event) => {
  if (event.target === els.locationDialog) els.locationDialog.close();
});
els.searchLocationButton.addEventListener('click', searchLocations);
els.locationSearch.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') searchLocations();
});
els.dundasButton.addEventListener('click', () => {
  saveLocation(DEFAULT_LOCATION);
  els.locationDialog.close();
  fetchWeather();
});

setLocationHeader();
fetchWeather();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('service-worker.js').catch(() => {});
}
