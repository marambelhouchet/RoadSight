import { api, applyLang } from './common.js';
import { loadModel, detect } from './model.js';
import { enqueue, all, remove } from './queue.js';

applyLang();
const $ = id => document.getElementById(id);
const video = $('v'), overlay = $('overlay'), octx = overlay.getContext('2d');
const FPS = 12, CONF = 0.4, MIN_GAP_M = 15, MIN_GAP_S = 5;
let session, pos = null, wake, running = true, count = 0, distance = 0, lastPos = null;
const lastSent = [];

const haversine = (a, b) => {
  const R = 6371000, r = x => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const colorOf = s => s > 0.75 ? '#d6362f' : s > 0.55 ? '#e08a1e' : '#2f8f5b';
function beep() {
  const c = new AudioContext(), o = c.createOscillator();
  o.connect(c.destination); o.frequency.value = 880; o.start(); o.stop(c.currentTime + 0.12);
}

async function flush() {                     // synchronisation hors-ligne -> serveur
  if (!navigator.onLine) return;
  for (const d of await all()) {
    try { await api('/detections', { method: 'POST', body: JSON.stringify(d) }); await remove(d.client_id); }
    catch { break; }
  }
}

function cropOf(b) {                         // image recadrée (JPEG réduit) ; floutage : voir README (TODO)
  const c = document.createElement('canvas'); c.width = 224; c.height = 224;
  c.getContext('2d').drawImage(video, b.x, b.y, b.w, b.h, 0, 0, 224, 224);
  return c.toDataURL('image/jpeg', 0.7).split(',')[1];
}

async function report(b) {
  if (!pos) return;
  const now = Date.now();
  if (lastSent.some(s => s.classe === b.classe && now - s.t < MIN_GAP_S * 1000 && haversine(s.pos, pos) < MIN_GAP_M)) return;
  lastSent.push({ classe: b.classe, t: now, pos }); if (lastSent.length > 50) lastSent.shift();
  count++; $('cnt').textContent = count + ' détections';
  if (localStorage.getItem('rs_sound') !== 'off') beep();
  await enqueue({
    client_id: crypto.randomUUID(), session_id: session.id, classe: b.classe,
    confiance: +b.score.toFixed(3), lat: pos.lat, lon: pos.lon, cap: pos.cap, vitesse: pos.speed,
    horodatage: new Date().toISOString(), image_b64: cropOf(b),
  });
  flush();
}

async function loop() {
  while (running) {
    const t0 = performance.now();
    if (video.readyState >= 2) {
      const boxes = await detect(video, CONF);
      overlay.width = video.videoWidth; overlay.height = video.videoHeight;
      octx.lineWidth = 4; octx.font = '28px sans-serif';
      for (const b of boxes) {
        octx.strokeStyle = octx.fillStyle = colorOf(b.score);
        octx.strokeRect(b.x, b.y, b.w, b.h);
        octx.fillText(`${b.classe} ${b.score.toFixed(2)}`, b.x, Math.max(28, b.y - 6));
        report(b);
      }
    }
    await new Promise(r => setTimeout(r, Math.max(0, 1000 / FPS - (performance.now() - t0))));
  }
}

async function main() {
  if (!localStorage.getItem('rs_token')) return location.href = 'index.html';
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  video.srcObject = stream; await video.play();
  try { wake = await navigator.wakeLock.request('screen'); } catch {}           // F15
  navigator.geolocation.watchPosition(p => {
    pos = { lat: p.coords.latitude, lon: p.coords.longitude, cap: p.coords.heading, speed: p.coords.speed };
    if (lastPos) distance += haversine(lastPos, pos) / 1000; lastPos = pos;
    $('gps').textContent = 'GPS OK'; $('spd').textContent = Math.round((p.coords.speed || 0) * 3.6) + ' km/h';
  }, () => { $('gps').textContent = 'GPS perdu'; }, { enableHighAccuracy: true, maximumAge: 1000 });
  navigator.getBattery?.().then(b => { $('bat').textContent = Math.round(b.level * 100) + '%'; });
  const net = () => { $('net').textContent = navigator.onLine ? 'En ligne' : 'Hors ligne'; };
  net(); addEventListener('online', () => { net(); flush(); }); addEventListener('offline', net);

  session = await api('/sessions', { method: 'POST',
    body: JSON.stringify({ appareil: navigator.userAgent.slice(0, 120), version_modele: 'v0' }) });
  await loadModel(); flush(); loop();
}

$('stop').onclick = async () => {
  running = false; wake?.release(); video.srcObject?.getTracks().forEach(t => t.stop());
  await flush();
  await api(`/sessions/${session.id}/end?distance_km=${distance.toFixed(2)}`, { method: 'POST' });
  location.href = 'user.html';
};
main().catch(e => { alert('Impossible de démarrer : ' + e.message); });