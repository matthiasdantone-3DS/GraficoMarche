const bcrypt = (window.dcodeIO && window.dcodeIO.bcrypt) || window.bcrypt;

// Logica dell'app: scelte, account locale (bcrypt), grafico, download.

const STORAGE_CHOICES = "gm_choices";
const STORAGE_USERS = "gm_users";
const STORAGE_CURRENT = "gm_current_user";

let chartInstance = null;
let currentUser = null;

// ---------- Utility ----------
function $(sel){ return document.querySelector(sel); }
function $all(sel){ return document.querySelectorAll(sel); }
function setStatus(el, msg, ok){ el.textContent = msg; el.classList.remove("ok","err"); if (ok===true) el.classList.add("ok"); if (ok===false) el.classList.add("err"); }

function loadChoices() {
  try { return JSON.parse(localStorage.getItem(STORAGE_CHOICES) || "{}"); }
  catch(e){ return {}; }
}
function saveChoices(c) { localStorage.setItem(STORAGE_CHOICES, JSON.stringify(c)); }

function loadUsers() {
  try { return JSON.parse(localStorage.getItem(STORAGE_USERS) || "{}"); }
  catch(e){ return {}; }
}
function saveUsers(u) { localStorage.setItem(STORAGE_USERS, JSON.stringify(u)); }

// ---------- Account ----------
function initAuth() {
  const stored = localStorage.getItem(STORAGE_CURRENT);
  if (stored) currentUser = stored;
  updateAuthUI();
}

function updateAuthUI() {
  const status = $("#authStatus");
  const logout = $("#btnLogout");
  if (currentUser) {
    setStatus(status, "Accesso effettuato come: " + currentUser, true);
    logout.classList.remove("hidden");
  } else {
    setStatus(status, "Nessun accesso. Puoi usare l'app anche senza account.", null);
    logout.classList.add("hidden");
  }
}

$("#btnAccount").addEventListener("click", () => {
  $("#auth").classList.toggle("hidden");
});

$("#formRegister").addEventListener("submit", (e) => {
  e.preventDefault();
  const u = $("#regUser").value.trim();
  const p = $("#regPass").value;
  if (!u || !p) { setStatus($("#authStatus"), "Compila tutti i campi.", false); return; }
  const users = loadUsers();
  if (users[u]) { setStatus($("#authStatus"), "Utente gia esistente.", false); return; }
  // Hash bcrypt con salt (bcryptjs genera salt internamente)
  const hash = bcrypt.hashSync(p, 10);
  users[u] = hash;
  saveUsers(users);
  currentUser = u;
  localStorage.setItem(STORAGE_CURRENT, u);
  updateAuthUI();
  setStatus($("#authStatus"), "Account creato e accesso effettuato.", true);
});

$("#formLogin").addEventListener("submit", (e) => {
  e.preventDefault();
  const u = $("#loginUser").value.trim();
  const p = $("#loginPass").value;
  const users = loadUsers();
  if (!users[u]) { setStatus($("#authStatus"), "Utente non trovato.", false); return; }
  const ok = bcrypt.compareSync(p, users[u]);
  if (!ok) { setStatus($("#authStatus"), "Password errata.", false); return; }
  currentUser = u;
  localStorage.setItem(STORAGE_CURRENT, u);
  updateAuthUI();
  setStatus($("#authStatus"), "Accesso effettuato.", true);
});

$("#btnLogout").addEventListener("click", () => {
  currentUser = null;
  localStorage.removeItem(STORAGE_CURRENT);
  updateAuthUI();
});

// ---------- Scelte ----------
function renderCategories() {
  const container = $("#categories");
  container.innerHTML = "";
  const choices = loadChoices();
  CATEGORIES.forEach(cat => {
    const div = document.createElement("div");
    div.className = "category";
    const opts = cat.brands.map(b => `<option value="${b}">${b}</option>`).join("");
    div.innerHTML = `
      <h3>${cat.label}</h3>
      <div class="row">
        <label>Marca preferita
          <select data-cat="${cat.key}">
            <option value="">-- scegli --</option>
            ${opts}
          </select>
        </label>
      </div>
      <div class="chosen" id="chosen-${cat.key}"></div>
    `;
    container.appendChild(div);
    const sel = div.querySelector("select");
    if (choices[cat.key]) {
      sel.value = choices[cat.key];
    }
    sel.addEventListener("change", () => {
      const c = loadChoices();
      if (sel.value) c[cat.key] = sel.value; else delete c[cat.key];
      saveChoices(c);
      updateChosen(cat.key, sel.value);
    });
    updateChosen(cat.key, sel.value);
  });
}

