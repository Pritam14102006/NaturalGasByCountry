const gasData = [
  { rank: 1, country: "Russian Federation", reserveTcf: 1320.5, region: "Eurasia", code: "RU" },
  { rank: 2, country: "Iran", reserveTcf: 1199.1, region: "Middle East", code: "IR" },
  { rank: 3, country: "Qatar", reserveTcf: 805.6, region: "Middle East", code: "QA" },
  { rank: 4, country: "Turkmenistan", reserveTcf: 400, region: "Central Asia", code: "TM" },
  { rank: 5, country: "United States", reserveTcf: 324.2, region: "North America", code: "US" },
  { rank: 6, country: "China", reserveTcf: 296.6, region: "Asia Pacific", code: "CN" },
  { rank: 7, country: "Venezuela", reserveTcf: 221.1, region: "South America", code: "VE" },
  { rank: 8, country: "Saudi Arabia", reserveTcf: 215.1, region: "Middle East", code: "SA" },
  { rank: 9, country: "United Arab Emirates", reserveTcf: 213.9, region: "Middle East", code: "AE" },
  { rank: 10, country: "Nigeria", reserveTcf: 206.5, region: "Africa", code: "NG" },
  { rank: 11, country: "Iraq", reserveTcf: 124.8, region: "Middle East", code: "IQ" },
  { rank: 12, country: "Azerbaijan", reserveTcf: 97.2, region: "Eurasia", code: "AZ" },
  { rank: 13, country: "Australia", reserveTcf: 91.6, region: "Asia Pacific", code: "AU" },
  { rank: 14, country: "Canada", reserveTcf: 85.1, region: "North America", code: "CA" },
  { rank: 15, country: "Algeria", reserveTcf: 80.6, region: "Africa", code: "DZ" },
  { rank: 16, country: "Kazakhstan", reserveTcf: 78.6, region: "Central Asia", code: "KZ" },
  { rank: 17, country: "Egypt", reserveTcf: 71.2, region: "Africa", code: "EG" },
  { rank: 51, country: "Germany", reserveTcf: 0.7, region: "Europe", code: "DE" }
];

const els = {
  searchInput: document.getElementById("searchInput"),
  regionSelect: document.getElementById("regionSelect"),
  sortSelect: document.getElementById("sortSelect"),
  unitToggle: document.getElementById("unitToggle"),
  replayBtn: document.getElementById("replayBtn"),
  kpis: document.getElementById("kpis"),
  barChart: document.getElementById("barChart"),
  dataTableBody: document.getElementById("dataTableBody"),
  resultCount: document.getElementById("resultCount"),
  regionGrid: document.getElementById("regionGrid"),
  top3Copy: document.getElementById("top3Copy"),
  liveTime: document.getElementById("live-time"),
  reserveHead: document.getElementById("reserveHead")
};

const state = {
  query: "",
  region: "All Regions",
  sort: "reserve_desc",
  unit: "tcf"
};

const TCF_TO_TCM = 0.0283168;

init();

function init() {
  fillRegionOptions();
  bindEvents();
  updateClock();
  setInterval(updateClock, 1000);
  render();
}

function fillRegionOptions() {
  const regions = ["All Regions", ...new Set(gasData.map((d) => d.region))];
  els.regionSelect.innerHTML = regions
    .map((region) => `<option value="${region}">${region}</option>`)
    .join("");
}

function bindEvents() {
  els.searchInput.addEventListener("input", (e) => {
    state.query = e.target.value.trim().toLowerCase();
    render();
  });

  els.regionSelect.addEventListener("change", (e) => {
    state.region = e.target.value;
    render();
  });

  els.sortSelect.addEventListener("change", (e) => {
    state.sort = e.target.value;
    render();
  });

  els.unitToggle.addEventListener("change", (e) => {
    state.unit = e.target.value;
    render();
  });

  els.replayBtn.addEventListener("click", () => {
    const fills = els.barChart.querySelectorAll(".bar-fill");
    fills.forEach((f) => {
      f.style.width = "0%";
    });
    requestAnimationFrame(() => {
      fills.forEach((f) => {
        f.style.width = `${f.dataset.width}%`;
      });
    });
  });
}

function render() {
  const filtered = getFilteredData();
  renderKpis(filtered);
  renderBarChart(filtered);
  renderRegionGrid(filtered);
  renderTable(filtered);
  renderHighlights();
}

function getFilteredData() {
  const filtered = gasData.filter((d) => {
    const passQuery = d.country.toLowerCase().includes(state.query);
    const passRegion = state.region === "All Regions" || d.region === state.region;
    return passQuery && passRegion;
  });

  filtered.sort((a, b) => {
    if (state.sort === "reserve_desc") return b.reserveTcf - a.reserveTcf;
    if (state.sort === "reserve_asc") return a.reserveTcf - b.reserveTcf;
    if (state.sort === "rank_asc") return a.rank - b.rank;
    return a.country.localeCompare(b.country);
  });

  return filtered;
}

