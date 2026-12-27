import { tiles, attribution } from './common.js';

const map = L.map('map').setView([54.5, -3.5], 5);
L.tileLayer(tiles, { maxZoom: 19, attribution }).addTo(map);
let marker;
let lastRequest = 0;
let pending = false;
document.getElementById('search').addEventListener('submit', async event => {
  event.preventDefault();
  const query = document.getElementById('query').value.trim();
  if (!query || pending) return;
  const message = document.getElementById('message');
  if (Date.now() - lastRequest < 1000) {
    message.textContent = 'Please wait a second before searching again.';
    return;
  }
  pending = true;
  lastRequest = Date.now();
  message.textContent = 'Searching…';
  document.getElementById('results').replaceChildren();
  try {
    const params = new URLSearchParams({ q: query, format: 'jsonv2', countrycodes: 'gb', limit: '5' });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
    if (!response.ok) throw new Error('Search is unavailable. Please try again later.');
    const results = await response.json();
    message.textContent = results.length ? 'Choose a result:' : 'No places found.';
    for (const result of results) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = result.display_name;
      button.addEventListener('click', () => {
        const point = [Number(result.lat), Number(result.lon)];
        if (marker) marker.remove();
        marker = L.marker(point).addTo(map).bindPopup(document.createTextNode(result.display_name)).openPopup();
        map.setView(point, 13);
      });
      item.append(button);
      document.getElementById('results').append(item);
    }
  } catch (error) {
    message.textContent = 'Search is unavailable. Please try again later.';
  } finally {
    pending = false;
  }
});
