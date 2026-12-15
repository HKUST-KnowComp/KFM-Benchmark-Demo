/* Each replay compares the same query and candidate under three header styles. */
(() => {
  "use strict";
  const methods = {
    lexical:{name:"Header match",description:"Use header similarity alone to assign unique columns to roles."},
    forest:{name:"Forest",description:"Score each column with ExtraTrees using headers and value statistics, then assign roles one to one."},
    mlp:{name:"MLP",description:"Use a neural column classifier and a one-to-one assignment of columns to roles."},
    joint:{name:"Joint",description:"Combine ExtraTrees scores with table structure, key uniqueness and reference coverage."}
  };
  const names = Object.fromEntries(Object.entries(methods).map(([id,m])=>[id,m.name]));
  const styles = {clean:"Original", alias:"Aliases", opaque:"Opaque"};
  const stages = ["Headers","Roles","Edges","Answer"];
  const links = [
    ["site_type","type","site_id","site_type"],
    ["site_region","inRegion","site_id","site_region"],
    ["region_country","inCountry","region_id","region_country"]
  ];
  const roleAt = (mapping,i,j)=>Object.keys(mapping).find(r=>mapping[r][0]===i && mapping[r][1]===j);
  const hits = (example, model)=>Object.entries(example.mapping).filter(([role,[i,j]])=>
    model.mapping[role][0]===i && model.mapping[role][1]===j).length;

  function replay(panel, {examples,errors}, {esc,options,count}) {
    const stories = {
      25:["Control","lexical"], 31:["Key swap","forest"], 32:["Name swap","mlp"]
    };
    const story = ex=>stories[ex.case_id] || ["Site query","lexical"];
    const labels = examples.map(ex=>"Case "+ex.case_id+" · "+story(ex)[0]+" · query "+ex.query_index);
    const start = examples.findIndex(ex=>ex.case_id===31);
    panel.innerHTML = `<div class="tools">
      <label>Recorded site query<select class="case">${options(labels,String(start))}</select></label>
      <label>Mapping method<select class="method">${options(names,"forest")}</select></label>
      <div class="transport">
        <button class="secondary pl-failure">Find a miss</button>
        <button class="secondary previous" aria-label="Previous step">←</button>
        <button class="secondary next" aria-label="Next step">→</button>
        <button class="play">▶ Play</button>
      </div>
    </div>
    <div class="steps">${stages.map((s,i)=>`<button data-index="${i}"><span>${i+1}</span>${s}</button>`).join("")}</div>
    <div class="pl-band"><p></p><div role="group" aria-label="Header style">
      ${Object.entries(styles).map(([id,title])=>`<button data-schema="${id}">${title}</button>`).join("")}
    </div></div>
    <div class="scene" aria-live="polite"></div>
    <div class="context"><span>Seed 7 · Examples chosen after evaluation · Illustrative playback speed</span>
      <span>Table order, column order, values and reference answers stay fixed.</span></div>`;
    const get = selector=>panel.querySelector(selector);
    const picker = get(".case"), method = get(".method"), scene = get(".scene");
    const play = get(".play"), failure = get(".pl-failure");
    let step = 0, style = "opaque", timer, focusRole = "site_region", missIndex = 0;
    const misses = [];
    examples.forEach((ex,i)=>Object.entries(ex.schemas).forEach(([schema,record])=>{
      for (const [key,m] of Object.entries(record.models)) {
        if (!m.included) misses.push({i,schema,key});
      }
    }));
    failure.hidden = !misses.length;
    const short = v=>`<code title="${esc(v)}">${esc(v.replace(/[0-9a-f]{32}/gi,x=>x.slice(0,7)+"…"+x.slice(-3)).replace(/^(site|country|region):/,""))}</code>`;
    const marked = (text,bad)=>`<span class="status${bad ? " warn" : ""}">${text}</span>`;
    const heading = (title,subtitle,status)=>`<div class="scene-title"><div><h2>${title}</h2><p class="quiet">${subtitle}</p></div>${status}</div>`;
    const safeRole = role=>esc(role).replaceAll("_","_<wbr>");
    function columns(ex, record, model) {
      const expected = Object.keys(ex.mapping).length, correct = hits(ex,model);
      const tables = record.columns.map((headers,i)=>{
        const body = headers.map((header,j)=>{
          const reference = roleAt(ex.mapping,i,j), predicted = roleAt(model.mapping,i,j);
          const wrong = step && reference!==predicted;
          const original = ex.schemas.clean.columns[i][j];
          return `<button data-role="${esc(reference)}" class="${wrong ? "pl-error" : ""}" aria-pressed="${reference===focusRole}">
            <code>${step ? esc(header) : esc(original)}</code><span>→</span>
            <span>${step ? safeRole(predicted) : esc(header)}
              ${wrong ? `<small>Expected ${safeRole(reference)}</small>` : ""}</span></button>`;
        }).join("");
        return `<div class="pl-table"><h3>Table ${i+1}<small>${headers.length} columns</small></h3>
          <div class="pl-col-labels"><span>${step ? "Header" : "Original"}</span><span>${step ? "Assigned role" : styles[style]}</span></div>${body}</div>`;
      }).join("");
      const [i,j] = ex.mapping[focusRole];
      const selected = Object.entries(styles).map(([schema,title])=>{
        const entry = ex.schemas[schema];
        const assigned = roleAt(entry.models[method.value].mapping,i,j);
        const wrong = step && focusRole!==assigned;
        return `<div class="${wrong?"pl-error":""}"><small>${title}</small>
          <code>${esc(entry.columns[i][j])}</code>${step ? `<span>${wrong ? "×" : "✓"} ${safeRole(assigned)}</span>` : ""}</div>`;
      }).join("");
      const description = step ? methods[method.value].description :
        "Switch header styles above. Select a column to follow its names across all three versions.";
      return heading(step ? "Which roles did the mapper recover?" : "Same columns, different names",
        description,step ? marked(correct+" / "+expected+" roles correct",correct!==expected) : marked(expected+" input columns"))+
        `<div class="pl-tables">${tables}</div><div class="pl-inspect">
          <div><h3>Table ${i+1} · column ${j+1}</h3>
            <span>${step ? "Reference · "+safeRole(focusRole) : "Header comparison"}</span></div>${selected}</div>`;
    }
    function chain(ex,model) {
      const node = (label,v)=>`<div class="entity"><span>${label}</span>${short(v)}</div>`;
      const edge = ([key,predicate])=>`<div class="edge ${key==="site_type"?"pl-reverse ":""}${model[key]?"":"lost"}">
        ${predicate}<i></i><small>${model[key] ? "Present" : "Missing"}</small></div>`;
      return `<div class="chain pl-chain">${node("Type",ex.query.type)}${edge(links[0])}
        ${node("Site",ex.site)}${edge(links[1])}${node("Region",ex.region)}${edge(links[2])}
        ${node("Country",ex.query.country)}</div>`;
    }
    function edges(ex,record,model) {
      const n = links.filter(([key])=>model[key]).length;
      const cards = links.map(([key,predicate,subject,object])=>{
        const bindings = [subject,object].map(role=>{
          const [i,j] = model.mapping[role];
          const [a,b] = ex.mapping[role];
          const correct = i===a && j===b;
          return `<p class="${correct ? "" : "pl-error"}"><span>${safeRole(role)}</span>
            <code>${correct?"✓":"×"} T${i+1} · ${esc(record.columns[i][j])}</code></p>`;
        }).join("");
        const split = model.mapping[subject][0]!==model.mapping[object][0];
        const reason = split ? "The roles landed in different tables. This pair produces no edge." :
          model[key] ? "The assigned pair reproduces this reference fact." : "No row with this column pair produces the reference fact.";
        return `<div class="pl-relation"><h3>${predicate} ${marked(model[key]?"Present":"Missing",!model[key])}</h3>${bindings}
          <div class="quiet">${reason}</div></div>`;
      }).join("");
      return heading("Did the reference facts survive?", "The graph marks each reference fact. The cards show which columns the mapper used for each pair of roles.",
        marked(n+" / 3 facts present",n<3))+chain(ex,model)+`<div class="pl-tables pl-bindings">${cards}</div>
        <p class="quiet">✓ and × compare a role’s assigned column with its reference. Present and missing refer to facts in the actual predicted graph.</p>`;
    }
    function answer(ex,model) {
      const alternate = model.included && !links.every(([key])=>model[key]);
      const complete = model.hits===ex.gold_size && model.size===ex.gold_size;
      const message = alternate ? "A different region connects this site to the requested country." :
        complete && hits(ex,model)<Object.keys(ex.mapping).length ? "The answer is exact despite a mapping error. Inspect Roles to see which assignments changed." :
        "The reference includes this site. Check the entire answer set for missing or extra sites.";
      const cards = Object.entries(styles).map(([schema,title])=>{
        const m = ex.schemas[schema].models[method.value];
        const extra = m.size-m.hits, missing = ex.gold_size-m.hits;
        const row = 3*ex.case_id + Object.keys(styles).indexOf(schema);
        const issue = errors?.find(e=>e.seed===7 && e.method===method.value && e.row_id===row);
        const wrong = issue?.wrong_answers ?? 0;
        return `<button data-result="${schema}" aria-pressed="${schema===style}">
          <strong>${title}</strong>${marked(m.included ? "Site found" : "Site missed",!m.included)}
          <span>${hits(ex,m)} / ${Object.keys(ex.mapping).length} roles correct</span>
          <span>${count(m.hits)} ${m.hits===1?"hit":"hits"} · ${count(missing)} missing · ${count(extra)} extra</span>
          <b>${count(m.size)} returned · ${extra || missing ? "Set differs" : "Exact answer"}</b>
          ${errors ? `<small>Full case · ${count(wrong)} incorrect ${wrong===1?"answer":"answers"}</small>` : ""}</button>`;
      }).join("");
      return heading(names[method.value]+(model.included ? " included the site" : " missed the site"),message,
        marked(count(ex.gold_size)+(ex.gold_size===1 ? " reference site" : " reference sites")))+
        chain(ex,model)+`<div class="pl-tables pl-results">${cards}</div>`;
    }
    function draw() {
      const ex = examples[picker.value], record = ex.schemas[style], model = record.models[method.value];
      get(".previous").disabled = step===0;
      get(".next").disabled = step===3;
      play.textContent = timer ? "Ⅱ Pause" : step===3 ? "↻ Replay" : "▶ Play";
      panel.querySelectorAll("[data-index]").forEach((el,i)=>{
        if (i===step) el.setAttribute("aria-current","step");
        else el.removeAttribute("aria-current");
        el.classList.toggle("done",i<step);
      });
      panel.querySelectorAll("[data-schema]").forEach(el=>el.setAttribute("aria-pressed",String(style===el.dataset.schema)));
      get(".pl-band p").innerHTML = `Find all <code>${esc(ex.query.type)}</code> sites in country ${short(ex.query.country)}.`;
      scene.innerHTML = step<2 ? columns(ex,record,model) : step===2 ? edges(ex,record,model) : answer(ex,model);
    }
    function stop() {
      clearInterval(timer);
      timer = null;
      play.textContent = step===3 ? "↻ Replay" : "▶ Play";
    }
    function go(i) {
      stop();
      step = i;
      draw();
    }
    function setExample() {
      const ex = examples[picker.value];
      method.value = story(ex)[1];
      style = "opaque";
      const chosen = ex.schemas[style].models[method.value];
      focusRole = Object.keys(ex.mapping).find(role=>{
        const [i,j] = ex.mapping[role];
        return roleAt(chosen.mapping,i,j)!==role;
      }) || "site_region";
      go(step);
    }
    picker.onchange = setExample;
    method.onchange = ()=>go(step);
    get(".previous").onclick = ()=>go(step-1);
    get(".next").onclick = ()=>go(step+1);
    panel.querySelectorAll("[data-index]").forEach(el=>{el.onclick=()=>go(+el.dataset.index);});
    panel.querySelectorAll("[data-schema]").forEach(el=>{
      el.onclick = ()=>{ style=el.dataset.schema; go(step); };
    });
    scene.onclick = e=>{
      const button = e.target.closest("button");
      if (!button) return;
      if (button.dataset.role) focusRole = button.dataset.role;
      if (button.dataset.result) style = button.dataset.result;
      go(step);
      scene.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    };
    failure.onclick = ()=>{
      const miss = misses[missIndex++%misses.length];
      picker.value = miss.i;
      method.value = miss.key;
      style = miss.schema;
      go(3);
      failure.textContent = "Next miss";
    };
    play.onclick = ()=>{
      if (timer) return stop();
      if (step===3) step=0;
      timer = setInterval(()=>{
        step++;
        if (step===3) stop();
        draw();
      },3100);
      draw();
    };
    setExample();
    return stop;
  }

  function paired(panel, rows, {count,options}) {
    const seeds = [...new Set(rows.map(r=>r.seed))].sort((a,b)=>a-b);
    const total = rows[0].by_schema.clean.n_positive;
    panel.innerHTML = `<div class="bar"><div><h2>What changed after renaming?</h2>
      <p class="quiet">Compare the same ${count(total)} positive queries. Their reference sets are nonempty or their counts are nonzero.</p></div></div>
      <div class="filters">
        <label>Paired headers<select class="pl-alternative">
          <option value="opaque">Original → opaque</option><option value="alias">Original → aliases</option></select></label>
        <label>Paired counts<select class="pl-seed"><option value="">Mean over seeds</option>
          ${options(Object.fromEntries(seeds.map(s=>[s,"Seed "+s])))}</select></label>
      </div>
      <div class="pl-change" aria-live="polite"></div>
      <p class="timing-note">Lost means a correct answer became wrong. Gained means a wrong answer became correct.
      Count MAE is the mean absolute error in scheduled site counts across all count questions, including zeros. Lower is better.</p>`;
    const groups = {both:"Both correct",lost:"Lost",gained:"Gained",neither:"Both wrong"};
    const get = selector=>panel.querySelector(selector);
    function draw() {
      const seed = get(".pl-seed").value, style = get(".pl-alternative").value;
      const title = `<div class="pl-stripe pl-key"><span>Method</span>${Object.values(groups).map(label=>`<span>${label}</span>`).join("")}
        <span>Count MAE · original → ${styles[style].toLowerCase()}</span></div>`;
      const records = Object.entries(names).map(([id,name])=>{
        const runs = rows.filter(r=>r.method===id && (!seed || String(r.seed)===seed));
        const avg = f=>runs.reduce((sum,r)=>sum+f(r),0)/runs.length;
        const values = Object.keys(groups).map(key=>[key,avg(r=>r.paired[style][key])]);
        const mae = s=>avg(r=>r.by_schema[s].count_mae).toFixed(4);
        const bar = values.map(([key,n])=>`<i class="${key}" style="width:${n/total*100}%"></i>`).join("");
        const counts = values.map(([key,n])=>`<span><small>${groups[key]}</small>${count(+n.toFixed(2))}</span>`).join("");
        return `<div class="pl-stripe"><strong>${name}</strong>${counts}
          <span><small>Count MAE</small>${mae("clean")} → ${mae(style)}</span>
          <div class="pl-stack" aria-hidden="true">${bar}</div></div>`;
      }).join("");
      get(".pl-change").innerHTML = title+records;
    }
    panel.querySelectorAll("select").forEach(el=>{el.onchange=draw;});
    draw();
  }

  function performance(panel, rows, {compare,count}) {
    const metrics = {
      positive_exact:"Positive exact",exact:"Exact answers",sites_f1:"Sites F1",regions_f1:"Regions F1",
      count_exact:"Count accuracy",exact_panel:"Exact panel",mapping_accuracy:"Column accuracy",exact_mapping:"Exact mapping"
    };
    const clocks = {online_seconds:"Warm test pass",activation_seconds:"First test pass",offline_seconds:"Fit"};
    const disconnect = compare(panel,{rows,methods,metrics,clocks,groups:styles});
    const note = document.createElement("p");
    note.className = "pl-measure";
    note.setAttribute("aria-live","polite");
    panel.querySelector(".filters").after(note);
    const field = key=>panel.querySelector(`[data-field="${key}"]`).value;
    function explain() {
      const group = field("group");
      const m = group==="all" ? rows[0].metrics : rows[0].by_schema[group];
      const timing = field("clock")==="offline_seconds" ? "Fit covers model preparation." :
        "Each pass includes mapping, graph construction and all queries on the 72 inputs from 24 cases.";
      panel.querySelector(".timing-note").textContent = timing+" The header filter only changes quality scores. Faster methods rank first on ties.";
      const questions = count(m.n_queries/3);
      note.textContent = {
        positive_exact:`Complete answers for ${count(m.n_positive)} queries with nonempty sets or nonzero counts in the reference.`,
        exact:`Complete answers across all ${count(m.n_queries)} queries, including empty sets and zero counts.`,
        sites_f1:`Micro F1 pools site matches, extras and misses across ${questions} site queries.`,
        regions_f1:`Micro F1 pools region matches, extras and misses across ${questions} scheduled region queries.`,
        count_exact:`Exact reference counts across ${questions} scheduled site count queries.`,
        exact_panel:`All queries must be correct within each of ${count(m.n_scored)} graph inputs.`,
        mapping_accuracy:`Correct column assignments across ${count(10*m.n_scored)} roles in ${count(m.n_scored)} inputs.`,
        exact_mapping:`All ten roles must match within each of ${count(m.n_scored)} graph inputs.`
      }[field("metric")];
    }
    panel.addEventListener("change",explain);
    explain();
    return disconnect;
  }

  window.KFMViews.pipeline = {
    label:"End to end", eyebrow:"OurAirports", title:"From Tables to Answers",
    subtitle:"Change the headers and follow a single site from a column assignment through the predicted graph to a query result.",
    render(root, study, ui) {
      const first = study.rows[0];
      root.innerHTML = `<div class="summary"><p><strong>Paired study</strong> · ${ui.count(first.by_schema.clean.n_scored)} cases × 3 header styles ·
        ${ui.count(first.metrics.n_queries)} queries · ${ui.count(first.metrics.n_positive)} positive</p>
        <a class="jump" href="#pl-score">Compare algorithms ↓</a></div>
        <section class="panel pl-replay" aria-label="From tables to answers"></section>
        <section class="panel pl-paired" aria-label="Paired query outcomes"></section>
        <section id="pl-score" tabindex="-1"></section>
        <details class="panel protocol">
          <summary>How to read this experiment</summary>
          <p>Each of the 24 held-out cases appears three times. Only the headers change.
          Each mapper sees one set of tables at a time and assigns ten column roles. The query engine uses those assignments to build the graph and follows the two-hop route through a region to a country.
          The 72 inputs share 24 groups of underlying records.</p>
          <p>Each country and site type has three questions. Retrieve the matching sites, count those with scheduled service and retrieve their regions.
          A set answer must include every reference member and no extras. Each count must match exactly.</p>
          <p>Cases 25, 31 and 32 were selected after inspecting seed 7 results to illustrate a control, a key swap and a name swap. Each replay follows the first member of the first nonempty site answer. They show three reference facts for one site.
          Full case counts incorrect answers across every query for this case and header style. The set comparison above it uses only the selected site query. Hover over shortened IDs for their full values.</p>
          <p>The paired comparison and runtime chart have independent selectors. Means average seeds 7, 17 and 29. Each first and warm pass covers the full panel, including when quality is filtered to one header style. ${study.rows.some(r=>r.method==="mlp" && r.device.startsWith("cuda")) ? "The MLP uses the GPU. Other methods use CPU." : "These methods use CPU."}</p>
        </details>
        <p class="credits">Independent KFM study using public-domain data from <a href="https://ourairports.com/data/">OurAirports</a>.</p>`;
      const stop = replay(root.querySelector(".pl-replay"),study,ui);
      paired(root.querySelector(".pl-paired"),study.rows,ui);
      const scores = root.querySelector("#pl-score");
      const disconnect = performance(scores,study.rows,ui);
      root.querySelector(".jump").onclick = e=>{
        e.preventDefault();
        stop();
        scores.focus({preventScroll:true});
        scores.scrollIntoView();
      };
      return ()=>{ stop(); disconnect?.(); };
    }
  };
})();
