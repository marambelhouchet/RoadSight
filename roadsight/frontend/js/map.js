import { api, home } from "./common.js";
if (!localStorage.getItem("rs_token")) location.href = "index.html";

document.querySelector("header a").href = home();
const map = L.map("map").setView([33.35, 10.5], 9); // Médenine
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap",
}).addTo(map);
const layer = L.layerGroup().addTo(map),
  segs = L.layerGroup().addTo(map);
const isAdmin = localStorage.getItem("rs_role") === "admin";
const gravColor = { elevee: "#d6362f", moyenne: "#e08a1e", faible: "#2f8f5b" };
const starColor = (n) =>
  ["", "#d6362f", "#e08a1e", "#f2c230", "#8bc34a", "#2f8f5b"][n] || "#888";

async function validate(id, statut) {
  await api("/detections/" + id, {
    method: "PATCH",
    body: JSON.stringify({ statut }),
  });
  refresh();
}
window.validate = validate;

async function refresh() {
  const q = new URLSearchParams();
  if (fClasse.value) q.set("classe", fClasse.value);
  if (fGrav.value) q.set("gravite", fGrav.value);
  const [dets, sg] = await Promise.all([
    api("/detections?" + q),
    api("/segments?usager=" + fUsager.value),
  ]);
  layer.clearLayers();
  segs.clearLayers();
  sg.forEach((s) =>
    L.geoJSON(s.geometry, {
      style: { color: starColor(s.etoiles), weight: 6, opacity: 0.8 },
    })
      .bindTooltip(`${s.route} PK ${s.pk_debut} · ${s.etoiles ?? "?"} ★`)
      .addTo(segs),
  );
  dets.forEach((d) =>
    L.circleMarker([d.lat, d.lon], {
      radius: 7,
      color: gravColor[d.gravite],
      fillOpacity: 0.8,
    })
      .bindPopup(
        `<b>${d.classe}</b> – gravité ${d.gravite}<br>Confiance ${d.confiance.toFixed(2)}<br>${new Date(d.horodatage).toLocaleString()}<br>Statut : ${d.statut}` +
          (d.image_url
            ? `<br><img src="/api${d.image_url}" width="160" alt="">`
            : "") +
          (isAdmin
            ? `<br><button onclick="validate(${d.id},'valide')">Valider</button> <button class="danger" onclick="validate(${d.id},'rejete')">Rejeter</button>`
            : ""),
      )
      .addTo(layer),
  );
  total.textContent = dets.length + " obstacles";
}
[fClasse, fGrav, fUsager].forEach((e) => (e.onchange = refresh));
refresh();
