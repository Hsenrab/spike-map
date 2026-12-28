import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { records, showError } from './common.js';

export function createMap(items, useOpenFreeMap) {
  items = items.filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lon));
  const rasterStyle = {
    version: 8,
    sources: { osm: {
      type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxzoom: 19
    } },
    layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#e6ebe7' } },
      { id: 'osm', type: 'raster', source: 'osm' }]
  };
  const map = new maplibregl.Map({
    container: 'map',
    center: [-3.5, 54.5],
    zoom: 5,
    attributionControl: false,
    style: useOpenFreeMap ? 'https://tiles.openfreemap.org/styles/liberty' : rasterStyle
  });
  map.addControl(new maplibregl.AttributionControl({ compact: false }));
  map.addControl(new maplibregl.NavigationControl(), 'top-right');
  let followingLayout = true;
  let observer;
  function stopFollowingLayout() {
    followingLayout = false;
    observer?.disconnect();
  }

  map.once('load', () => {
  const shape = record => record.type === 'Activity' ? 'triangle' : record.status === 'Done' ? 'square' : 'circle';
  function popup(record) {
    const content = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = record.title;
    const status = document.createElement('p');
    status.textContent = record.status;
    const link = document.createElement('a');
    link.href = '#';
    link.textContent = 'Open';
    content.append(title, status, link);
    return content;
  }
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
    map.addImage(`yonder-${name}`, ctx.getImageData(0, 0, 32, 32));
  }
  map.addSource('yonder-records', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: items.map(item => ({
      type: 'Feature', properties: { ...item, shape: shape(item) },
      geometry: { type: 'Point', coordinates: [item.lon, item.lat] }
    })) },
    cluster: true, clusterRadius: 50, clusterMaxZoom: 16
  });
  map.addLayer({
    id: 'yonder-points', type: 'symbol', source: 'yonder-records', filter: ['!', ['has', 'point_count']],
    layout: { 'icon-image': ['concat', 'yonder-', ['get', 'shape']], 'icon-size': 0.75, 'icon-allow-overlap': true }
  });
  map.on('click', 'yonder-points', event => {
    const feature = event.features[0];
    new maplibregl.Popup().setLngLat(feature.geometry.coordinates).setDOMContent(popup(feature.properties)).addTo(map);
  });
  map.on('mouseenter', 'yonder-points', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'yonder-points', () => { map.getCanvas().style.cursor = ''; });

  const markers = new Map();
  function updateClusters() {
    if (!map.isSourceLoaded('yonder-records')) return;
    const visible = new Set();
    for (const feature of map.querySourceFeatures('yonder-records')) {
      if (!feature.properties.cluster) continue;
      const id = feature.properties.cluster_id;
      visible.add(id);
      if (markers.has(id)) continue;
      const button = document.createElement('button');
      button.className = 'cluster-count';
      button.textContent = feature.properties.point_count_abbreviated;
      button.setAttribute('aria-label', `${feature.properties.point_count} records; zoom in`);
      button.addEventListener('click', async () => {
        stopFollowingLayout();
        const zoom = await map.getSource('yonder-records').getClusterExpansionZoom(id);
        map.easeTo({ center: feature.geometry.coordinates, zoom });
      });
      markers.set(id, new maplibregl.Marker({ element: button }).setLngLat(feature.geometry.coordinates).addTo(map));
    }
    for (const [id, marker] of markers) {
      if (!visible.has(id)) { marker.remove(); markers.delete(id); }
    }
  }
  map.on('data', event => { if (event.sourceId === 'yonder-records') updateClusters(); });
  map.on('move', updateClusters);
  if (items.length) {
    const bounds = new maplibregl.LngLatBounds();
    items.forEach(item => bounds.extend([item.lon, item.lat]));
    const fit = () => {
      if (!followingLayout) return;
      map.resize();
      map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 0 });
    };
    observer = new ResizeObserver(() => requestAnimationFrame(fit));
    observer.observe(map.getContainer());
    map.on('movestart', event => {
      if (event.originalEvent) stopFollowingLayout();
    });
    fit();
  }
  updateClusters();
  });
  return map;
}

records().then(items => createMap(items, document.getElementById('map').dataset.basemap === 'openfreemap')).catch(showError);
