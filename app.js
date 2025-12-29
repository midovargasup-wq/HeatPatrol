import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

// 🔥 Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyAx_jhXzbxlooV-v5eN86Wi9wjhmLFYg-0",
  databaseURL: "https://heatpatrol-1b643-default-rtdb.asia-southeast1.firebasedatabase.app"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ================= DOM ELEMENTS =================
const tempEl = document.getElementById("temp");
const humEl = document.getElementById("hum");
const hiEl = document.getElementById("hi");
const storageEl = document.getElementById("storage");
const latEl = document.getElementById("lat");
const lngEl = document.getElementById("lng");
const altEl = document.getElementById("alt");
const statusBadge = document.getElementById("statusBadge");

// ================= SAFE NUMBER CONVERTER =================
function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// ================= MAP (LEAFLET) =================
let map, marker;

function updateMap(lat, lng) {
  if (!map) {
    map = L.map("map").setView([lat, lng], 15);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors"
    }).addTo(map);

    marker = L.marker([lat, lng]).addTo(map);
  } else {
    marker.setLatLng([lat, lng]);
    map.setView([lat, lng], 15);
  }
}

// ================= CHART.JS =================
const ctx = document.getElementById("hiChart").getContext("2d");
let hiData = [];

const chart = new Chart(ctx, {
  type: "line",
  data: {
    labels: [],
    datasets: [{
      label: "Heat Index (°C)",
      data: [],
      borderWidth: 2,
      tension: 0.3
    }]
  },
  options: {
    responsive: true,
    animation: false,
    scales: {
      y: {
        suggestedMin: 20,
        suggestedMax: 60,
        ticks: {
          callback: value => value.toFixed(2)
        }
      }
    }
  }
});

// ================= STATUS LOGIC =================
function getHeatStatus(hi) {
  if (hi <= 26) return "SAFE";
  if (hi <= 32) return "CAUTION";
  if (hi <= 41) return "EXTREME CAUTION";
  if (hi <= 51) return "DANGER";
  return "EXTREME DANGER";
}

// ================= FIREBASE LISTENER =================
onValue(ref(db, "sensorData"), snap => {
  const d = snap.val();
  if (!d) return;

  const temp = num(d.temperature);
  const hum  = num(d.humidity);
  const hi   = num(d.heatIndex);
  const lat  = num(d.latitude);
  const lng  = num(d.longitude);
  const alt  = num(d.altitude);

  // ---- Display values ----
  tempEl.textContent = temp !== null ? temp.toFixed(2) : "--";
  humEl.textContent  = hum  !== null ? hum.toFixed(2)  : "--";
  hiEl.textContent   = hi   !== null ? hi.toFixed(2)   : "--";

  storageEl.textContent = d.storageUnlocked ? "UNLOCKED" : "LOCKED";

  latEl.textContent = lat !== null ? lat.toFixed(6) : "--";
  lngEl.textContent = lng !== null ? lng.toFixed(6) : "--";
  altEl.textContent = alt !== null ? alt.toFixed(1) : "--";

  // ---- Status badge ----
  const status = getHeatStatus(hi ?? 0);
  statusBadge.textContent = status;
  statusBadge.className = "status " + status.toLowerCase().replace(/\s/g, "-");

  // ---- Map ----
  if (d.gpsFix && lat !== null && lng !== null) {
    updateMap(lat, lng);
  }

  // ---- Chart (rounded values only) ----
  hiData.push(hi !== null ? Number(hi.toFixed(2)) : 0);
  if (hiData.length > 10) hiData.shift();

  chart.data.labels = hiData.map((_, i) => i + 1);
  chart.data.datasets[0].data = hiData;
  chart.update("none");
});

// ================= CLOCK =================
setInterval(() => {
  const now = new Date();
  document.getElementById("time").textContent =
    now.toLocaleTimeString("en-US", { timeZone: "Asia/Manila" });
  document.getElementById("date").textContent = now.toDateString();
}, 1000);
