const STORAGE_KEY = "service-line-dashboard-v2";

const criticalityRank = {
  "Mission Critical": 1,
  "Business Critical": 2,
  Operational: 3,
  Infrastructure: 4,
  Critical: 5,
  High: 6,
  Medium: 7,
  Low: 8,
};

const dashboardCriticalityOrder = ["Mission Critical", "Business Critical", "Operational", "Infrastructure"];

const defaultServiceLineSeeds = [
  { criticality: "Mission Critical", name: "Point of Sale Systems" },
  { criticality: "Mission Critical", name: "In Store Stock Management" },
  { criticality: "Mission Critical", name: "Stock Replenishment" },
  { criticality: "Mission Critical", name: "Gates Operations" },
  { criticality: "Mission Critical", name: "E-Commerce Systems" },
  { criticality: "Mission Critical", name: "Online Order Fulfilment" },
  { criticality: "Mission Critical", name: "Manufacturing" },
  { criticality: "Business Critical", name: "Operational Reporting" },
  { criticality: "Business Critical", name: "In Store Click & Collect" },
  { criticality: "Business Critical", name: "Payroll" },
  { criticality: "Operational", name: "In Store Ordering" },
  { criticality: "Operational", name: "In Store Unified Comms" },
  { criticality: "Operational", name: "In Store Print" },
  { criticality: "Operational", name: "Finance Operations" },
  { criticality: "Operational", name: "People Operations" },
  { criticality: "Operational", name: "Studio Operations" },
  { criticality: "Operational", name: "Customer Services Operations" },
  { criticality: "Operational", name: "Property Operations" },
  { criticality: "Operational", name: "Security Operations" },
  { criticality: "Infrastructure", name: "Core Network" },
  { criticality: "Infrastructure", name: "Hub Site Wi-Fi" },
  { criticality: "Infrastructure", name: "Store Connectivity" },
  { criticality: "Infrastructure", name: "Modern Workplace" },
];

function toId(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const defaultServiceLines = defaultServiceLineSeeds.map((line) => ({
  id: toId(line.name),
  name: line.name,
  criticality: line.criticality,
  status: "Green",
  owner: "Unassigned",
  lastUpdated: new Date().toISOString(),
  incidents: [],
}));

let isSharedView = false;
let serviceLines = loadData();

function loadData() {
  // Check for shared state in URL query param first
  const params = new URLSearchParams(window.location.search);
  const shared = params.get("state");
  if (shared) {
    try {
      const decoded = JSON.parse(atob(shared));
      if (Array.isArray(decoded) && decoded.length > 0) {
        isSharedView = true;
        return decoded;
      }
    } catch {
      // fall through to localStorage
    }
  }

  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return defaultServiceLines;
  }

  try {
    return JSON.parse(saved);
  } catch {
    return defaultServiceLines;
  }
}

function shareState() {
  const encoded = btoa(JSON.stringify(serviceLines));
  const url = `${location.origin}${location.pathname}?state=${encoded}#/dashboard`;
  navigator.clipboard.writeText(url).then(() => {
    alert("Shareable link copied to clipboard!");
  }).catch(() => {
    prompt("Copy this shareable link:", url);
  });
}

function persistData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(serviceLines));
}

function sortByCriticality(lines) {
  return [...lines].sort((a, b) => {
    const rankA = criticalityRank[a.criticality] ?? Number.MAX_SAFE_INTEGER;
    const rankB = criticalityRank[b.criticality] ?? Number.MAX_SAFE_INTEGER;
    const rankDiff = rankA - rankB;
    return rankDiff !== 0 ? rankDiff : a.name.localeCompare(b.name);
  });
}

function getRoute() {
  const hash = window.location.hash || "#/dashboard";
  const parts = hash.slice(2).split("/");

  if (parts[0] === "service" && parts[1]) {
    return { page: "service", id: parts[1] };
  }

  if (parts[0] === "admin") {
    return { page: "admin" };
  }

  return { page: "dashboard" };
}

function formatDate(iso) {
  return new Date(iso).toLocaleString();
}

function statusClass(status) {
  return `status-${status.toLowerCase()}`;
}

function updateNav(page) {
  document.getElementById("nav-dashboard").classList.toggle("active", page === "dashboard");
  document.getElementById("nav-admin").classList.toggle("active", page === "admin");
  // Hide admin and share controls when viewing a shared read-only link
  document.getElementById("nav-admin").style.display = isSharedView ? "none" : "";
  document.getElementById("share-btn").style.display = isSharedView ? "none" : "";
}

function renderDashboard() {
  const app = document.getElementById("app");
  const template = document.getElementById("dashboard-template");
  app.innerHTML = "";
  app.appendChild(template.content.cloneNode(true));

  if (isSharedView) {
    const banner = document.createElement("div");
    banner.className = "shared-banner";
    banner.textContent = "Read-only snapshot — data was shared at a point in time";
    document.getElementById("app").prepend(banner);
  }

  const groupsContainer = document.getElementById("criticality-groups");
  const rows = sortByCriticality(serviceLines);

  const groupedLines = rows.reduce((acc, line) => {
    if (!acc[line.criticality]) {
      acc[line.criticality] = [];
    }
    acc[line.criticality].push(line);
    return acc;
  }, {});

  const orderedCriticalities = [
    ...dashboardCriticalityOrder.filter((criticality) => groupedLines[criticality]),
    ...Object.keys(groupedLines).filter((criticality) => !dashboardCriticalityOrder.includes(criticality)),
  ];

  const maxTilesInAnyGroup = orderedCriticalities.reduce(
    (maxCount, criticality) => Math.max(maxCount, groupedLines[criticality].length),
    1
  );
  groupsContainer.style.setProperty("--tiles-per-row", String(maxTilesInAnyGroup));

  groupsContainer.innerHTML = orderedCriticalities
    .map(
      (criticality) => `
      <section class="criticality-card">
        <h3>${criticality}</h3>
        <div class="service-list">
          ${groupedLines[criticality]
            .map(
              (line) => `
              <article class="service-tile">
                <strong>${line.name}</strong>
                <a class="status-chip ${statusClass(line.status)}" href="#/service/${line.id}">${line.status}</a>
              </article>
            `
            )
            .join("")}
        </div>
      </section>
    `
    )
    .join("");
}

