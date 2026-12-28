export const tiles = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export function shape(record) {
  return record.type === 'Activity' ? 'triangle' : record.status === 'Done' ? 'square' : 'circle';
}

export function popup(record) {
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

export async function records() {
  const response = await fetch('data/sample.json');
  if (!response.ok) throw new Error('Could not load sample records.');
  const all = await response.json();
  const located = [];
  for (const record of all) {
    const hasLocation = Number.isFinite(record.lat) && Number.isFinite(record.lon);
    if (hasLocation) located.push(record);
    const item = document.createElement('li');
    item.textContent = `${record.title} — ${record.type}, ${record.status}`;
    document.getElementById(hasLocation ? 'located' : 'unlocated').append(item);
  }
  document.getElementById('message').textContent = `${located.length} mapped; ${all.length - located.length} without a location.`;
  return located;
}

export function showError(error) {
  document.getElementById('message').textContent = error.message;
  document.getElementById('message').className = 'error';
}
