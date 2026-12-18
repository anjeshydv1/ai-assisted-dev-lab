(() => {
  "use strict";

  const COLUMN = {
    timestamp: "Timestamp",
    section: "Section",
    sleep: "Hours of sleep last night",
    drink: "Tea, coffee or neither",
    food: "Biryani, dosa or pizza, if you could only eat one forever?",
    language: "Favourite programming language",
    python: "How comfortable are you with python",
    ai: "Do you already use AI tools for coding?",
    git: "How familiar are you with Git",
    screen: "Daily screen time in hours",
    commute: "Commute to college in minutes",
    movie: "Favorite movie watched in 2026",
    ipl: "Favourite IPL team",
    music: "How do you listen to music?",
    singer: "Favourite singer",
    minutes: "How many minutes did you listen to music in your most recent Wrapped (Spotify or YouTube Music) - optional"
  };
  const DISPLAY_COLUMNS = [
    COLUMN.timestamp, COLUMN.section, COLUMN.sleep, COLUMN.drink, COLUMN.food,
    COLUMN.language, COLUMN.python, COLUMN.ai, COLUMN.git, COLUMN.screen,
    COLUMN.commute, COLUMN.movie, COLUMN.ipl, COLUMN.music, COLUMN.singer, COLUMN.minutes
  ];
  const SHORT_HEADERS = {
    [COLUMN.timestamp]: "Submitted",
    [COLUMN.section]: "Section",
    [COLUMN.sleep]: "Sleep (h)",
    [COLUMN.drink]: "Drink",
    [COLUMN.food]: "Food",
    [COLUMN.language]: "Language",
    [COLUMN.python]: "Python (1–5)",
    [COLUMN.ai]: "AI coding",
    [COLUMN.git]: "Git (1–5)",
    [COLUMN.screen]: "Screen (h)",
    [COLUMN.commute]: "Commute (min)",
    [COLUMN.movie]: "Movie",
    [COLUMN.ipl]: "IPL team",
    [COLUMN.music]: "Music app(s)",
    [COLUMN.singer]: "Singer",
    [COLUMN.minutes]: "Wrapped (min)"
  };
  const FILTER_COLUMNS = {
    ai: COLUMN.ai,
    language: COLUMN.language,
    ipl: COLUMN.ipl,
    food: COLUMN.food,
    drink: COLUMN.drink,
    music: COLUMN.music,
    singer: COLUMN.singer
  };
  const PALETTE = ["#9b77f5", "#f078bb", "#58a6f6", "#37c3cf", "#f3a65c", "#62c99b", "#7d87a8", "#dbd06d"];
  const chartInstances = {};
  let allRows = [];
  let headers = [];
  let filteredRows = [];
  let currentPage = 1;
  let sortColumn = COLUMN.timestamp;
  let sortDirection = "asc";
  let toastTimer;

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const normalize = (value) => String(value ?? "").trim();
  const numeric = (value) => {
    const raw = normalize(value).replace(/,/g, "");
    if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(raw)) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  };
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const isLight = () => document.body.classList.contains("light-theme");

  function parseCsv(text) {
    const records = [];
    let row = [];
    let cell = "";
    let quoted = false;
    const source = text.replace(/^\uFEFF/, "");

    for (let index = 0; index < source.length; index += 1) {
      const char = source[index];
      if (char === '"') {
        if (quoted && source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = !quoted;
        }
      } else if (char === "," && !quoted) {
        row.push(cell);
        cell = "";
      } else if ((char === "\n" || char === "\r") && !quoted) {
        if (char === "\r" && source[index + 1] === "\n") index += 1;
        row.push(cell);
        if (row.some((value) => value !== "")) records.push(row);
        row = [];
        cell = "";
      } else {
        cell += char;
      }
    }

    if (cell !== "" || row.length) {
      row.push(cell);
      if (row.some((value) => value !== "")) records.push(row);
    }
    if (!records.length) throw new Error("The CSV file is empty.");
    if (quoted) throw new Error("The CSV contains an unclosed quoted field.");

    const [csvHeaders, ...values] = records;
    if (csvHeaders.length !== 16) {
      throw new Error(`Expected 16 CSV columns but found ${csvHeaders.length}.`);
    }
    headers = csvHeaders;
    return values.map((fields, rowIndex) => {
      if (fields.length !== headers.length) {
        throw new Error(`CSV row ${rowIndex + 2} has ${fields.length} fields; expected ${headers.length}.`);
      }
      return Object.fromEntries(headers.map((header, index) => [header, fields[index]]));
    });
  }

  function countBy(rows, column, transform = (value) => value) {
    const counts = new Map();
    for (const row of rows) {
      const raw = normalize(row[column]);
      if (!raw) continue;
      const label = transform(raw);
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function validNumbers(rows, column) {
    return rows.map((row) => numeric(row[column])).filter((value) => value !== null);
  }

  function mean(rows, column) {
    const values = validNumbers(rows, column);
    return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
  }

  function pearson(rows, columnA, columnB) {
    const pairs = rows.map((row) => [numeric(row[columnA]), numeric(row[columnB])])
      .filter(([a, b]) => a !== null && b !== null);
    if (pairs.length < 2) return { value: null, n: pairs.length };
    const meanA = pairs.reduce((sum, pair) => sum + pair[0], 0) / pairs.length;
    const meanB = pairs.reduce((sum, pair) => sum + pair[1], 0) / pairs.length;
    let covariance = 0;
    let varianceA = 0;
    let varianceB = 0;
    for (const [a, b] of pairs) {
      const deltaA = a - meanA;
      const deltaB = b - meanB;
      covariance += deltaA * deltaB;
      varianceA += deltaA * deltaA;
      varianceB += deltaB * deltaB;
    }
    const denominator = Math.sqrt(varianceA * varianceB);
    return { value: denominator ? covariance / denominator : null, n: pairs.length };
  }

  function musicPlatforms(row) {
    return normalize(row[COLUMN.music]).split(";").map((platform) => platform.trim()).filter(Boolean);
  }

  function categoryMatches(row, key, value) {
    if (key === "none" || !value) return true;
    if (value === "__blank__") {
      if (key === "music") return musicPlatforms(row).length === 0;
      return !normalize(row[FILTER_COLUMNS[key]]);
    }
    if (key === "music") return musicPlatforms(row).includes(value);
    return normalize(row[FILTER_COLUMNS[key]]) === value;
  }

  function updateValueFilterOptions() {
    const key = $("#category-filter").value;
    const wrapper = $("#value-filter-wrap");
    const select = $("#value-filter");
    wrapper.hidden = key === "none";
    if (key === "none") {
      select.replaceChildren();
      return;
    }

    const values = new Set();
    const column = FILTER_COLUMNS[key];
    for (const row of allRows) {
      if (key === "music") musicPlatforms(row).forEach((value) => values.add(value));
      else if (normalize(row[column])) values.add(normalize(row[column]));
    }
    const sorted = [...values].sort((a, b) => a.localeCompare(b));
    select.innerHTML = `<option value="">All ${escapeHtml($("#category-filter").selectedOptions[0].text.toLowerCase())}</option>` +
      sorted.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("") +
      `<option value="__blank__">No answer</option>`;
  }

  function applyFilters() {
    const section = $("#section-filter").value;
    const category = $("#category-filter").value;
    const value = $("#value-filter").value;
    filteredRows = allRows.filter((row) =>
      (section === "all" || normalize(row[COLUMN.section]) === section) &&
      categoryMatches(row, category, value)
    );
    currentPage = 1;
    const summary = [];
    if (section !== "all") summary.push(`Section ${section}`);
    if (category !== "none" && value) {
      summary.push(value === "__blank__" ? "No category answer" : value);
    }
    $("#filter-summary").textContent = summary.length ? summary.join(" · ") : "Showing all survey responses";
    renderDashboard();
  }

  function setMetric(id, value, suffix = "") {
    const element = $(`#${id}`);
    if (value === null || value === undefined || (typeof value === "number" && !Number.isFinite(value))) {
      element.textContent = "Unavailable";
      return;
    }
    element.innerHTML = `${escapeHtml(value)}${suffix}`;
  }

  function updateMetrics() {
    const total = filteredRows.length;
    const aiCounts = Object.fromEntries(countBy(filteredRows, COLUMN.ai));
    const aiAnswered = Object.values(aiCounts).reduce((sum, count) => sum + count, 0);
    const aiAdoption = aiAnswered ? (100 * ((aiCounts.Yes || 0) + (aiCounts.Sometimes || 0))) / aiAnswered : null;
    setMetric("metric-total", total.toLocaleString());
    $("#metric-total-foot").textContent = total === allRows.length ? "Responses in current view" : `${allRows.length} in full dataset`;
    setMetric("metric-ai", aiAdoption === null ? null : `${aiAdoption.toFixed(1)}%`);
    $("#metric-ai-foot").textContent = `${(aiCounts.Yes || 0) + (aiCounts.Sometimes || 0)} of ${aiAnswered} answered`;
    setMetric("metric-python", mean(filteredRows, COLUMN.python)?.toFixed(2) ?? null, "<small>/ 5</small>");
    setMetric("metric-git", mean(filteredRows, COLUMN.git)?.toFixed(2) ?? null, "<small>/ 5</small>");
    setMetric("metric-screen", mean(filteredRows, COLUMN.screen)?.toFixed(2) ?? null, "<small> hrs</small>");
    setMetric("metric-sleep", mean(filteredRows, COLUMN.sleep)?.toFixed(2) ?? null, "<small> hrs</small>");
    $("#ai-insight-stat").innerHTML = `${aiAdoption === null ? "—" : aiAdoption.toFixed(1)}<span>%</span>`;
    $("#ai-yes-count").textContent = aiCounts.Yes || 0;
    $("#ai-sometimes-count").textContent = aiCounts.Sometimes || 0;
  }

  function chartColors() {
    return {
      text: isLight() ? "#686e83" : "#8d94ad",
      grid: isLight() ? "rgba(54, 59, 90, .08)" : "rgba(159, 169, 205, .09)",
      border: isLight() ? "#ffffff" : "#121626",
      tooltipBg: isLight() ? "#1d2032" : "#20253a"
    };
  }

  function baseOptions({ horizontal = false, legend = false, stacked = false } = {}) {
    const colors = chartColors();
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 420 },
      interaction: { intersect: false, mode: "index" },
      plugins: {
        legend: {
          display: legend,
          position: "bottom",
          labels: { color: colors.text, usePointStyle: true, pointStyle: "circle", boxWidth: 7, boxHeight: 7, padding: 14, font: { family: "DM Sans", size: 9 } }
        },
        tooltip: {
          backgroundColor: colors.tooltipBg,
          titleColor: "#fff",
          bodyColor: "#d8dced",
          borderColor: "rgba(167,139,250,.25)",
          borderWidth: 1,
          padding: 10,
          cornerRadius: 8,
          titleFont: { family: "DM Sans", size: 10, weight: "600" },
          bodyFont: { family: "DM Sans", size: 9 },
          displayColors: true,
          boxPadding: 4
        }
      },
      scales: {
        x: {
          stacked,
          grid: { display: !horizontal, color: colors.grid, drawBorder: false },
          border: { display: false },
          ticks: { color: colors.text, font: { family: "DM Sans", size: 9 }, maxRotation: 0 }
        },
        y: {
          stacked,
          beginAtZero: true,
          grid: { display: horizontal, color: colors.grid, drawBorder: false },
          border: { display: false },
          ticks: { color: colors.text, font: { family: "DM Sans", size: 9 }, precision: 0 }
        }
      }
    };
  }

  function upsertChart(key, canvasId, config) {
    if (!window.Chart) return;
    if (chartInstances[key]) chartInstances[key].destroy();
    const canvas = $(`#${canvasId}`);
    chartInstances[key] = new Chart(canvas, config);
  }

  function renderCharts() {
    if (!window.Chart) {
      showError("Chart.js did not load. Check your internet connection and refresh to load interactive charts.");
      return;
    }
    Chart.defaults.font.family = '"DM Sans", "Segoe UI", sans-serif';
    const ai = Object.fromEntries(countBy(filteredRows, COLUMN.ai));
    upsertChart("ai", "ai-chart", {
      type: "doughnut",
      data: { labels: ["Yes", "Sometimes", "No"], datasets: [{ data: ["Yes", "Sometimes", "No"].map((key) => ai[key] || 0), backgroundColor: [PALETTE[0], PALETTE[1], "#56617a"], borderColor: chartColors().border, borderWidth: 3, hoverOffset: 7, borderRadius: 3 }] },
      options: { ...baseOptions({ legend: false }), cutout: "73%", plugins: { ...baseOptions().plugins, legend: { display: false } } }
    });

    const languageCounts = Object.fromEntries(countBy(filteredRows, COLUMN.language));
    const knownLanguages = ["C", "C++", "Python", "Java"];
    const otherLanguages = Object.entries(languageCounts).filter(([name]) => !knownLanguages.includes(name)).reduce((sum, [, count]) => sum + count, 0);
    upsertChart("language", "language-chart", {
      type: "bar",
      data: { labels: [...knownLanguages, "Other"], datasets: [{ data: [...knownLanguages.map((name) => languageCounts[name] || 0), otherLanguages], backgroundColor: [PALETTE[0], PALETTE[2], PALETTE[3], PALETTE[4], "#747e99"], borderRadius: 5, maxBarThickness: 26 }] },
      options: { ...baseOptions({ horizontal: true }), indexAxis: "y", plugins: { ...baseOptions().plugins, legend: { display: false } }, scales: { x: { ...baseOptions().scales.x, beginAtZero: true, ticks: { ...baseOptions().scales.x.ticks, precision: 0 } }, y: { ...baseOptions().scales.y, grid: { display: false }, ticks: { ...baseOptions().scales.y.ticks, padding: 6 } } } }
    });

    const skillLabels = ["1", "2", "3", "4", "5"];
    const skillDistribution = (column) => skillLabels.map((label) => filteredRows.filter((row) => numeric(row[column]) === Number(label)).length);
    upsertChart("skills", "skills-chart", {
      type: "bar",
      data: { labels: skillLabels, datasets: [
        { label: "Python", data: skillDistribution(COLUMN.python), backgroundColor: "rgba(155,119,245,.83)", borderRadius: 4, maxBarThickness: 23 },
        { label: "Git", data: skillDistribution(COLUMN.git), backgroundColor: "rgba(55,195,207,.82)", borderRadius: 4, maxBarThickness: 23 }
      ] },
      options: { ...baseOptions({ legend: true }), scales: { ...baseOptions().scales, x: { ...baseOptions().scales.x, grid: { display: false } } } }
    });
    $("#python-chart-mean").textContent = mean(filteredRows, COLUMN.python)?.toFixed(2) ?? "Unavailable";
    $("#git-chart-mean").textContent = mean(filteredRows, COLUMN.git)?.toFixed(2) ?? "Unavailable";

    const foodCounts = Object.fromEntries(countBy(filteredRows, COLUMN.food));
    const foodLabels = ["Biryani", "Dosa", "Pizza"];
    const foodValues = foodLabels.map((label) => foodCounts[label] || 0);
    const foodLeader = foodLabels.map((label, index) => [label, foodValues[index]]).sort((a, b) => b[1] - a[1])[0];
    $("#food-leader").innerHTML = foodLeader[1] ? `<strong>${escapeHtml(foodLeader[0])}</strong> leads with ${foodLeader[1]} votes` : "No preference answers in this view";
    upsertChart("food", "food-chart", {
      type: "doughnut",
      data: { labels: foodLabels, datasets: [{ data: foodValues, backgroundColor: [PALETTE[0], PALETTE[2], PALETTE[4]], borderColor: chartColors().border, borderWidth: 3, hoverOffset: 6 }] },
      options: { ...baseOptions({ legend: true }), cutout: "70%", plugins: { ...baseOptions({ legend: true }).plugins, legend: { ...baseOptions({ legend: true }).plugins.legend, position: "bottom" } } }
    });

    const drinkLabels = ["Coffee", "Chai", "Neither"];
    const drinkCounts = Object.fromEntries(countBy(filteredRows, COLUMN.drink));
    upsertChart("drink", "drink-chart", {
      type: "bar",
      data: { labels: drinkLabels, datasets: [{ data: drinkLabels.map((label) => drinkCounts[label] || 0), backgroundColor: [PALETTE[4], PALETTE[1], "#71809d"], borderRadius: 5, maxBarThickness: 38 }] },
      options: { ...baseOptions(), plugins: { ...baseOptions().plugins, legend: { display: false } }, scales: { ...baseOptions().scales, x: { ...baseOptions().scales.x, grid: { display: false } } } }
    });

    const platformCounts = new Map();
    filteredRows.forEach((row) => musicPlatforms(row).forEach((platform) => platformCounts.set(platform, (platformCounts.get(platform) || 0) + 1)));
    const platforms = [...platformCounts.entries()].sort((a, b) => b[1] - a[1]);
    upsertChart("music", "music-chart", {
      type: "bar",
      data: { labels: platforms.map(([name]) => name), datasets: [{ data: platforms.map(([, count]) => count), backgroundColor: platforms.map((_, index) => PALETTE[index % PALETTE.length]), borderRadius: 5, maxBarThickness: 24 }] },
      options: { ...baseOptions({ horizontal: true }), indexAxis: "y", plugins: { ...baseOptions().plugins, legend: { display: false } }, scales: { x: { ...baseOptions().scales.x, ticks: { ...baseOptions().scales.x.ticks, precision: 0 } }, y: { ...baseOptions().scales.y, grid: { display: false } } } }
    });

    const iplCounts = Object.fromEntries(countBy(filteredRows, COLUMN.ipl));
    const knownTeams = ["RCB", "CSK", "Mumbai Indians"];
    const otherTeams = Object.entries(iplCounts).filter(([name]) => !knownTeams.includes(name)).reduce((sum, [, count]) => sum + count, 0);
    const iplLabels = [...knownTeams, "Other teams"];
    const iplValues = [...knownTeams.map((name) => iplCounts[name] || 0), otherTeams];
    upsertChart("ipl", "ipl-chart", {
      type: "bar",
      data: { labels: iplLabels, datasets: [{ data: iplValues, backgroundColor: [PALETTE[0], PALETTE[1], PALETTE[4], "#69748e"], borderRadius: 5, maxBarThickness: 28 }] },
      options: { ...baseOptions({ horizontal: true }), indexAxis: "y", plugins: { ...baseOptions().plugins, legend: { display: false } }, scales: { x: { ...baseOptions().scales.x, ticks: { ...baseOptions().scales.x.ticks, precision: 0 } }, y: { ...baseOptions().scales.y, grid: { display: false } } } }
    });
    const answeredTeams = Object.values(iplCounts).reduce((sum, value) => sum + value, 0);
    const blankTeams = filteredRows.length - answeredTeams;
    $("#ipl-data-note").textContent = `${iplCounts.RCB || 0} RCB selections · ${blankTeams} blank team answers · Other teams are grouped from actual named responses.`;

    const singers = countBy(filteredRows, COLUMN.singer).slice(0, 8);
    upsertChart("singers", "singer-chart", {
      type: "bar",
      data: { labels: singers.map(([name]) => name), datasets: [{ data: singers.map(([, count]) => count), backgroundColor: singers.map((_, index) => PALETTE[index % PALETTE.length]), borderRadius: 4, maxBarThickness: 17 }] },
      options: { ...baseOptions({ horizontal: true }), indexAxis: "y", plugins: { ...baseOptions().plugins, legend: { display: false } }, scales: { x: { ...baseOptions().scales.x, ticks: { ...baseOptions().scales.x.ticks, precision: 0 } }, y: { ...baseOptions().scales.y, grid: { display: false }, ticks: { ...baseOptions().scales.y.ticks, font: { family: "DM Sans", size: 8 } } } } }
    });

    const sections = ["7", "8", "9"];
    const sectionShares = sections.map((section) => {
      const sectionRows = filteredRows.filter((row) => normalize(row[COLUMN.section]) === section);
      const validTeamRows = sectionRows.filter((row) => normalize(row[COLUMN.ipl]));
      const rcbCount = validTeamRows.filter((row) => normalize(row[COLUMN.ipl]) === "RCB").length;
      return { section, total: validTeamRows.length, rcb: rcbCount, share: validTeamRows.length ? 100 * rcbCount / validTeamRows.length : 0 };
    });
    upsertChart("sectionRcb", "section-rcb-chart", {
      type: "bar",
      data: { labels: sections.map((section) => `Section ${section}`), datasets: [{ label: "RCB share", data: sectionShares.map((item) => item.share), answerCounts: sectionShares.map((item) => `${item.rcb}/${item.total}`), backgroundColor: [PALETTE[0], PALETTE[2], PALETTE[3]], borderRadius: 5, maxBarThickness: 52 }] },
      options: { ...baseOptions(), plugins: { ...baseOptions().plugins, legend: { display: false }, tooltip: { ...baseOptions().plugins.tooltip, callbacks: { label: (context) => ` RCB: ${context.dataset.answerCounts[context.dataIndex]} (${context.parsed.y.toFixed(1)}%)` } } }, scales: { x: { ...baseOptions().scales.x, grid: { display: false } }, y: { ...baseOptions().scales.y, max: 100, ticks: { ...baseOptions().scales.y.ticks, callback: (value) => `${value}%` } } } }
    });

    const scatterPoints = filteredRows.map((row) => ({
      x: numeric(row[COLUMN.screen]),
      y: numeric(row[COLUMN.sleep])
    })).filter((point) => point.x !== null && point.y !== null);
    const scatterCorrelation = pearson(filteredRows, COLUMN.screen, COLUMN.sleep);
    upsertChart("lifestyle", "lifestyle-chart", {
      type: "scatter",
      data: { datasets: [{ label: "Survey response", data: scatterPoints, backgroundColor: "rgba(155,119,245,.7)", pointRadius: 4, pointHoverRadius: 6, borderColor: "#a78bfa" }] },
      options: { ...baseOptions(), interaction: { mode: "nearest", intersect: true }, plugins: { ...baseOptions().plugins, legend: { display: false }, tooltip: { ...baseOptions().plugins.tooltip, callbacks: { label: (context) => ` Screen ${context.raw.x}h · Sleep ${context.raw.y}h` } } }, scales: { x: { ...baseOptions().scales.x, title: { display: true, text: "Screen time (hours/day)", color: chartColors().text, font: { size: 9 } }, ticks: { ...baseOptions().scales.x.ticks, stepSize: 4 } }, y: { ...baseOptions().scales.y, title: { display: true, text: "Sleep last night (hours)", color: chartColors().text, font: { size: 9 } } } } }
    });
    const formattedCorrelation = scatterCorrelation.value === null ? "Unavailable" : `r = ${scatterCorrelation.value.toFixed(2)}`;
    $("#screen-sleep-correlation").textContent = formattedCorrelation;
    $("#screen-sleep-correlation-small").textContent = formattedCorrelation;
    $("#screen-sleep-n").textContent = `n = ${scatterCorrelation.n}`;
    const pythonGit = pearson(filteredRows, COLUMN.python, COLUMN.git);
    $("#python-git-correlation").textContent = pythonGit.value === null ? "Unavailable" : `r = ${pythonGit.value.toFixed(2)}`;
  }

  function topValue(rows, column, transform) {
    const entries = countBy(rows, column, transform);
    return entries.length ? entries[0] : null;
  }

  function renderInsights() {
    const team = topValue(filteredRows, COLUMN.ipl);
    const food = topValue(filteredRows, COLUMN.food);
    const singer = topValue(filteredRows, COLUMN.singer);
    const drinks = topValue(filteredRows, COLUMN.drink);
    const platformCounts = new Map();
    filteredRows.forEach((row) => musicPlatforms(row).forEach((platform) => platformCounts.set(platform, (platformCounts.get(platform) || 0) + 1)));
    const platform = [...platformCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const languageCounts = Object.fromEntries(countBy(filteredRows, COLUMN.language));
    const languageTotal = Object.values(languageCounts).reduce((sum, count) => sum + count, 0);
    const cFamily = (languageCounts.C || 0) + (languageCounts["C++"] || 0);
    const pythonMean = mean(filteredRows, COLUMN.python);
    const gitMean = mean(filteredRows, COLUMN.git);
    const aiCounts = Object.fromEntries(countBy(filteredRows, COLUMN.ai));
    const aiYes = (aiCounts.Yes || 0) + (aiCounts.Sometimes || 0);
    const aiN = Object.values(aiCounts).reduce((sum, count) => sum + count, 0);
    const skillCorr = pearson(filteredRows, COLUMN.python, COLUMN.git);
    const insights = [
      { color: "#b397ff", icon: "✦", title: "AI is already part of the workflow", text: aiN ? `${aiYes} of ${aiN} respondents (${(100 * aiYes / aiN).toFixed(1)}%) use AI coding tools at least sometimes.` : "No AI-use answers in this view." },
      { color: "#f3a65c", icon: "◉", title: "A clear crowd favourite", text: food ? `${food[0]} leads food preferences with ${food[1]} of ${filteredRows.filter((row) => normalize(row[COLUMN.food])).length} answered votes.` : "No food preference answers in this view." },
      { color: "#f078bb", icon: "⌁", title: "Team loyalty runs deep", text: team ? `${team[0]} leads IPL preferences with ${team[1]} of ${filteredRows.filter((row) => normalize(row[COLUMN.ipl])).length} non-blank answers.` : "No IPL team answers in this view." },
      { color: "#58a6f6", icon: "♫", title: "The listening leader", text: platform ? `${platform[0]} has ${platform[1]} selections. Students could select multiple platforms.` : "No music platform selections in this view." },
      { color: "#37c3cf", icon: "</>", title: "C and C++ form a strong base", text: languageTotal ? `${cFamily} of ${languageTotal} language answers (${(100 * cFamily / languageTotal).toFixed(1)}%) were C or C++; written-in variants remain separate.` : "No programming-language answers in this view." },
      { color: "#62c99b", icon: "↗", title: "Confidence points to practice", text: `Average self-ratings: Python ${pythonMean === null ? "unavailable" : pythonMean.toFixed(2)}/5, Git ${gitMean === null ? "unavailable" : gitMean.toFixed(2)}/5. This suggests workshop opportunities, not a measured skill deficit.${skillCorr.value === null ? "" : ` Their correlation is ${skillCorr.value.toFixed(2)}.`}` },
      { color: "#d69df7", icon: "◎", title: "A soundtrack with range", text: singer ? `${singer[0]} is the most-mentioned exact-text singer answer (${singer[1]} mentions). Similar spellings are not merged.` : "No singer answers in this view." },
      { color: "#8c9bbb", icon: "◌", title: "Drink preferences are close", text: drinks ? `${drinks[0]} leads at ${drinks[1]} responses. Compare all three choices before calling it a landslide.` : "No drink answers in this view." }
    ];
    $("#smart-insights").innerHTML = insights.map((insight) => `
      <article class="smart-card" style="--smart-color:${insight.color}">
        <span class="smart-icon" aria-hidden="true">${escapeHtml(insight.icon)}</span>
        <div class="smart-copy"><h3>${escapeHtml(insight.title)}</h3><p>${escapeHtml(insight.text)}</p></div>
      </article>
    `).join("");
  }

  function renderQuality() {
    const missingFields = DISPLAY_COLUMNS.map((column) => ({
      name: SHORT_HEADERS[column],
      count: filteredRows.filter((row) => !normalize(row[column])).length
    })).filter((item) => item.count > 0).sort((a, b) => b.count - a.count);
    const flags = [
      { name: "Sleep values above 12h", count: filteredRows.filter((row) => numeric(row[COLUMN.sleep]) > 12).length, detail: "Review unusual single-night reports." },
      { name: "Screen time above 16h", count: filteredRows.filter((row) => numeric(row[COLUMN.screen]) > 16).length, detail: "High values are shown as entered." },
      { name: "Commute above 300 min", count: filteredRows.filter((row) => numeric(row[COLUMN.commute]) > 300).length, detail: "Includes the reported 830-minute entry." },
      { name: "Wrapped not numeric", count: filteredRows.filter((row) => normalize(row[COLUMN.minutes]) && numeric(row[COLUMN.minutes]) === null).length, detail: "Text entries cannot be compared as minutes." },
      { name: "Wrapped above 20,000 min", count: filteredRows.filter((row) => numeric(row[COLUMN.minutes]) > 20000).length, detail: "Extreme numeric values are retained." }
    ];
    const totalFlags = flags.reduce((sum, flag) => sum + flag.count, 0);
    $("#quality-count").textContent = `${totalFlags} review flags`;
    const visibleFlags = flags.filter((flag) => flag.count > 0);
    const visibleMissing = missingFields.map((field) => ({
      name: `${field.name} missing`,
      count: field.count,
      detail: "Blank in the source CSV."
    }));
    const cards = [...visibleFlags, ...visibleMissing];
    $("#quality-grid").innerHTML = cards.length ? cards.map((item) => `
      <div class="quality-item"><strong>${escapeHtml(item.name)}</strong><span><b class="flag-number">${item.count}</b> in this view · ${escapeHtml(item.detail)}</span></div>
    `).join("") : `<div class="quality-item"><strong>No flagged values in this view</strong><span>Potential issues outside the current filters are not shown.</span></div>`;
    const blankTeams = filteredRows.filter((row) => !normalize(row[COLUMN.ipl])).length;
    const otherNamedTeams = filteredRows.filter((row) => normalize(row[COLUMN.ipl]) && !["RCB", "CSK", "Mumbai Indians"].includes(normalize(row[COLUMN.ipl]))).length;
    const discrepancy = $("#ipl-discrepancy");
    if (filteredRows.length === allRows.length) {
      discrepancy.hidden = false;
      discrepancy.innerHTML = `<span class="warning-icon">!</span><span><strong>Count check:</strong> The CSV has ${otherNamedTeams} named teams outside RCB, CSK, and Mumbai Indians, plus ${blankTeams} blank team answers. “Other teams: 12” is not a valid response count.</span>`;
    } else {
      discrepancy.hidden = true;
    }
  }

  function renderTableHead() {
    $("#table-head").innerHTML = DISPLAY_COLUMNS.map((column) => {
      const arrow = sortColumn === column ? (sortDirection === "asc" ? " ↑" : " ↓") : "";
      return `<th scope="col"><button type="button" data-sort="${escapeHtml(column)}" aria-label="Sort by ${escapeHtml(SHORT_HEADERS[column])}">${escapeHtml(SHORT_HEADERS[column])}${arrow}</button></th>`;
    }).join("");
  }

  function rowsForTable() {
    const search = normalize($("#table-search").value).toLocaleLowerCase();
    const rows = filteredRows.filter((row) => !search || headers.some((column) => normalize(row[column]).toLocaleLowerCase().includes(search)));
    rows.sort((a, b) => {
      const left = normalize(a[sortColumn]);
      const right = normalize(b[sortColumn]);
      const leftNumber = numeric(left);
      const rightNumber = numeric(right);
      const comparison = leftNumber !== null && rightNumber !== null
        ? leftNumber - rightNumber
        : left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" });
      return comparison * (sortDirection === "asc" ? 1 : -1);
    });
    return rows;
  }

  function renderTable() {
    renderTableHead();
    const rows = rowsForTable();
    const pageSize = Number($("#page-size").value);
    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    currentPage = Math.min(currentPage, pageCount);
    const start = (currentPage - 1) * pageSize;
    const pageRows = rows.slice(start, start + pageSize);
    $("#table-total").textContent = `Showing ${rows.length} of ${filteredRows.length} filtered rows`;
    $("#page-info").textContent = rows.length ? `${start + 1}–${Math.min(start + pageSize, rows.length)} of ${rows.length} responses` : "No matching responses";
    $("#page-number").textContent = `${currentPage} / ${pageCount}`;
    $("#page-prev").disabled = currentPage <= 1;
    $("#page-next").disabled = currentPage >= pageCount;
    $("#table-body").innerHTML = pageRows.length ? pageRows.map((row) =>
      `<tr>${DISPLAY_COLUMNS.map((column) => {
        const content = row[column] ?? "";
        const hasContent = normalize(content).length > 0;
        const flagged = (column === COLUMN.commute && numeric(content) > 300) ||
          (column === COLUMN.sleep && numeric(content) > 12) ||
          (column === COLUMN.screen && numeric(content) > 16) ||
          (column === COLUMN.minutes && normalize(content) !== "" && numeric(content) === null);
        const classes = [
          column === COLUMN.section ? "td-section" : "",
          flagged ? "td-flag" : ""
        ].filter(Boolean).join(" ");
        const classAttribute = classes ? ` class="${classes}"` : "";
        const title = flagged ? `Review flagged source value: ${content}` : content;
        return `<td${classAttribute} title="${escapeHtml(title)}">${hasContent ? escapeHtml(content) : '<span aria-label="No answer">—</span>'}</td>`;
      }).join("")}</tr>`
    ).join("") : `<tr><td class="table-empty" colspan="${DISPLAY_COLUMNS.length}">No survey responses match this search.</td></tr>`;
  }

  function renderDashboard() {
    updateMetrics();
    renderCharts();
    renderInsights();
    renderQuality();
    renderTable();
  }

  function setDateRange() {
    const values = allRows.map((row) => normalize(row[COLUMN.timestamp])).filter(Boolean).sort();
    if (!values.length) {
      $("#date-range").textContent = "Date unavailable";
      return;
    }
    const format = (raw) => {
      const match = raw.match(/^(\d{4})\/(\d{2})\/(\d{2})/);
      if (!match) return raw;
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });
    };
    const first = format(values[0]);
    const last = format(values[values.length - 1]);
    $("#date-range").textContent = first === last ? first : `${first} – ${last}`;
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function showError(message) {
    let error = $("#app-error");
    if (!error) {
      error = document.createElement("div");
      error.id = "app-error";
      error.className = "app-error";
      $(".content").prepend(error);
    }
    error.textContent = message;
    error.hidden = false;
  }

  function exportCsv() {
    const rows = rowsForTable();
    if (!rows.length) {
      showToast("There are no matching rows to export.");
      return;
    }
    const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const content = [headers, ...rows.map((row) => headers.map((header) => row[header]))]
      .map((record) => record.map(quote).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "class-survey-filtered.csv";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloaded ${rows.length} original survey responses.`);
  }

  function initTheme() {
    let theme = "dark";
    try { theme = localStorage.getItem("survey-dashboard-theme") || "dark"; } catch (_) { /* Storage may be disabled. */ }
    document.body.classList.toggle("light-theme", theme === "light");
    updateThemeButton();
  }

  function updateThemeButton() {
    $("#theme-toggle").setAttribute("aria-label", isLight() ? "Switch to dark mode" : "Switch to light mode");
    $("#theme-toggle").title = isLight() ? "Switch to dark mode" : "Switch to light mode";
  }

  function initNavigation() {
    const sidebar = $("#sidebar");
    const scrim = $("#sidebar-scrim");
    const menuButton = $("#menu-button");
    const closeMenu = () => {
      sidebar.classList.remove("open");
      scrim.classList.remove("visible");
      menuButton.setAttribute("aria-expanded", "false");
    };
    menuButton.addEventListener("click", () => {
      const open = sidebar.classList.toggle("open");
      scrim.classList.toggle("visible", open);
      menuButton.setAttribute("aria-expanded", String(open));
    });
    scrim.addEventListener("click", closeMenu);
    $$(".nav-link").forEach((link) => link.addEventListener("click", closeMenu));
    const sections = $$(".content > section[id]");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        $$(".nav-link").forEach((link) => link.classList.toggle("active", link.hash === `#${visible.target.id}`));
      }, { rootMargin: "-15% 0px -70% 0px", threshold: [0, .1, .3] });
      sections.forEach((section) => observer.observe(section));
    }
  }

  function bindEvents() {
    $("#section-filter").addEventListener("change", applyFilters);
    $("#category-filter").addEventListener("change", () => {
      updateValueFilterOptions();
      applyFilters();
    });
    $("#value-filter").addEventListener("change", applyFilters);
    $("#reset-filters").addEventListener("click", () => {
      $("#section-filter").value = "all";
      $("#category-filter").value = "none";
      updateValueFilterOptions();
      $("#table-search").value = "";
      applyFilters();
      showToast("Filters reset. Showing all responses.");
    });
    $("#table-search").addEventListener("input", () => { currentPage = 1; renderTable(); });
    $("#page-size").addEventListener("change", () => { currentPage = 1; renderTable(); });
    $("#page-prev").addEventListener("click", () => { currentPage -= 1; renderTable(); });
    $("#page-next").addEventListener("click", () => { currentPage += 1; renderTable(); });
    $("#table-head").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-sort]");
      if (!button) return;
      const column = button.dataset.sort;
      if (sortColumn === column) sortDirection = sortDirection === "asc" ? "desc" : "asc";
      else { sortColumn = column; sortDirection = "asc"; }
      renderTable();
    });
    $("#export-button").addEventListener("click", exportCsv);
    $("#theme-toggle").addEventListener("click", () => {
      document.body.classList.toggle("light-theme");
      updateThemeButton();
      try { localStorage.setItem("survey-dashboard-theme", isLight() ? "light" : "dark"); } catch (_) { /* Theme still works for this page view. */ }
      renderCharts();
    });
    document.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        $("#table-search").focus();
        $("#explorer").scrollIntoView({ behavior: "smooth" });
      }
      if (event.key === "Escape") {
        $("#sidebar").classList.remove("open");
        $("#sidebar-scrim").classList.remove("visible");
        $("#menu-button").setAttribute("aria-expanded", "false");
      }
    });
  }

  async function init() {
    initTheme();
    initNavigation();
    bindEvents();
    try {
      const response = await fetch("./Class%20survey.csv", { cache: "no-store" });
      if (!response.ok) throw new Error(`Could not load Class survey.csv (HTTP ${response.status}).`);
      const csv = await response.text();
      allRows = parseCsv(csv);
      if (!allRows.length) throw new Error("The CSV contains a header but no survey responses.");
      const sectionValues = [...new Set(allRows.map((row) => normalize(row[COLUMN.section])).filter(Boolean))].sort();
      $("#section-filter").insertAdjacentHTML("beforeend", sectionValues.map((section) => `<option value="${escapeHtml(section)}">Section ${escapeHtml(section)}</option>`).join(""));
      setDateRange();
      updateValueFilterOptions();
      filteredRows = allRows.slice();
      renderDashboard();
    } catch (error) {
      console.error("Survey dashboard failed to initialize:", error);
      showError(`${error.message} Open this dashboard through a local web server from the csv-parser folder; direct file:// access cannot fetch the CSV.`);
      $("#date-range").textContent = "Dataset unavailable";
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