function renderServiceDetails(serviceId) {
  const line = serviceLines.find((item) => item.id === serviceId);
  const app = document.getElementById("app");

  if (!line) {
    app.innerHTML = `
      <section class="panel">
        <h2>Service not found</h2>
        <a class="btn btn-subtle" href="#/dashboard">Return to Dashboard</a>
      </section>
    `;
    return;
  }

  const template = document.getElementById("details-template");
  app.innerHTML = "";
  app.appendChild(template.content.cloneNode(true));

  document.getElementById("details-title").textContent = line.name;
  document.getElementById("details-meta").textContent = `Criticality: ${line.criticality} | Owner: ${line.owner} | Last updated: ${formatDate(line.lastUpdated)}`;

  const statusPill = document.getElementById("details-status-pill");
  statusPill.className = `status-pill ${statusClass(line.status)}`;
  statusPill.textContent = `${line.status} Status`;

  const list = document.getElementById("incident-list");
  if (line.incidents.length === 0) {
    list.innerHTML = "<p class='muted'>No open incidents for this service line.</p>";
    return;
  }

  list.innerHTML = line.incidents
    .map(
      (incident) => `
      <article class="incident-card">
        <div class="incident-head">
          <h4>${incident.title}</h4>
          <span class="severity severity-${incident.severity.toLowerCase()}">${incident.severity}</span>
        </div>
        <p>${incident.summary}</p>
        <small>Opened: ${formatDate(incident.openedAt)}</small>
      </article>
    `
    )
    .join("");
}

function fillAdminForm(line) {
  document.getElementById("status-input").value = line.status;
}

function renderAdminIncidentList(line) {
  const container = document.getElementById("admin-incident-list");

  if (line.incidents.length === 0) {
    container.innerHTML = "<p class='muted'>No incidents recorded for this service line.</p>";
    return;
  }

  container.innerHTML = line.incidents
    .map(
      (incident) => `
      <article class="incident-card">
        <div class="incident-head">
          <h4>${incident.title}</h4>
          <span class="severity severity-${incident.severity.toLowerCase()}">${incident.severity}</span>
        </div>
        <p>${incident.summary}</p>
        <small>Opened: ${formatDate(incident.openedAt)}</small>
        <button class="btn btn-danger" data-delete-incident="${incident.id}">Delete</button>
      </article>
    `
    )
    .join("");

  container.querySelectorAll("[data-delete-incident]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const incidentId = btn.getAttribute("data-delete-incident");
      line.incidents = line.incidents.filter((incident) => incident.id !== incidentId);
      line.lastUpdated = new Date().toISOString();
      persistData();
      renderAdminIncidentList(line);
    });
  });
}

function renderAdmin() {
  const app = document.getElementById("app");
  const template = document.getElementById("admin-template");
  app.innerHTML = "";
  app.appendChild(template.content.cloneNode(true));

  const serviceSelect = document.getElementById("service-select");
  const form = document.getElementById("service-form");
  const incidentForm = document.getElementById("incident-form");

  serviceSelect.innerHTML = sortByCriticality(serviceLines)
    .map((line) => `<option value="${line.id}">${line.name}</option>`)
    .join("");

  let activeLine = serviceLines.find((line) => line.id === serviceSelect.value) || serviceLines[0];

  function syncActiveLine() {
    activeLine = serviceLines.find((line) => line.id === serviceSelect.value) || serviceLines[0];
    fillAdminForm(activeLine);
    renderAdminIncidentList(activeLine);
  }

  syncActiveLine();

  serviceSelect.addEventListener("change", syncActiveLine);

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    activeLine.status = document.getElementById("status-input").value;
    activeLine.lastUpdated = new Date().toISOString();

    persistData();
    alert(`Saved updates for ${activeLine.name}.`);
  });

  incidentForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = document.getElementById("incident-title").value.trim();
    const severity = document.getElementById("incident-severity").value;
    const summary = document.getElementById("incident-summary").value.trim();

    if (!title || !summary) {
      return;
    }

    activeLine.incidents.unshift({
      id: crypto.randomUUID(),
      title,
      severity,
      summary,
      openedAt: new Date().toISOString(),
    });
    activeLine.lastUpdated = new Date().toISOString();

    persistData();
    incidentForm.reset();
    renderAdminIncidentList(activeLine);
  });
}

function render() {
  const route = getRoute();
  updateNav(route.page);

  if (route.page === "service") {
    renderServiceDetails(route.id);
    return;
  }

  if (route.page === "admin") {
    renderAdmin();
    return;
  }

  renderDashboard();
}

window.addEventListener("hashchange", render);
window.addEventListener("DOMContentLoaded", () => {
  if (!window.location.hash) {
    window.location.hash = "#/dashboard";
  }
  render();
});
