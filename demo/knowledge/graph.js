/* Local replay of linked evidence and recorded site-set predictions. */
(() => {
  "use strict";
  const methods = {
    visible: ["Visible", "Follow the region path only. A missing region leaves the site unassigned."],
    fallback: ["Fallback", "Use the direct link when the path is missing. In a conflict, keep the path."],
    vote: ["Vote", "Resolve conflicts using regional agreement and support for each country among other sites."],
    mlp: ["MLP", "Use a learned classifier on graph statistics to choose a visible route or abstain."]
  };
  const names = Object.fromEntries(Object.entries(methods).map(([k, v]) => [k, v[0]]));
  const groups = {all:"All graphs", clean:"Clean", delete:"Deletion", mixed:"Mixed"};
  const metrics = {
    positive_exact:["Positive exact", "Exact answers after excluding empty reference sets and reference counts of zero."],
    exact:["Exact answers", "A set needs every reference member and no extras. Counts must match exactly."],
    sites_f1:["Sites F1", "Micro F1 pools site matches, extra sites and missing sites across site queries."],
    regions_f1:["Regions F1", "Micro F1 pools region matches, extras and misses across queries for regions with scheduled service."],
    count_exact:["Count accuracy", "Share of scheduled service counts that match the reference exactly."],
    count_mae:["Count MAE", "Mean absolute error in scheduled site counts. Smaller errors are better."]
  };
  const clocks = {online_seconds:"Warm test pass", activation_seconds:"First test pass", offline_seconds:"Fit"};
  const steps = ["Region path", "Direct link", "Reference", "Predictions"];

  function replay(panel, examples, {esc, count, options}) {
    const labels = examples.map((ex, i) => {
      const n = examples.slice(0, i).filter(x=>x.condition===ex.condition).length;
      return groups[ex.condition]+(ex.condition==="mixed" ? " "+(n+1) : "")+" · case "+ex.case_id;
    });
    let index = Math.max(0, examples.findIndex(e=>e.condition==="mixed" && e.path!==e.query.country));
    let step = 0, timer;
    panel.innerHTML = `<div class="tools">
      <label>Recorded query<select class="case">${options(labels, String(index))}</select></label>
      <label>Follow a method<select class="method">${options(names, "fallback")}</select></label>
      <div class="transport">
        <button class="secondary previous" aria-label="Previous step">←</button>
        <button class="play">▶ Play</button>
        <button class="secondary next" aria-label="Next step">→</button>
      </div>
    </div>
    <div class="steps">${steps.map((s,i)=>`<button data-index="${i}"><span>${i+1}</span>${s}</button>`).join("")}</div>
    <div class="scene" aria-live="polite"></div><div class="context"></div>`;
    const get = selector => panel.querySelector(selector);
    const example = get(".case"), method = get(".method"), play = get(".play");
    const previous = get(".previous"), next = get(".next");
    // All decisions use the full IDs. Short labels keep the two routes legible on a phone.
    function id(raw) {
      const value = raw.split(":").slice(1).join(":");
      const label = value.length > 12 ? value.slice(0,7)+"…"+value.slice(-4) : value;
      return `<code title="${esc(raw)}" aria-label="${esc(raw)}">${esc(label)}</code>`;
    }
    function diagram(ex) {
      const country = ex.query.country;
      const node = (label, value, state="", note="") => `<div class="gq-node ${state}">
        <span>${label}</span>${value ? id(value) : "<b>—</b>"}${note ? `<small>${note}</small>` : ""}
      </div>`;
      function endpoint(value) {
        if (!value) return node("Country", null, "absent", "No route");
        if (step < 2) return node("Country", value);
        const match = value === country;
        return node("Country", value, match ? "correct" : "incorrect", match ? "Matches" : "Wrong country");
      }
      const edge = (label, value) => `<div class="gq-edge${value ? "" : " absent"}"><span>${label}</span><i></i></div>`;
      const routeClass = value => step < 2 || !value ? "" : value===country ? " hit" : " miss";
      return `<div class="gq-map">
        <div class="gq-origin">${node("Site", ex.site, "origin")}</div>
        <div class="gq-route${routeClass(ex.path)}">
          ${edge("inRegion",ex.region)}
          ${node("Region",ex.region,ex.region ? "" : "absent",ex.region ? "" : "Link missing")}
          ${edge("inCountry",ex.path)}${endpoint(ex.path)}
        </div>
        <div class="gq-route direct${routeClass(ex.direct)}">${step===0
          ? '<div class="gq-hidden">Direct evidence appears in step 2</div>'
          : edge("inCountry",ex.direct)+endpoint(ex.direct)}</div>
      </div>`;
    }
    function predictions(ex) {
      const cards = Object.entries(names).map(([key,label]) => {
        const {included,size,hits} = ex.models[key];
        const extra = size-hits, missing = ex.gold_size-hits;
        return `<button data-method="${key}" aria-pressed="${method.value===key}">
          <strong>${label}</strong>
          <span class="gq-outcome${included ? "" : " missed"}">${included ? "✓ Site included" : "× Site missed"}</span>
          <span>${count(hits)} correct · ${count(size)} returned</span>
          <span>${extra || missing ? count(missing)+" missing · "+count(extra)+" extra" : "Exact answer"}</span>
        </button>`;
      }).join("");
      return `<div class="gq-answer"><h3>Complete answer · ${count(ex.gold_size)} reference ${ex.gold_size===1 ? "site" : "sites"}</h3>
        <p class="quiet">Select a method to inspect it. Including this site alone does not guarantee an exact answer.</p>
        <div class="gq-cards">${cards}</div></div>`;
    }
    function explain(ex) {
      const {path,direct,query} = ex;
      const key = method.value;
      const [name, description] = methods[key];
      const route = path ? "The region links this site to a country in two hops." :
        "The site has no complete route through a region.";
      const comparison = !direct ? "The direct link is missing." : !path ? "Only the direct link supplies a country." :
        path===direct ? "Both routes reach the same country." : "The two routes point to different countries.";
      const evidence = [path===query.country, direct===query.country];
      const reveal = evidence.every(Boolean) ? "Both routes agree with the reference." :
        evidence[0] ? "Only the region path agrees with the reference." :
        evidence[1] ? "Only the direct link agrees with the reference." : "Neither route supplies the reference country.";
      const {included, size, hits} = ex.models[key];
      const result = size===hits && size===ex.gold_size ? "The answer set is exact." :
        count(hits)+" of "+count(size)+" returned sites match the reference set of "+count(ex.gold_size)+".";
      const title = ["Two hops via a region", "One hop from the site", "This site belongs", name+(included ? " found this site" : " missed this site")][step];
      const body = [route, comparison, reveal, reveal+" "+result][step];
      return `<aside class="gq-details"><h3>${title}</h3><p>${body}</p>
        <div><strong>${name}</strong><p>${description}</p></div>
        <button class="secondary gq-forward">${["Show direct link →","Reveal answer →","Compare methods →","Start again ↺"][step]}</button>
      </aside>`;
    }
    function draw() {
      const ex = examples[index];
      previous.disabled = step===0;
      next.disabled = step===steps.length-1;
      play.textContent = timer ? "Ⅱ Pause" : step===steps.length-1 ? "↻ Replay" : "▶ Play";
      panel.querySelectorAll("[data-index]").forEach((el,i) => {
        el.classList.toggle("done",i<step);
        if (i===step) el.setAttribute("aria-current","step");
        else el.removeAttribute("aria-current");
      });
      get(".scene").innerHTML = `<div class="scene-title"><div>
        <h2>Which sites belong in the answer?</h2>
        <p class="gq-query">Find all sites of type <code>${esc(ex.query.type)}</code> in country ${id(ex.query.country)}.</p>
        </div><span class="status">${groups[ex.condition]} · seed 7</span></div>
        <div class="gq-layout">${diagram(ex)}${explain(ex)}</div>${step===3 ? predictions(ex) : ""}`;
      get(".context").textContent = "Recorded row "+ex.row_id+" · Case "+ex.case_id+" · Query index "+ex.query_index+" · Playback speed is illustrative.";
    }
    function stop() {
      clearInterval(timer);
      timer = null;
    }
    function go(i) {
      stop();
      step = i;
      draw();
    }
    previous.onclick = () => go(step-1);
    next.onclick = () => go(step+1);
    example.onchange = () => { index=Number(example.value); go(0); };
    method.onchange = () => go(step);
    get(".steps").onclick = e => {
      const button = e.target.closest("button");
      if (button) go(Number(button.dataset.index));
    };
    get(".scene").onclick = e => {
      const button = e.target.closest("button");
      if (!button) return;
      if (button.dataset.method) {
        method.value = button.dataset.method;
        go(step);
        get(`[data-method="${method.value}"]`).focus({preventScroll:true});
      } else {
        go((step+1)%steps.length);
        get(".gq-forward").focus({preventScroll:true});
      }
    };
    play.onclick = () => {
      if (timer) return go(step);
      if (step===steps.length-1) step=0;
      timer = setInterval(()=>{
        step++;
        if (step===steps.length-1) stop();
        draw();
      }, 2750);
      draw();
    };
    draw();
    return stop;
  }

  // Show all three paired conditions beside the pooled value. Each run supplies
  // a single full-panel time, so the clock stays independent of column choice.
  function comparison(panel, rows, {count, duration, percent, options, esc}) {
    const seeds = [...new Set(rows.map(r=>r.seed))].sort((a,b)=>a-b);
    const select = (field,title,values) => `<label>${title}<select data-field="${field}">${options(values)}</select></label>`;
    panel.innerHTML = `<div class="bar"><div><h2>Accuracy and runtime</h2>
      <p class="quiet">Compare the same queries across graph conditions. Select a method to see its individual runs.</p></div></div>
      <div class="filters">
        ${select("metric","Quality metric",Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,v[0]])))}
        ${select("group","Rank by",groups)}
        ${select("clock","Timing",clocks)}
        <label>Aggregation<select data-field="seed"><option value="">Mean over seeds</option>
          ${options(Object.fromEntries(seeds.map(s=>[s,"Seed "+s])))}</select></label>
      </div>
      <p class="gq-caption"></p><div class="gq-matrix"></div>
      <div class="run-info" aria-live="polite"></div><p class="timing-note quiet"></p>`;
    const get = selector => panel.querySelector(selector);
    const field = key => get(`select[data-field="${key}"]`).value;
    const matrix = get(".gq-matrix");
    const scores = (row, group) => group==="all" ? row.metrics : row.by_condition[group];
    const mean = values => values.reduce((a,b)=>a+b,0)/values.length;
    const columns = Object.keys(groups);
    let picked;
    function draw() {
      const metric = field("metric"), clock = field("clock"), group = field("group"), seed = field("seed");
      const lower = metric==="count_mae";
      const format = lower ? n=>n.toFixed(5) : percent;
      const chosen = rows.filter(r=>!seed || String(r.seed)===seed);
      const points = Object.keys(names).map(key=>{
        const runs = chosen.filter(r=>r.method===key).sort((a,b)=>a.seed-b.seed);
        const quality = Object.fromEntries(columns.map(c=>[c,mean(runs.map(r=>scores(r,c)[metric]))]));
        return {key,runs,quality,time:mean(runs.map(r=>r[clock]))};
      }).sort((a,b)=>(lower ? 1 : -1)*(a.quality[group]-b.quality[group]) || a.time-b.time);
      const maxTime = Math.max(...points.map(p=>p.time));
      const maxError = Math.max(...points.flatMap(p=>Object.values(p.quality)));
      const denominator = m => metric==="exact" ? m.n_queries : metric==="positive_exact" ? m.n_positive : m.n_queries/3;
      const n = denominator(chosen[0].metrics), part = denominator(chosen[0].by_condition.clean);
      get(".gq-caption").textContent = metrics[metric][1]+" "+count(n)+" queries overall · "+count(part)+" per condition.";
      const col = key => groups[key]+(key===group ? (lower ? " ↓" : " ↑") : "");
      const cell = (label,value,scale,text,style) => `<span class="gq-cell ${style}">
        <small>${label}</small>${text}<i style="--width:${scale ? 100*value/scale : 0}%"></i></span>`;
      matrix.innerHTML = `<div class="gq-row gq-head"><span>Method</span>
        ${columns.map(c=>`<span>${col(c)}</span>`).join("")}<span>Time ↓</span></div>`+
        points.map(p=>`<button class="gq-row" data-method="${p.key}">
          <span>${names[p.key]} <small>${p.runs[0].device.startsWith("cuda") ? "GPU" : "CPU"}</small></span>
          ${columns.map(c=>cell(col(c),p.quality[c],lower ? maxError : 1,format(p.quality[c]),
            (c===group ? "ranked " : "")+(lower ? "error" : ""))).join("")}
          ${cell("Time ↓",p.time,maxTime,duration(p.time),"clock")}</button>`).join("");
      function inspect(key) {
        picked = key;
        matrix.querySelectorAll("button").forEach(el=>el.setAttribute("aria-pressed",String(key===el.dataset.method)));
        const point = points.find(p=>p.key===key);
        const delta = point.quality.mixed - point.quality.clean;
        const change = delta===0 ? "No change" :
          (delta>0 ? "+" : "−") + (lower ? Math.abs(delta).toFixed(5)+" sites" : (100*Math.abs(delta)).toFixed(4)+" percentage points");
        get(".run-info").innerHTML = `<strong>${names[key]} · ${groups[group]}</strong>${methods[key][1]}
          <p class="advantage">${change} in ${metrics[metric][0]} from clean to mixed graphs.</p>
          <div class="runs">${point.runs.map(r=>`<span>Seed ${esc(r.seed)} · ${format(scores(r,group)[metric])} · ${duration(r[clock])}</span>`).join("")}</div>`;
      }
      matrix.onclick = e => {
        const button = e.target.closest("button");
        if (button) inspect(button.dataset.method);
      };
      inspect(picked || points[0].key);
      const timeNote = clock==="offline_seconds" ? "Fit covers model preparation." :
        "Each pass includes indexing all "+count(chosen[0].metrics.n_scored)+" graphs and answering every query. It excludes file I/O.";
      get(".timing-note").textContent = timeNote+" Faster methods rank first on ties. "+
        (lower ? "MAE bars span zero to the largest displayed error." : "Score bars span 0–100%.")+
        " Time bars span zero to the slowest displayed time.";
    }
    panel.querySelectorAll("select").forEach(el=>{el.onchange=draw;});
    draw();
  }

  window.KFMViews.graph = {
    label: "Graph Queries", eyebrow:"OurAirports", title:"Graph Query Explorer",
    subtitle:"Can a second route rescue a missing link? Trace a site through an airport graph and test what happens when two routes disagree.",
    render(root, study, ui) {
      const {n_queries,n_scored} = study.rows[0].metrics;
      root.innerHTML = `<div class="summary">
          <p><strong>OurAirports</strong> · ${ui.count(n_queries)} queries · ${ui.count(n_scored)} test graphs · ${Object.keys(names).length} methods</p>
          <a class="jump" href="#gq-scores">Compare algorithms ↓</a></div>
        <section class="panel gq-replay" aria-label="Graph query replay"></section>
        <section class="panel" id="gq-scores" tabindex="-1"></section>
        <details class="panel protocol">
          <summary>How to read this experiment</summary>
          <p>Each test case appears three times with identical questions and reference answers. Clean graphs preserve all links.
          Deletion removes some site links to regions or countries. Mixed graphs can also redirect a link to a different country or a region abroad.</p>
          <p>For each country and site type, one query asks for all matching sites, one counts those with scheduled service and one asks for regions with matching scheduled sites. A direct country link alone cannot recover a missing region.</p>
          <p>The four seed 7 examples use reference members chosen by their visible evidence before inspecting predictions. They illustrate two opposing conflicts, one deletion and one intact graph. The table uses the full study. IDs are shortened for display. Hover over an ID for its full value. Each mean averages the selected metric or time across seeds 7, 17 and 29.</p>
          <p>All methods use the visible graph. The MLP learns from training answers. CPU and GPU labels identify different compute settings. No model runs in this viewer.</p>
        </details>
        <p class="credits">Public-domain data from <a href="https://ourairports.com/data/">OurAirports</a>. KFM designed this evaluation independently.</p>`;
      const scores = root.querySelector("#gq-scores");
      root.querySelector(".jump").onclick = e=>{e.preventDefault(); scores.focus({preventScroll:true}); scores.scrollIntoView();};
      comparison(scores, study.rows, ui);
      return replay(root.querySelector(".gq-replay"), study.examples, ui);
    }
  };
})();