function renderKpis(data) {
  const total = data.reduce((sum, d) => sum + d.reserveTcf, 0);
  const topItem = data[0];
  const top3 = [...gasData].sort((a, b) => b.reserveTcf - a.reserveTcf).slice(0, 3);
  const top3Total = top3.reduce((sum, d) => sum + d.reserveTcf, 0);

  const cards = [
    {
      label: "Visible Reserves",
      value: formatReserve(total)
    },
    {
      label: "Countries Visible",
      value: String(data.length)
    },
    {
      label: "Current Leader",
      value: topItem ? topItem.country : "N/A"
    },
    {
      label: "Top 3 Combined",
      value: formatReserve(top3Total)
    }
  ];

  els.kpis.innerHTML = cards
    .map(
      (card) => `
        <article class="kpi-card">
          <p>${card.label}</p>
          <h3>${card.value}</h3>
        </article>
      `
    )
    .join("");
}

function renderBarChart(data) {
  if (!data.length) {
    els.barChart.innerHTML = "<p>No countries match the selected filters.</p>";
    els.resultCount.textContent = "0 results";
    return;
  }

  const maxValue = Math.max(...data.map((d) => d.reserveTcf));
  els.resultCount.textContent = `${data.length} result${data.length === 1 ? "" : "s"}`;

  els.barChart.innerHTML = data
    .map((d) => {
      const width = (d.reserveTcf / maxValue) * 100;
      return `
        <div class="bar-row">
          <div class="country"><span class="country-code">${d.code}</span><span>${d.country}</span></div>
          <div class="bar-track">
            <div class="bar-fill" data-width="${width.toFixed(2)}" style="width:${width.toFixed(2)}%"></div>
          </div>
          <div class="bar-value">${formatReserve(d.reserveTcf)}</div>
          <div class="bar-rank">#${d.rank}</div>
        </div>
      `;
    })
    .join("");
}

function renderRegionGrid(data) {
  if (!data.length) {
    els.regionGrid.innerHTML = "<p>No regional data for current filters.</p>";
    return;
  }

  const total = data.reduce((sum, d) => sum + d.reserveTcf, 0);
  const byRegion = data.reduce((acc, item) => {
    acc[item.region] = (acc[item.region] || 0) + item.reserveTcf;
    return acc;
  }, {});

  const regionRows = Object.entries(byRegion).sort((a, b) => b[1] - a[1]);
  els.regionGrid.innerHTML = regionRows
    .map(([region, reserve]) => {
      const pct = total ? (reserve / total) * 100 : 0;
      return `
        <article class="region-card">
          <strong>${region}</strong>
          <div class="mini-track">
            <div class="mini-fill" style="width:${pct.toFixed(1)}%"></div>
          </div>
          <div class="mini-meta">
            <span>${formatReserve(reserve)}</span>
            <span>${pct.toFixed(1)}%</span>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderTable(data) {
  if (!data.length) {
    els.dataTableBody.innerHTML = "";
    return;
  }

  els.reserveHead.textContent = state.unit === "tcf" ? "Reserves (Tcf)" : "Reserves (Tcm)";
  els.dataTableBody.innerHTML = data
    .map(
      (d) => `
        <tr>
          <td>${d.rank}</td>
          <td><span class="country-code">${d.code}</span> ${d.country}</td>
          <td>${d.region}</td>
          <td>${formatReserve(d.reserveTcf)}</td>
        </tr>
      `
    )
    .join("");
}

function renderHighlights() {
  const allTotal = gasData.reduce((sum, d) => sum + d.reserveTcf, 0);
  const top3Total = [...gasData]
    .sort((a, b) => b.reserveTcf - a.reserveTcf)
    .slice(0, 3)
    .reduce((sum, d) => sum + d.reserveTcf, 0);
  const share = (top3Total / allTotal) * 100;

  els.top3Copy.textContent = `Russia, Iran, and Qatar hold ${formatReserve(top3Total)} combined in this dataset, around ${share.toFixed(
    1
  )}% of listed reserves and more than half of global proven reserves per the source post.`;
}

function updateClock() {
  const now = new Date();
  els.liveTime.textContent = now.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function formatReserve(valueTcf) {
  if (state.unit === "tcf") {
    return `${valueTcf.toLocaleString(undefined, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    })} Tcf`;
  }

  const tcm = valueTcf * TCF_TO_TCM;
  return `${tcm.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} Tcm`;
}
