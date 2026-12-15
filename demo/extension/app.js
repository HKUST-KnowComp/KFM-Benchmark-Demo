"use strict";

const $ = selector => document.querySelector(selector);
const keys = Object.keys;
const count = x => x.toLocaleString("en-US");
const unique = xs => [...new Set(xs)];
const mean = xs => xs.reduce((sum, value) => sum + value, 0) / xs.length;
const pct = n => (n * 100).toFixed(2) + "%";
const firstOf = (options, preferred) => options.includes(preferred) ? preferred : options[0];
const number = (x, places) => Math.abs(x) > 0 && Math.abs(x) < 0.5 * 10 ** -places ?
  x.toExponential(2) : x.toFixed(places);
const basisPoints = x => number(x * 10000, 3);
const duration = seconds => {
  const scale = seconds >= 1 || seconds === 0 ? 1 : seconds >= 0.001 ? 1000 : 1e6;
  return Number((seconds * scale).toPrecision(4)) + ({1: " s", 1000: " ms", 1000000: " µs"})[scale];
};
const clockSeconds = (row, key) => clocks[key][1] ? clocks[key][1](row) : row[key];
const clockName = key => study.clockLabels?.[key] || clocks[key][0];
const direction = key => ({"1": "↑", "-1": "↓", "0": "", "0.9": "→ 90%"})[metrics[key][1]];
const scoreName = key => metrics[key][0] + " " + direction(key);

function score(x, key, delta = false) {
  // Traffic errors are in hundreds or thousands. Keep small watch-ratio errors at full display precision.
  const trafficError = state.task === "largest-sd64-next-hour" && ["rmse", "mae"].includes(key);
  const fmt = trafficError ? 2 : metrics[key][2];
  const sign = x < 0 ? "−" : delta && x > 0 ? "+" : "";
  const value = Math.abs(x);
  if (fmt === "%") return sign + number(value * 100, 2) + (delta ? " pp" : "%");
  if (fmt === "bp") return sign + basisPoints(value);
  return sign + number(value, fmt);
}

function change(left, right, key) {
  const goal = metrics[key][1];
  const diff = Math.abs(right - left) < 1e-12 ? 0 : right - left;
  const gain = goal === 0.9 ? Math.abs(left - goal) - Math.abs(right - goal) : diff * goal;
  const tone = gain > 0 ? "gain" : gain < 0 ? "loss" : "neutral";
  return '<span class="delta ' + tone + '">' + score(diff, key, true) + '</span>';
}

let id, data, study, state, methods, seeds;

function loadPage() {
  const [hash, query] = location.hash.slice(1).split("?");
  id = firstOf(keys(studies), hash);
  data = window.KFMExtension[id];
  study = studies[id];
  methods = unique(data.rows.map(row => row.method));
  seeds = unique(data.rows.map(row => row.seed));
  state = Object.fromEntries(new URLSearchParams(query));
  $("nav").innerHTML = keys(studies).map((key, i) =>
    '<a href="#' + key + '"' + (key === id ? ' aria-current="page"' : '') + '><span>0' + (i + 1) +
    '</span>' + studies[key].label + '</a>').join("");
  $("#title").textContent = study.title;
  $("#subtitle").textContent = study.subtitle;
  $("#download").href = "data/" + id + ".csv";
  $("#download").setAttribute("aria-label", "Download all " + study.label + " seeds as CSV");
  document.title = study.label + " · KFM Study Explorer";
  draw();
}

function controls() {
  const fields = [];
  function select(key, title, values, names, initial) {
    state[key] = firstOf(values, state[key] ?? initial);
    if (values.length < 2) return;
    fields.push('<label>' + title + '<select id="' + key + '">' + values.map(value =>
      '<option value="' + value + '"' + (state[key] === value ? ' selected' : '') + '>' +
      names(value) + '</option>').join("") + '</select></label>');
  }
  select("task", study.taskLabel, keys(study.tasks), key => study.tasks[key]);
  select("condition", study.conditionLabel, keys(study.conditions || {fixed: ""}),
    key => study.conditions[key], study.initialCondition);
  select("metric", "Measure", study.metrics(state.task), key =>
    key === "positive_exact" ? "Nonempty exact ↑" : scoreName(key));
  if (study.baseline) select("baseline", "Compare with", methods, methodName, study.baseline);
  select("clock", "Timing", study.clocks, clockName);
  select("seed", "Seeds", ["mean", ...seeds.map(String)], s => s === "mean" ? "Mean of 3" : "Seed " + s);
  state.method = firstOf(methods, state.method || study.defaultMethod);
  const filters = $("#filters");
  filters.style.setProperty("--fields", fields.length);
  filters.innerHTML = fields.join("");
}