function updateChosen(catKey, brand) {
  const el = $("#chosen-" + catKey);
  if (!el) return;
  if (brand) el.textContent = "Scelta attuale: " + brand;
  else el.textContent = "Nessuna scelta.";
}

// ---------- Community tables ----------
function renderCommunity() {
  const container = $("#communityTables");
  container.innerHTML = "";
  CATEGORIES.forEach(cat => {
    const div = document.createElement("div");
    div.className = "community-table";
    const total = communityTotal(cat.key);
    const rows = cat.brands.map(b => {
      const cnt = COMMUNITY[cat.key][b] || 0;
      const pct = total ? Math.round(cnt/total*100) : 0;
      return `<tr><td>${b}</td><td>${cnt}</td><td>${pct}%</td></tr>`;
    }).join("");
    div.innerHTML = `
      <h4>${cat.label}</h4>
      <table><thead><tr><th>Marca</th><th>Voti</th><th>%</th></tr></thead><tbody>${rows}</tbody></table>
    `;
    container.appendChild(div);
  });
}

// ---------- Grafico ----------
function generateChart() {
  const choices = loadChoices();
  const missing = CATEGORIES.filter(c => !choices[c.key]);
  if (missing.length) {
    setStatus($("#choicesStatus"), "Scegli una marca per ogni categoria prima di generare il grafico. Mancano: " + missing.map(m=>m.label).join(", "), false);
    return;
  }
  setStatus($("#choicesStatus"), "Grafico generato.", true);

  const labels = CATEGORIES.map(c => c.label);
  // Serie 1: community % per la marca scelta dall'utente
  const communityPct = CATEGORIES.map(c => communityPercent(c.key, choices[c.key]));
  // Serie 2: 100% riferimento (tua scelta)
  const you = CATEGORIES.map(() => 100);

  const ctx = $("#chart").getContext("2d");
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Tu (scelta = 100%)",
          data: you,
          backgroundColor: "rgba(37,99,235,0.7)",
          borderColor: "#2563eb",
          borderWidth: 1
        },
        {
          label: "Community: % che ha scelto la stessa marca",
          data: communityPct,
          backgroundColor: "rgba(245,158,11,0.7)",
          borderColor: "#f59e0b",
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: { display: true, text: "Marche preferite: tu vs community" },
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            afterLabel: function(ctx) {
              const idx = ctx.dataIndex;
              const cat = CATEGORIES[idx];
              const brand = choices[cat.key];
              const top = topBrand(cat.key);
              return "La tua marca: " + brand + " | Top community: " + top;
            }
          }
        }
      },
      scales: {
        y: { beginAtZero: true, max: 100, title: { display: true, text: "Percentuale (%)" } }
      }
    }
  });

  // Legenda testuale
  const legend = $("#chartLegend");
  let html = "<ul>";
  CATEGORIES.forEach(c => {
    const brand = choices[c.key];
    const pct = communityPercent(c.key, brand);
    const top = topBrand(c.key);
    html += `<li><strong>${c.label}</strong>: tu hai scelto <em>${brand}</em> (${pct}% della community). Top community: <em>${top}</em> (${communityPercent(c.key, top)}%).</li>`;
  });
  html += "</ul>";
  legend.innerHTML = html;

  $("#chart-section").classList.remove("hidden");
  $("#chart-section").scrollIntoView({ behavior: "smooth" });
}

function topBrand(catKey) {
  const o = COMMUNITY[catKey];
  let best = null, max = -1;
  for (const b in o) { if (o[b] > max) { max = o[b]; best = b; } }
  return best;
}

$("#btnGenerate").addEventListener("click", generateChart);

$("#btnReset").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_CHOICES);
  renderCategories();
  $("#chart-section").classList.add("hidden");
  setStatus($("#choicesStatus"), "Scelte resettate.", true);
});

// ---------- Download PNG ----------
$("#btnDownload").addEventListener("click", () => {
  const canvas = $("#chart");
  if (!canvas) return;
  const link = document.createElement("a");
  link.download = "grafico-marche.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  initAuth();
  renderCategories();
  renderCommunity();
});