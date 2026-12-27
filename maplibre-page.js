import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { tiles, attribution, shape, popup, records, showError } from './common.js';

const map = new maplibregl.Map({
  container: 'map',
  center: [-3.5, 54.5],
  zoom: 5,
  style: {
    version: 8,
    sources: { osm: { type: 'raster', tiles: [tiles], tileSize: 256, attribution, maxzoom: 19 } },
    layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#e6ebe7' } },
      { id: 'osm', type: 'raster', source: 'osm' }]
  }
});
map.addControl(new maplibregl.NavigationControl(), 'top-right');

Promise.all([records(), new Promise(resolve => map.once('load', resolve))]).then(([items]) => {
  for (const [name, colour] of [['circle', '#2c7a4b'], ['square', '#777777'], ['triangle', '#a45b20']]) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = colour;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (name === 'circle') ctx.arc(16, 16, 12, 0, Math.PI * 2);
    else if (name === 'square') ctx.rect(4, 4, 24, 24);
    else { ctx.moveTo(16, 3); ctx.lineTo(29, 28); ctx.lineTo(3, 28); ctx.closePath(); }
    ctx.fill();
    ctx.stroke();
    map.addImage(name, ctx.getImageData(0, 0, 32, 32));
  }
  map.addSource('records', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: items.map(item => ({
      type: 'Feature', properties: { ...item, shape: shape(item) },
      geometry: { type: 'Point', coordinates: [item.lon, item.lat] }
    })) },
    cluster: true, clusterRadius: 50, clusterMaxZoom: 16
  });
  map.addLayer({
    id: 'points', type: 'symbol', source: 'records', filter: ['!', ['has', 'point_count']],
    layout: { 'icon-image': ['get', 'shape'], 'icon-size': 0.75, 'icon-allow-overlap': true }
  });
  map.on('click', 'points', event => {
    const feature = event.features[0];
    new maplibregl.Popup().setLngLat(feature.geometry.coordinates).setDOMContent(popup(feature.properties)).addTo(map);
  });
  map.on('mouseenter', 'points', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'points', () => { map.getCanvas().style.cursor = ''; });

  const markers = new Map();
  function updateClusters() {
    if (!map.isSourceLoaded('records')) return;
    const visible = new Set();
    for (const feature of map.querySourceFeatures('records')) {
      if (!feature.properties.cluster) continue;
      const id = feature.properties.cluster_id;
      visible.add(id);
      if (markers.has(id)) continue;
      const button = document.createElement('button');
      button.className = 'cluster-count';
      button.textContent = feature.properties.point_count_abbreviated;
      button.setAttribute('aria-label', `${feature.properties.point_count} records; zoom in`);
      button.addEventListener('click', async () => {
        const zoom = await map.getSource('records').getClusterExpansionZoom(id);
        map.easeTo({ center: feature.geometry.coordinates, zoom });
      });
      markers.set(id, new maplibregl.Marker({ element: button }).setLngLat(feature.geometry.coordinates).addTo(map));
    }
    for (const [id, marker] of markers) {
      if (!visible.has(id)) { marker.remove(); markers.delete(id); }
    }
  }
  map.on('data', event => { if (event.sourceId === 'records') updateClusters(); });
  map.on('move', updateClusters);
  if (items.length) {
    const bounds = new maplibregl.LngLatBounds();
    items.forEach(item => bounds.extend([item.lon, item.lat]));
    map.fitBounds(bounds, { padding: 25, maxZoom: 14, duration: 0 });
  }
  updateClusters();
}).catch(showError);