function methodName(method) {
  if (method !== "dummy") return methodNames[method];
  if (id === "uplift") return "Arm priors";
  return regression.includes(state.metric) ? "Training mean" : methodNames[method];
}

function pairs(method, task = state.task) {
  const test = study.right || state.condition;
  const base = study.left || test;
  const comparator = study.baseline ? state.baseline : method;
  const find = (seed, m, c) => data.rows.find(r => r.task === task && r.seed === seed &&
    r.method === m && r.condition === c);
  return seeds.map(seed => [find(seed, comparator, base), find(seed, method, test)]);
}

function summarize(method, task = state.task, metric = state.metric) {
  const rows = pairs(method, task).filter(([a]) => state.seed === "mean" || state.seed === String(a.seed));
  const result = rows.map(([a, b]) => [a[metric], b[metric], clockSeconds(b, state.clock)]);
  return {method, left: mean(result.map(x => x[0])), right: mean(result.map(x => x[1])),
    cost: mean(result.map(x => x[2]))};
}

function scope(row) {
  const m = state.metric;
  if (id === "robust") return [row.n, "cases in this split"];
  if (id === "airports") {
    if (["exact_mapping", "mapping_accuracy", "exact_panel"].includes(m)) return [row.n_scored, "table sets"];
    if (m === "positive_exact") return [row.n_positive, "nonempty questions"];
    if (["sites_f1", "regions_f1", "count_mae", "count_exact"].includes(m)) return [row.n_queries / 3, "queries of this type"];
    return [row.n_queries, "questions"];
  }
  if (id === "sheet") {
    if (["edit_exact", "macro_changed"].includes(m)) return [row.edit_tasks, "tasks requiring edits"];
    if (m === "changed_accuracy") return [row.changed, "cells requiring edits"];
    if (m === "preserved_accuracy") return [row.preserved, "cells to preserve"];
    return [row.n_scored, "workbook tasks"];
  }
  if (m === "query_macro_accuracy") return [row.n_queries_scored, "held-out queries"];
  if (id === "lexical") return [row.n_scored, "restaurant descriptions"];
  return [row.test_rows, id === "feedback" ? "held-out interactions" : "test rows"];
}

function guide() {
  const key = state.metric;
  const sign = metrics[key][1];
  const unit = metrics[key][2] === "%" ? " (pp = percentage points)" :
    metrics[key][2] === "bp" ? " (1 bp = 0.0001 in the CSV)" : "";
  const meaning = sign === 0.9 ? "Closer to 90% coverage is better." : sign === 0 ?
    "Width alone has no preferred direction." : (sign > 0 ? "Higher" : "Lower") + " scores are better.";
  return "Change = filled minus open" + unit + ". " + meaning;
}

// A dot axis can focus on the observed range without implying a zero baseline for lengths.
function axis(values, key) {
  const goal = metrics[key][1];
  if (goal === 0.9) values.push(0.9);
  if (key === "ipw_qini") values.push(0);
  const low = Math.min(...values), high = Math.max(...values);
  const width = high - low < 1e-10 ? Math.max(0.002, Math.abs(high) * 0.1) : high - low;
  let min = low - width * 0.09, max = high + width * 0.09;
  const bounded = metrics[key][2] === "%" || ["roc_auc", "average_precision"].includes(key);
  if (bounded) { min = Math.max(0, min); max = Math.min(1, max); }
  const pos = n => 100 * (n - min) / (max - min);
  const label = n => {
    const multiple = metrics[key][2] === "%" ? 100 : metrics[key][2] === "bp" ? 10000 : 1;
    const digits = Math.max(0, Math.ceil(-Math.log10((max - min) * multiple / 20)));
    return number(n * multiple, digits) + (multiple === 100 ? "%" : "");
  };
  const threshold = goal === 0.9 ? 0.9 : key === "ipw_qini" ? 0 : null;
  const ticks = [min, (min + max) / 2, max].map(v => "<span>" + label(v) + "</span>").join("");
  function line(a, b) {
    const l = pos(a), r = pos(b);
    return '<span class="track" aria-hidden="true">' +
      (threshold === null ? "" : '<i class="target" style="left:' + pos(threshold) + '%"></i>') +
      '<i class="connector" style="left:' + Math.min(l, r) + '%;width:' + Math.abs(r - l) + '%"></i>' +
      '<i class="dot open" style="left:' + l + '%"></i><i class="dot filled" style="left:' + r + '%"></i></span>';
  }
  return {line, ticks};
}

