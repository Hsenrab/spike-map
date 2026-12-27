import { tiles, attribution, shape, popup, records, showError } from './common.js';

const map = L.map('map').setView([54.5, -3.5], 5);
L.tileLayer(tiles, { maxZoom: 19, attribution }).addTo(map);
const clusters = new L.MarkerClusterGroup({ showCoverageOnHover: false });
map.addLayer(clusters);

records().then(items => {
  for (const item of items) {
    const icon = L.divIcon({
      className: 'marker-icon',
      html: `<span class="shape ${shape(item)}"></span>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
    clusters.addLayer(L.marker([item.lat, item.lon], { icon, title: item.title }).bindPopup(popup(item)));
  }
  if (items.length) map.fitBounds(clusters.getBounds(), { padding: [25, 25], maxZoom: 14 });
}).catch(showError);
