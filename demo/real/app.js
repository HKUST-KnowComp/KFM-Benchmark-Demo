(() => {
  "use strict";
  const data = window.KFM_DATA || { rows: [], sources: [], metadata: {} };
  const views = {
    leaderboard: ["Leaderboard", "Compare quality and runtime across models on a single task."],
    playground: ["Context Budget Lab", "Change the context budget and compare test errors on the same task and seed."],
    pareto: ["Pareto Explorer", "Find the best quality for a time budget. Change inference splits to study generalization."],
    search: ["Neural Search Explorer", "Replay constrained decoding. Position IDs w1, w2, … replace the original words."],
    posterior: ["Posterior Inference", "Inspect posterior samples and trace convergence on a nonlinear inverse problem."],
  };
  const tracks = { real:"Screened tables", large:"Large-scale reference", search:"Neural search", posterior:"Nonlinear inference" };
  const quality = {
    roc_auc:"ROC AUC", log_loss:"Log loss", accuracy:"Accuracy", macro_f1:"Macro F1", average_precision:"Average precision",
    rmse:"RMSE", mae:"MAE", r2:"R²", feasible_token_accuracy:"Feasible token accuracy",
    token_accuracy:"Token accuracy", feasible_rate:"Feasible rate", exact_match:"Exact match",
    swd:"Sliced Wasserstein distance", energy_regret:"Energy regret", theta_rmse:"Parameter RMSE",
    mean_rmse:"Mean RMSE", marginal_crps:"Marginal CRPS", energy_score:"Energy score", coverage_gap:"90% coverage gap",
  };
  const smaller = new Set(["log_loss","rmse","mae","swd","energy_regret","theta_rmse","mean_rmse",
    "marginal_crps","energy_score","coverage_gap"]);
  const clocks = {
    pipeline:"Fit + full stream", total:"Fit + predictions", stream:"Full stream", predict:"Prediction calls", fit:"Fit", activate:"Fit + first batch",
    first:"First batch", warm:"Warm batch", online:"Online", train:"Train",
    steady:"Warm test pass", forward:"Forward pass", decode:"Decode", offline:"Offline", activation:"Activation",
  };
  const methods = {
    "tabpfn-v2":"TabPFN v2", "tabpfn-v3.5":"TabPFN v3.5", "tabpfn-v35":"TabPFN v3.5",
    "tabicl-v2":"TabICL v2", catboost:"CatBoost", lightgbm:"LightGBM", xgboost:"XGBoost", dummy:"Dummy",
    amortized:"Amortized", "semi-amortized":"Semi-amortized", hmc:"HMC", smc:"SMC", ttt:"TTT",
  };
  const splits = { id:"In distribution", hard:"Hard", ood:"Out of distribution", mismatch:"Mismatch" };
  const $ = id => document.getElementById(id);
  const esc = val => String(val).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const distinct = items => [...new Set(items)];
  const count = v => Number(v).toLocaleString("en-US");
  const dec = v => Math.abs(v) < 0.0001 && v !== 0 ? v.toExponential(3) : v.toFixed(Math.abs(v) <= 1 ? 6 : 4);
  const seconds = v => v === 0 ? "0 s" : v < .001 ? +(v*1e6).toPrecision(4)+" µs" :
    v < 1 ? +(v*1000).toPrecision(4)+" ms" : +v.toPrecision(5)+" s";
  const panel = html => '<div class="panel">'+html+'</div>';
  const empty = msg => panel('<div class="empty">'+msg+'</div>');
  const source = id => data.metadata[id]?.name ||
    ({"kuairand-27k":"KuaiRand-27K", "kuairec":"KuaiRec", "open-bandit":"Open Bandit Dataset"})[id] || id;
  const isTable = r => ["real","large"].includes(r.track);
  const model = id => methods[id] || id.replace(/^search_aware_/,"Search-aware · ")
    .replace(/^classical_/,"Classical · ").replace(/^neural_/,"Neural · ")
    .replace(/ · viterbi$/," · DP").replace(/ · lookahead$/," · A* lookahead")
    .replace(/ · ilp$/," · ILP").replace(/ · beam$/," · Beam");
  const methodIds = {};
  for (const track of Object.keys(tracks)) {
    const ids = distinct(data.rows.filter(r => r.track===track).map(r => r.method)).sort();
    ids.forEach((id,index) => { methodIds[id] = index; });
  }
  const colors = ["#007768","#385cb6","#ad521e","#7957a0","#357c9a","#954457","#788031","#327247",
                  "#84411d","#53618a","#713669","#257582"];
  const marker = m => colors[methodIds[m] % colors.length];
  const dot = m => '<i class="dot" style="--marker:'+marker(m)+'"></i>';
  const table = (head,body) => '<div class="table-frame" tabindex="0"><table class="kfm-table"><thead><tr>'+
    head+'</tr></thead><tbody>'+body+'</tbody></table></div>';
  const tag = text => '<span class="tag">'+esc(text)+'</span>';
  const fields = {};
  // Start with an observed v2 run spanning as many caps as possible.
  const play = {};
  const candidates = data.rows.filter(r => r.method === "tabpfn-v2");
  if (candidates.length) {
    const caps = row => candidates.filter(r => r.source === row.source && r.task === row.task && r.seed === row.seed).length;
    const best = candidates.reduce((a,b) => caps(a) >= caps(b) ? a : b);
    for (const key of ["track","source","task","method","seed"]) play[key] = String(best[key]);
  }
  let current, section, cleanup;
  let sort = "score";
  let chartPoint = 0;

  // Decorative wireframe in the masthead. No report values are encoded here.
  function masthead() {
    function vertex(i,j) {
      const x = (i-16)/8, y = (j-12)/7;
      const z = 93*Math.exp(-((x-.3)**2 + (y+.2)**2)*1.3) - 25*Math.cos(x*2-y);
      return [(265 + i*9-j*10).toFixed(1), (114 + i*2.7+j*2.5-z-48).toFixed(1)].join(",");
    }
    const grid = (rows, cols, f) => Array.from({length:rows},(_,i) =>
      '<path d="M'+Array.from({length:cols},(_,j) => f(i,j)).join(" L")+'"/>').join("");
    $("surface").innerHTML = '<g fill="none" stroke="#74dcc1" stroke-width=".8" opacity=".58">'+
      grid(33,25,vertex)+grid(25,33,(j,i) => vertex(i,j))+'</g>'+
      [[7,12],[18,10],[21,23],[26,6],[12,4],[32,18]].map(([i,j]) =>
        '<circle transform="translate('+vertex(i,j)+')" r="3.3" fill="#abf7d8" stroke="#122f37"/>').join("");
  }

  function provenance() {
    const link = (url,text) => /^https:\/\//.test(url) ? '<a href="'+esc(url)+'">'+esc(text)+'</a>' : esc(text);
    const repo = "https://github.com/HKUST-KnowComp/KFM-Benchmark-Demo/blob/main/licenses/";
    const notices = Object.values(data.metadata).map(d =>
      '<p>'+link(d.source_url,d.name)+" · "+esc((d.attribution?.creators || []).join(", "))+
      " · "+link(d.license_url,d.license_id)+'</p>');
    if (data.rows.some(r => r.track === "large")) {
      notices.push('<p>Large-scale data notices · '+["OpenBandit","KuaiRec","KuaiRand-27K"].map(n =>
        link(repo+n+"-NOTICE.md",n)).join(" · ")+'</p>');
    }
    if (data.search) notices.push('<p>'+link("https://github.com/UniversalDependencies/UD_English-EWT/tree/r2.16",
      "UD English EWT r2.16 contributors")+" · Masked token positions, labels and predictions · "+
      link("https://creativecommons.org/licenses/by-sa/4.0/","CC BY-SA 4.0")+'</p>');
    $("provenance").innerHTML = '<p>Recorded evaluation only. The browser filters results, computes means and draws charts. '+
      'No model runs in this page. Tabular results contain aggregate measurements only. Source terms apply.</p>'+
      notices.join("")+data.sources.map(s => '<p>'+esc(tracks[s.track])+' · '+count(s.cells)+
        ' measurements · '+count(s.failures)+' failed · '+count(s.skipped)+' skipped · SHA-256 <code>'+esc(s.sha256)+'</code></p>').join("");
  }

  // Populate dependent controls using only observed combinations.
  function controls(state, playground) {
    const html = [];
    let rows = data.rows.filter(r => !playground || isTable(r));
    function select(key,label,values,display=String,all) {
      const options = distinct(values).map(v => [String(v),display(v)]);
      if (all) options.unshift(["",all]);
      if (!options.some(([v]) => v === state[key])) state[key] = options[0][0];
      html.push('<label>'+esc(label)+'<select data-key="'+key+'">'+options.map(([v,t]) =>
        '<option value="'+esc(v)+'"'+(state[key] === v ? " selected" : "")+'>'+esc(t)+'</option>').join("")+'</select></label>');
    }
    function filter(key,label,display,all) {
      let values = distinct(rows.map(r => r[key]));
      if (["seed","budget"].includes(key)) values.sort((a,b) => a-b);
      if (key === "method" && playground) values.sort((a,b) => Number(b.startsWith("tabpfn")) - Number(a.startsWith("tabpfn")));
      select(key,label,values,display,all);
      if (state[key] !== "") rows = rows.filter(r => String(r[key]) === state[key]);
    }
    if (!rows.length) return null;
    filter("track","Benchmark",k => tracks[k]);
    if (isTable(rows[0])) filter("source","Dataset",source);
    filter("task",state.track === "posterior" ? "Generalization split" : "Task",k => splits[k] || k);
    filter("method","Model",model,playground ? null : "All models");
    const first = html.splice(0);
    if (current === "leaderboard" && isTable(rows[0]) && state.budget === undefined) state.budget = "256";
    if (state.track !== "search") filter("budget",state.track === "posterior" ? "Steps" : "Context cap",
      count,playground ? null : "All budgets");
    filter("seed","Seed",String,playground ? null : "Mean over seeds");
    select("quality","Quality metric",Object.keys(quality).filter(k => rows.every(r => k in r.quality)),
      k => quality[k]+(smaller.has(k) ? " ↓" : " ↑"));
    select("clock","Timing",Object.keys(clocks).filter(k => rows.every(r => k in r.time)),k => clocks[k]);
    const grid = controls => '<div class="filter-grid" style="--columns:'+controls.length+'">'+controls.join("")+'</div>';
    return { html:'<div class="panel filters">'+grid(first)+grid(html)+'</div>', rows };
  }

  function aggregate(rows,s) {
    const groups = new Map();
    for (const row of rows) {
      const key = JSON.stringify([row.method,row.budget]);
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(row);
    }
    return [...groups.values()].map(group => {
      const mean = f => group.reduce((a,r) => a + f(r),0) / group.length;
      const score = mean(r => r.quality[s.quality]);
      const time = mean(r => r.time[s.clock]);
      const seeds = group.map(r => r.seed).sort((a,b) => a-b);
      const fallbacks = group.reduce((n,r) => n + (r.fallbacks || 0),0);
      const inputs = group.map(r => r.model_rows).filter(Number.isFinite);
      const range = inputs.length ? distinct([Math.min(...inputs), Math.max(...inputs)]).map(count).join("–") : "—";
      return { ...group[0], score, time, seeds, fallbacks, range, loss:smaller.has(s.quality) ? score : -score };
    }).sort((a,b) => sort === "time" ? a.time - b.time || a.loss - b.loss : a.loss - b.loss || a.time - b.time);
  }

  function description(row) {
    const unit = { search:"sentences", posterior:"cases", real:"test rows", large:"test rows" }[row.track];
    const tags = [row.problem,count(row.n)+" "+unit];
    if (row.track === "search") tags.push(count(row.scored)+" tokens","Beam "+row.beam);
    if (isTable(row) && row.scored !== row.n) tags.push(count(row.scored)+" scored");
    return '<div class="tags">'+tags.map(tag).join("")+'</div>';
  }

  function note(rows,s) {
    const row = rows[0], texts = [];

    if (row.track === "large") {
      texts.push("Independent reference data. Some source families have known pretraining exposure.");
      if (row.fit_positives != null) texts.push("Training positives: "+distinct(rows.map(r => r.fit_positives)).join(", ")+" of "+count(row.fit_rows)+".");
      for (const field of ["user_id", "video_id", "item_id"]) {
        if (row.unknown_category_rows?.[field] == null) continue;
        const rates = rows.map(r => 100*r.unknown_category_rows[field]/r.n);
        const bounds = distinct([Math.min(...rates),Math.max(...rates)].map(r => r.toFixed(3)));
        texts.push("Test rows with unseen "+field.split("_")[0]+" IDs: "+bounds.join("–")+"%.");
      }
      texts.push("Full stream includes encoding, prediction and output writing. Prediction calls count model time only.");
      if (rows.some(r => r.deduplicate)) texts.push("Identical encoded inputs can reuse predictions. Model rows show the range of actual inputs across seeds.");
    }
    if (row.track === "real") {
      const holds = (data.holds || []).filter(h => h.task === row.task).map(h => model(h.method));
      if (holds.length) texts.push("Excluded for licensing reasons on this task: "+distinct(holds).join(", ")+".");
      texts.push("Screening excludes documented exposure. Undisclosed training data remain unknown.");
    }
    if (isTable(row)) {
      texts.push("Context is a cap on training rows. Prediction calls include the first batch and exclude the warm repeat.");
      const sizes = rows.map(r => r.fit_rows);
      texts.push("Actual support rows: "+distinct([Math.min(...sizes),Math.max(...sizes)]).map(count).join("–")+".");
      if (row.track === "real") texts.push("Fit includes model setup.");
      if (["first","warm","activate"].includes(s.clock)) {
        const sizes = distinct(rows.map(r => r.first_rows).filter(Number.isFinite));
        if (sizes.length) texts.push("First and warm batch sizes in rows: "+sizes.map(count).join(", ")+".");
      }
      const devices = distinct(rows.map(r => r.gpu || r.device).filter(Boolean));
      if (devices.length) texts.push("Reported hardware: "+devices.join(", ")+".");
    }
    if (row.track === "posterior") {
      const failures = Math.max(...rows.map(r => r.reference.failed));
      const noise = Math.max(...rows.map(r => r.reference.stream_swd));
      texts.push("Reference checks failed on up to "+failures+" of "+row.n+" cases per seed. All cases remain included. The largest mean distance between reference streams was "+dec(noise)+".");
      texts.push("Under shift, nominal posterior accuracy and coverage of the true state can diverge.");
      texts.push("Quality is specific to the selected split. Timing covers all splits together. Steps use each method’s own schedule.");
      if (s.quality === "coverage_gap") texts.push("Coverage gap is the absolute distance from 90% coverage per run.");
    }
    if (row.track === "search") {
      texts.push("Online time includes the first forward pass and decoding across the test set.");
      if (rows.every(r => "steady" in r.time)) texts.push("The warm pass repeats both.");
      texts.push("Fallback counts sum across displayed seeds. A* lookahead uses a bounded beam.");
    }
    if (!s.seed) texts.push("Each row averages its recorded seeds. Check the seed lists before comparing models.");
    return '<p class="note">'+esc(texts.join(" "))+'</p>';
  }

  function scale(value,maximum,color) {
    return '<div aria-hidden="true" class="strip"><i style="--size:'+(maximum ? 100*value/maximum : 0)+'%;--color:'+color+'"></i></div>';
  }
  function ranking(points,s,pareto=false) {
    function heading(key,title) {
      return '<th aria-sort="'+(sort !== key ? "none" : key === "time" || smaller.has(s.quality) ? "ascending" : "descending")+
        '"><button data-sort="'+key+'" class="'+(sort === key ? "active" : "")+'">'+esc(title)+' '+(key === "score" && !smaller.has(s.quality) ? "↑" : "↓")+'</button></th>';
    }
    const hasBudget = points[0].budget !== null;
    const min = Math.min(0,...points.map(p => p.score));
    const max = Math.max(...points.map(p => p.score));
    const longest = Math.max(...points.map(p => p.time));
    const columns = '<th>#</th><th class="left">Model</th>'+(hasBudget ? '<th>'+(s.track === "posterior" ? "Steps" : "Context cap")+'</th>' : "")+
      heading("score",quality[s.quality])+heading("time",clocks[s.clock])+'<th>Seeds</th>'+
      (s.track === "large" ? '<th>Model rows</th>' : '')+
      (pareto ? '<th>Frontier</th>' : '')+(s.track === "search" ? '<th>Fallbacks</th>' : '');
    // Match the analysis script's midranks. Secondary sort order never breaks a tie.
    const rank = p => 1 + points.findIndex(q => p[sort] === q[sort]) +
      (points.filter(q => p[sort] === q[sort]).length - 1) / 2;
    return table(columns,points.map((p,i) => '<tr'+(pareto && i===chartPoint ? ' class="chosen"' : '')+'>'+
      '<td class="rank">'+rank(p)+'</td><td class="model">'+dot(p.method)+
      (pareto ? '<button data-point="'+i+'">'+esc(model(p.method))+'</button>' : esc(model(p.method)))+
      (p.device ? '<span class="device">'+esc(p.device)+'</span>' : '')+'</td>'+
      (hasBudget ? '<td>'+count(p.budget)+'</td>' : '')+
      '<td><div class="measure">'+scale(p.score-min,max-min,"#007768")+'<span>'+dec(p.score)+'</span></div></td>'+
      '<td><div class="measure">'+scale(p.time,longest,"#5975bd")+'<span>'+seconds(p.time)+'</span></div></td>'+
      '<td>'+esc(p.seeds.join(", "))+'</td>'+(s.track === "large" ? '<td>'+p.range+'</td>' : '')+
      (pareto ? '<td>'+(p.front ? '<span class="tag accent">Yes</span>' : '—')+'</td>' : '')+
      (s.track === "search" ? '<td>'+esc(p.fallbacks)+'</td>' : '')+'</tr>').join(""));
  }

  function paretoChart(points,s) {
    const plot = $("plot");
    const front = points.filter(p => p.front).sort((a,b) => a.time-b.time);
    const x = points.map(p => p.time), y = points.map(p => p.score);
    // Use linear time whenever a measured clock contains an actual zero.
    const log = Math.min(...x) > 0;
    const xt = log ? x.map(Math.log10) : x;
    const xmin = Math.min(...xt), xmax = Math.max(...xt);
    const ymin = Math.min(...y), ymax = Math.max(...y);
    const betterLow = smaller.has(s.quality);
    const label = p => [model(p.method),p.budget === null ? "" : count(p.budget)+(s.track === "posterior" ? " steps" : " row cap"),
      quality[s.quality]+" "+dec(p.score),clocks[s.clock]+" "+seconds(p.time),p.front ? "On frontier" : "Dominated"].filter(Boolean).join(" · ");
    function generalization(p) {
      // Compare only the same method, checkpoint and seeds as the selected point.
      return Object.entries(splits).map(([key,title]) => {
        const matched = data.rows.filter(r => r.track === "posterior" && r.task === key &&
          r.method === p.method && r.budget === p.budget && p.seeds.includes(r.seed) && s.quality in r.quality);
        const value = matched.length === p.seeds.length
          ? dec(matched.reduce((total,row) => total + row.quality[s.quality],0) / matched.length) : "—";
        return '<div class="'+(key === p.task ? 'selected-split' : '')+'">'+title+'<strong>'+value+'</strong></div>';
      }).join("");
    }
    function choose(i) {
      chartPoint = i;
      plot.querySelector(".inspect").textContent = label(points[i]);
      if (s.track === "posterior") plot.querySelector(".overview").innerHTML = generalization(points[i]);
      plot.querySelectorAll("circle").forEach((el,j) => {
        el.setAttribute("r",j === i ? 8 : 6);
        el.setAttribute("stroke-width",j === i ? 3 : 1.8);
        el.setAttribute("stroke",j === i ? "#192f39" : marker(points[j].method));
      });
      section.querySelectorAll("tbody tr").forEach((tr,j) => tr.classList.toggle("chosen",i===j));
    }
    function draw() {
      const w = plot.clientWidth - (innerWidth <= 650 ? 16 : 36);
      const h = w < 520 ? 268 : 332;
      const left = 78, right = w-45, top = 48, bottom = h-60;
      const tx = f => left + f*(right-left);
      const ty = f => bottom - f*(bottom-top);
      const cx = p => tx(xmin===xmax ? .5 : ((log ? Math.log10(p.time) : p.time)-xmin)/(xmax-xmin));
      const cy = p => ty(ymin===ymax ? .5 : (betterLow ? ymax-p.score : p.score-ymin)/(ymax-ymin));
      const ticks = (n,flat) => flat ? [.5] : Array.from({length:n},(_,i) => i/(n-1));
      const line = (x1,y1,x2,y2) => '<line stroke="#dce4e4" stroke-dasharray="3 4" x1="'+x1+'" x2="'+x2+'" y1="'+y1+'" y2="'+y2+'"/>';
      const text = (x,y,t,anchor="middle") => '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+esc(t)+'</text>';
      const xgrid = ticks(w<480 ? 3 : w<760 ? 5 : 8,xmin===xmax).map(f => {
        const value = xmin+f*(xmax-xmin);
        return line(tx(f),top,tx(f),bottom)+text(tx(f),bottom+23,seconds(log ? 10**value : value));
      }).join("");
      const ygrid = ticks(6,ymin===ymax).map(f => line(left,ty(f),right,ty(f))+
        text(left-12,ty(f)+4,dec(ymin+(betterLow ? 1-f : f)*(ymax-ymin)),"end")).join("");
      const edge = '<polyline points="'+front.map(p => cx(p)+","+cy(p)).join(" ")+
        '" fill="none" stroke="#007768" stroke-width="2" stroke-dasharray="6 4"/>';
      const dots = points.map((p,i) => '<circle role="button" tabindex="0" aria-label="'+esc(label(p))+
        '" data-point="'+i+'" cx="'+cx(p)+'" cy="'+cy(p)+'" fill="'+(p.front ? marker(p.method) : "white")+
        '"><title>'+esc(label(p))+'</title></circle>').join("");
      plot.innerHTML = '<svg viewBox="0 0 '+w+' '+h+'" aria-label="Quality versus time">'+
        text(12,18,quality[s.quality]+(betterLow ? " ↓" : " ↑"),"start")+xgrid+ygrid+edge+dots+
        text(w/2,h-6,clocks[s.clock]+(log ? " (log scale)" : " (linear scale)"))+
        '</svg><p class="inspect" aria-live="polite"></p>'+
        (s.track === "posterior" ? '<div aria-label="Quality across matching inference splits" class="overview"></div>' : '');
      plot.querySelectorAll("circle").forEach((el,i) => {
        el.onmouseenter = el.onfocus = () => choose(i);
        el.onkeydown = event => {
          if (["Enter"," "].includes(event.key)) { event.preventDefault(); choose(i); }
        };
      });
      choose(chartPoint);
    }
    section.querySelectorAll("[data-point]").forEach(el => { el.onclick = () => choose(+el.dataset.point); });
    plot.onclick = e => { if (e.target.dataset.point) choose(+e.target.dataset.point); };
    draw();
    window.addEventListener("resize",draw);
    return () => window.removeEventListener("resize",draw);
  }

  function comparison(rows,s,pareto) {
    const points = aggregate(rows,s);
    for (const p of points) {
      p.front = !points.some(q => q.time <= p.time && q.loss <= p.loss && (q.time < p.time || q.loss < p.loss));
    }
    const names = distinct(points.map(p => p.method));
    const counter = count(names.length)+(names.length===1 ? " model" : " models")+" · "+count(rows.length)+
      (rows.length === 1 ? " recorded run" : " recorded runs");
    const title = pareto ? "Quality vs. time" : "Ranked results";
    const caption = pareto ? "Solid points mark the frontier. Select a point or model to inspect it." : counter;
    const lead = '<div class="bar"><div><h2>'+title+'</h2><p class="quiet">'+caption+'</p></div>'+
      description(rows[0])+'</div>';
    const plot = pareto ? '<div id="plot" class="plot"></div>' : "";
    const other = pareto ? "leaderboard" : "pareto";
    const foot = '<div class="footnote"><span>'+(pareto ?
      'A result is dominated when another is at least as good on both axes and better on one.' :
      'Sort by quality or time. Ties share the mean rank. Bars show magnitude within each column.')+
      '</span><a href="#'+other+'">'+(pareto ? "View leaderboard" : "Explore trade-offs")+' →</a></div>';
    return { html:panel(lead+plot+ranking(points,s,pareto)+foot)+note(rows,s), points };
  }

  function playground(row,s) {
    const contexts = data.rows.filter(r => ["track","source","task","method","seed"].every(k => r[k] === row[k]))
      .sort((a,b) => a.budget-b.budget);
    const head = '<div class="bar"><div><h2>'+esc(model(row.method))+'</h2><p class="quiet">Seed '+esc(row.seed)+
      ' · '+esc(row.device || "Recorded run")+'</p></div>'+description(row)+'</div>';
    const stats = [["Rows fitted",count(row.fit_rows)],["Context cap",count(row.budget)],
      [quality[s.quality],dec(row.quality[s.quality])],[clocks[s.clock],seconds(row.time[s.clock])]];
    const overview = '<div class="overview">'+stats.map(([k,v]) => '<div>'+esc(k)+'<strong>'+esc(v)+'</strong></div>').join("")+'</div>';
    const timings = distinct([s.clock,"fit","first","warm"]);
    const budgets = table('<th class="left">Context cap</th><th>Rows fitted</th><th>'+quality[s.quality]+'</th>'+
      timings.map(t => '<th>'+clocks[t]+'</th>').join(""),
      contexts.map(c => '<tr'+(c===row ? ' class="chosen"' : '')+'><td class="left"><button data-budget="'+c.budget+
        '">'+count(c.budget)+(c===row ? " ✓" : " →")+'</button></td><td>'+count(c.fit_rows)+'</td><td>'+dec(c.quality[s.quality])+
        '</td>'+timings.map(t => '<td>'+seconds(c.time[t])+'</td>').join("")+'</tr>').join(""));
    const summary = panel(head+overview+budgets+'<div class="footnote">'+(contexts.length>1 ?
      "Select a cap to inspect its test metrics. Every row uses the same task and seed." :
      "Only one context was evaluated for this task, model and seed.")+'</div>');
    const others = data.rows.filter(r => r !== row && ["track","source","task","seed"].every(k => r[k] === row[k]) &&
      (r.method === row.method || r.budget === row.budget)).sort((a,b) =>
      Number(b.method === row.method)-Number(a.method === row.method) || a.budget-b.budget);
    const baseline = others.find(r => r.method+":"+r.budget === s.reference) || others[0];
    const compare = !baseline ? "" : '<label class="against">Compare with<select data-key="reference">'+
      others.map(r => '<option value="'+esc(r.method+":"+r.budget)+'"'+(r===baseline ? " selected" : "")+'>'+
      esc(model(r.method))+" · "+count(r.budget)+' row cap</option>').join("")+'</select></label>';
    const columns = '<th class="left">Quality metric</th><th>Selected run</th>'+
      (baseline ? '<th>Comparison</th><th>Difference</th>' : "");
    const metrics = r => "accuracy" in r.quality ? { error_rate:1-r.quality.accuracy, ...r.quality } : r.quality;
    const selected = metrics(row);
    const reference = baseline && metrics(baseline);
    const body = Object.entries(selected).map(([key,v]) => {
      const down = key === "error_rate" || smaller.has(key);
      const metric = key === "error_rate" ? "Error rate" : quality[key];
      const delta = reference && v-reference[key];
      const style = delta === 0 ? "" : (down ? delta<0 : delta>0) ? "accent" : "miss";
      const other = !reference ? "" : !(key in reference) ? '<td>—</td><td>—</td>' :
        '<td>'+dec(reference[key])+'</td><td><span class="tag '+style+'">'+(delta>0 ? "+" : "")+dec(delta)+'</span></td>';
      return '<tr><td class="left">'+esc(metric)+(down ? " ↓" : " ↑")+'</td><td>'+dec(v)+'</td>'+other+'</tr>';
    }).join("");
    const caption = baseline ? "Difference is selected minus comparison. Green marks improvements." :
      "No paired run is available for this seed and budget or model.";
    return summary+'<div class="section-gap">'+panel('<div class="bar"><div><h2>Quality and error analysis</h2>'+
      '<p class="quiet">'+caption+'</p></div>'+compare+'</div>'+table(columns,body))+'</div>'+note([row],s);
  }

  function render(focus) {
    cleanup?.();
    cleanup = null;
    chartPoint = 0;
    if (["search","posterior"].includes(current)) {
      if (data[current]) window.KFMReplays.render(section,current,data[current]);
      else section.innerHTML = empty("No replay for this benchmark is included in this build.");
      return;
    }
    const inPlay = current === "playground";
    const state = inPlay ? play : fields;
    const filtered = controls(state,inPlay);
    if (!filtered) {
      section.innerHTML = empty(data.rows.length ? "No tabular results in this build." :
        'No recorded results loaded. See the <a href="./README.md">build instructions</a>.');
      return;
    }
    const result = inPlay ? {html:playground(filtered.rows[0],state)} : comparison(filtered.rows,state,current==="pareto");
    section.innerHTML = filtered.html+result.html;
    for (const table of section.querySelectorAll(".kfm-table")) {
      const headings = [...table.querySelectorAll("th")];
      for (const td of table.querySelectorAll("td")) td.dataset.label = headings[td.cellIndex].textContent;
    }
    if (current === "pareto") cleanup = paretoChart(result.points,state);
    for (const el of section.querySelectorAll("[data-key]")) {
      el.onchange = () => {
        const key = el.dataset.key;
        state[key] = el.value;
        if (["track","source","task"].includes(key)) {
          delete state.method;
          delete state.budget;
          delete state.seed;
          delete state.quality;
          sort = "score";
        }
        if (key === "track") delete state.clock;
        if (key === "quality") sort = "score";
        render('[data-key="'+key+'"]');
      };
    }
    for (const el of section.querySelectorAll("[data-sort]")) {
      el.onclick = () => { sort = el.dataset.sort; render('[data-sort="'+sort+'"]'); };
    }
    for (const el of section.querySelectorAll("[data-budget]")) {
      el.onclick = () => { state.budget = el.dataset.budget; render('[data-budget="'+state.budget+'"]'); };
    }
    if (focus) section.querySelector(focus)?.focus({preventScroll:true});
  }

  function navigate() {
    const id = location.hash.slice(1);
    if (current === "leaderboard" && id === "pareto") fields.budget = "";
    if (current === "pareto" && id === "leaderboard") delete fields.budget;
    current = Object.hasOwn(views,id) ? id : "leaderboard";
    section = $(current);
    for (const name of Object.keys(views)) $(name).hidden = current !== name;
    document.querySelectorAll("nav a").forEach(a => {
      if (a.hash.slice(1) === current) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    $("terms").hidden = !data.rows.some(r => r.method.startsWith("tabpfn")) ||
      !["leaderboard","playground","pareto"].includes(current);
    $("nc").hidden = !data.rows.some(r => r.noncommercial_only);
    $("title").textContent = views[current][0];
    $("subtitle").textContent = views[current][1];
    $("chapter").textContent = "0"+(Object.keys(views).indexOf(current)+1)+" / 05";
    document.title = views[current][0]+" · KFM Benchmark Demo";
    render();
    window.scrollTo(0,0);
  }
  for (const anchor of document.querySelectorAll("header a[href^='#']")) {
    anchor.onclick = event => {
      if (anchor.hash === location.hash) { event.preventDefault(); window.scrollTo(0,0); }
    };
  }
  document.querySelector(".skip").onclick = () => $("content").focus();
  $("preview").hidden = !data.preview;
  masthead();
  provenance();
  window.addEventListener("hashchange",navigate);
  navigate();
})();