function drawChart() {
  const rows = methods.map(method => summarize(method));
  const key = state.metric;
  const scale = axis(rows.flatMap(r => [r.left, r.right]), key);
  const maxCost = Math.max(...rows.map(r => r.cost));
  const [a, b] = study.pair || [methodName(state.baseline), "Method"];
  const heading = '<div class="chartHead"><h2>' + scoreName(key) +
    '</h2><div class="legend"><span><i class="dot open"></i>' + a + '</span><span><i class="dot filled"></i>' + b +
    '</span>' + (key === "central90_coverage" ? '<span><i class="dash"></i>90% target</span>' : "") + '</div></div>';
  const labels = '<div class="grid labels"><span>Inspect method</span><div class="ticks">' + scale.ticks +
    '</div><span>Reference</span><span>Score</span><span>Change</span><span>' + clockName(state.clock) + ' ↓</span></div>';
  const lines = rows.map(({method, left, right, cost}) =>
    '<button class="grid row" type="button" data-method="' + method + '" aria-pressed="' + (state.method === method) + '">' +
    '<span class="method">' + methodName(method) + '</span>' + scale.line(left, right) +
    '<span class="base" title="' + left + '"><span class="sr">Reference </span>' + score(left, key) + '</span>' +
    '<strong title="' + right + '"><span class="sr">Score </span>' + score(right, key) + '</strong>' +
    change(left, right, key) + '<span class="cost" title="' + cost + ' s">' +
    '<span class="bar"><i style="width:' + (maxCost ? cost / maxCost * 100 : 0) + '%"></i></span>' + duration(cost) +
    '</span></button>').join("");
  $("#chart").innerHTML = heading + labels + lines + '<div class="caption"><p>' + guide() +
    '</p><p>' + (id === "sheet" ? "Both scores use the same patch." : "Time covers the filled point.") + '</p></div>';
}

function details(left, right) {
  const r = right;
  if (id === "feedback") {
    const positive = r.fit_positives === undefined ? "" : count(left.fit_positives) + " → " +
      count(r.fit_positives) + " positive rows · ";
    const oov = ["user", "video", "item"].flatMap(name => {
      const field = "unknown_" + name + "_id";
      return r[field] === undefined ? [] : [pct(left[field] / left.test_rows) + " → " +
        pct(r[field] / r.test_rows) + " of rows with unseen " + name + " IDs"];
    });
    return positive + [...oov, count(r.model_rows) + " rows sent to model"].join(" · ");
  }
  if (id === "reference") return count(r.fit_rows) + " support rows · " +
      (r.adapter === "native" ? "Native prediction" : "Digit probabilities");
  if (id === "uplift") return "Positive outcomes · " + count(r.control_positives) + " / " + count(r.control_rows) +
    " control · " + count(r.treated_positives) + " / " + count(r.treated_rows) + " treated";
  if (id === "lexical") return count(r.n_feasible) + " / " + r.n_scored + " feasible · " + pct(r.rouge_l) + " raw ROUGE-L";
  if (id === "airports") return pct(r.exact_mapping) + " complete mappings · " + pct(r.visible_exact) + " exact on visible data";
  if (id === "sheet") return Math.round(r.edit_exact * r.edit_tasks) + " / " + r.edit_tasks +
    " edit tasks correct · " + r.gold_complete_tasks + " fully resolved references";
  return pct(r.central90_coverage) + " coverage · width " + r.width90.toFixed(4) + " · RMSE " + r.theta_rmse.toFixed(4);
}

function inspect() {
  const key = state.metric;
  const rows = pairs(state.method);
  const clocksForSeed = r => ["first_batch", "warm_batch", "activate_seconds"].includes(state.clock) ?
    duration(clockSeconds(r, state.clock)) + " / " + count(r.first_rows) + " rows" : duration(clockSeconds(r, state.clock));
  const lines = rows.map(([left, right]) =>
    '<tr' + (state.seed === String(right.seed) ? ' aria-current="true"' : "") + '><th scope="row">' + right.seed + '</th>' +
    '<td>' + score(left[key], key) + '</td><td>' + score(right[key], key) + '</td><td>' +
    change(left[key], right[key], key) + '</td><td>' + (id === "sheet" ? "—" : clocksForSeed(left)) + '</td><td>' + clocksForSeed(right) +
    '</td><td>' + details(left, right) + '</td></tr>').join("");
  $("#inspection").innerHTML = '<div class="caption"><h2>' + methodName(state.method) +
    ' <span>by seed</span></h2><span>' + clockName(state.clock) + '</span></div>' +
    '<div class="scroller" tabindex="0" role="region" aria-label="All seeds and both timings"><table><thead><tr>' +
    '<th>Seed</th><th>Reference</th><th>Score</th><th>Change</th><th>Ref. time</th><th>Time</th><th>Run details</th>' +
    '</tr></thead><tbody>' + lines + '</tbody></table></div><p class="caption">' + study.time + '</p>';
}

function detailTable(title, columns, rows, caption) {
  const format = (values, tag) => '<tr>' + values.map(value => '<' + tag + '>' + value + '</' + tag + '>').join("") + '</tr>';
  return '<div class="caption"><h2>' + title + '</h2></div>' +
    '<div class="scroller" tabindex="0" role="region" aria-label="' + title + '"><table><thead>' +
    format(columns, "th") + '</thead><tbody>' + rows.map(row => format(row, "td")).join("") +
    '</tbody></table></div><p class="caption">' + caption + '</p>';
}

function drawDiagnostics() {
  const panel = $("#diagnostics");
  panel.hidden = !["lexical", "sheet", "robust"].includes(id);
  if (panel.hidden) return;
  const rows = data.rows.filter(r => state.seed === "mean" || state.seed === String(r.seed));
  if (id === "lexical") {
    const comparisons = rows.filter(r => r.method === "lookahead");
    const cases = comparisons.map(r => [r.seed, count(r.changed), count(r.gained), count(r.lost),
      count(r.n_feasible - r.gained + r.lost), count(r.n_feasible)]);
    panel.innerHTML = detailTable("One-token lookahead versus constrained beam",
      ["Seed", "Text changed", "Became feasible", "Lost feasibility", "Feasible before", "Feasible after"], cases,
      "Each row compares the same 630 prompts. A changed description can keep the same feasibility status. A total of 4,693 human references are available for scoring.");
  }
  if (id === "sheet") {
    const outputs = rows.filter(r => r.condition === "recalculated");
    const agent = outputs.find(r => r.method === "tool-agent");
    const coverage = methods.map(method => {
      const r = outputs.find(x => x.method === method);
      return [methodName(method), Math.round(r.formula_exact * r.formula_tasks) + " / " + count(r.formula_tasks),
        count(r.prediction_unresolved), count(r.gold_unresolved), count(r.gold_complete_tasks) + " / " + r.n_scored];
    });
    panel.innerHTML = detailTable("Formula execution limits",
      ["Method", "Exact formula tasks", "Unresolved output cells", "Unresolved reference cells", "Fully resolved references"],
      coverage, "Unresolved cells count as errors. This makes " + (agent.n_scored - agent.gold_complete_tasks) +
      " tasks impossible to match exactly. Treat recomputed accuracy as a conservative lower bound. " +
      "The agent inspected " + agent.inspect + " tasks, previewed " + agent.recalculate + " patches, kept " +
      agent.accept + " and retried " + agent.retry + " with rules. Counts repeat across seeds.");
  }
  if (id === "robust") {
    const sequence = keys(study.conditions).map(step => {
      const points = rows.filter(r => r.method === state.method && r.task === state.task && r.condition === step);
      const avg = key => mean(points.map(r => r[key]));
      return ['<button data-step="' + step + '">' + study.conditions[step] + '</button>',
        avg("theta_rmse").toFixed(5), pct(avg("central90_coverage")), avg("width90").toFixed(5), avg("swd").toFixed(5),
        duration(avg("online_seconds") / 384)];
    });
    panel.innerHTML = detailTable(methodName(state.method) + " across update budgets",
      ["Budget", "State RMSE ↓", "Coverage → 90%", "Width", "Nominal SWD ↓", "Online per case"], sequence,
      "Choose a budget to compare methods. Each step uses 64 likelihood evaluations per case. Wider intervals can increase coverage without improving recovery of the initial state.");
  }
}

// Across-task evidence is always kept in the current units, with no pooled score.
function drawSummary() {
  const key = state.metric;
  const tasks = keys(study.tasks).filter(task => study.metrics(task).includes(key));
  const panel = $("#summary");
  panel.hidden = tasks.length < 2;
  if (panel.hidden) return;
  const header = methods.map(m => '<th>' + methodName(m) + '</th>').join("");
  const body = tasks.map(task => '<tr' + (task === state.task ? ' aria-current="true"' : "") +
    '><th scope="row"><button data-task="' + task + '">' + study.tasks[task] + '</button></th>' +
    methods.map(method => {
      const row = summarize(method, task);
      return '<td>' + change(row.left, row.right, key) + '</td>';
    }).join("") + '</tr>').join("");
  panel.innerHTML = '<div class="caption"><h2>Change in ' + metrics[key][0] + '</h2>' +
    '<span>Choose a row to inspect it above</span></div>' +
    '<div class="scroller" tabindex="0" role="region" aria-label="Differences by task"><table><thead><tr><th>' +
    study.taskLabel + '</th>' + header + '</tr></thead><tbody>' + body + '</tbody></table></div>';
}

function draw() {
  controls();
  const r = pairs(state.method)[0][1];
  const [n, unit] = scope(r);
  $("#kicker").textContent = study.tasks[state.task] + (study.conditions ? "  /  " + study.conditions[state.condition] : "");
  $("#size").innerHTML = '<strong>' + count(n) + '</strong><span>' + unit + ' per seed</span>';
  drawChart();
  inspect();
  drawDiagnostics();
  drawSummary();
  let note = study.note(state.task);
  if (["feedback", "reference", "uplift"].includes(id)) note += " The simple baseline and CatBoost use a CPU. TabPFN and TabICL use a GPU.";
  if (id === "uplift") note += " IPW ATE " + basisPoints(r.ipw_ate) + " bp · training treatment rate " + pct(r.train_propensity) + ".";
  if (id === "airports") note += " The mask removes " + count(r.site_region) + " site keys and " + count(r.region_country) + " region keys per header style.";
  $("#notes").innerHTML = '<h2>Scope and sources</h2><p>' + note +
    '</p><p>Each source stands alone. Three seeds reuse the same test data. Means weight seeds equally. Times reflect shared hardware. Family exposure cannot establish which weights saw a specific test row.</p>' +
    '<a href="https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/extension-' + id + '.md">Methods</a> · ' +
    '<a href="https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/reports/extension/' + id + '.json">Aggregate report</a> · ' +
    '<a href="https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/reports/extension/figures/' + id + '.svg">Figure (SVG)</a> · ' +
    '<a href="data/' + id + '.csv" download>All seeds in CSV</a>' +
    '<p class="digest">Report SHA-256 <code>' + data.sha256 + '</code></p>';
  markWideTables();
  $("#message").textContent = study.label + ", " + study.tasks[state.task] + ", " + scoreName(state.metric) + ", " + methodName(state.method);
  const params = new URLSearchParams();
  for (const key of ["task", "condition", "metric", "baseline", "clock", "seed", "method"]) {
    if (key === "method" || $("#" + key)) params.set(key, state[key]);
  }
  history.replaceState(null, "", "#" + id + "?" + params);
}

$("#filters").addEventListener("change", event => {
  const key = event.target.id;
  state[key] = event.target.value;
  draw();
  $("#" + key).focus({preventScroll: true});
});
$("#chart").addEventListener("click", event => {
  const button = event.target.closest("[data-method]");
  if (!button) return;
  state.method = button.dataset.method;
  draw();
  $('[data-method="' + state.method + '"]').focus({preventScroll: true});
});
$("main").addEventListener("click", event => {
  const button = event.target.closest("[data-task], [data-step]");
  if (!button) return;
  const key = button.dataset.task ? "task" : "condition";
  state[key] = button.dataset.task || button.dataset.step;
  draw();
  $("#" + key).focus({preventScroll: true});
  $(".hero").scrollIntoView();
});

function markWideTables() {
  for (const div of document.querySelectorAll(".scroller")) {
    div.classList.toggle("wide", div.scrollWidth > div.clientWidth + 1);
  }
}
addEventListener("resize", markWideTables);
addEventListener("hashchange", loadPage);
if (window.KFMExtension) loadPage();
else $("#title").textContent = "Recorded results are missing. See README.md.";
