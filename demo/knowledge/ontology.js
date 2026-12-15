/* Playback uses the mapper's recorded outputs, including misses and extra facts. */
(() => {
  "use strict";
  const methods = {
    joint: {name:"Joint",description:"ExtraTrees scores columns. Key uniqueness and reference coverage guide a table-consistent assignment on CPU."},
    "joint-direct": {name:"Joint · direct",description:"The same joint mapper on CPU, with only direct facts. No inference rules run."},
    forest: {name:"Forest",description:"ExtraTrees learns column roles from headers and value statistics. A one-to-one assignment matches roles on CPU."},
    mlp: {name:"MLP",description:"A neural column classifier predicts role scores. A one-to-one assignment matches columns to roles."},
    lexical: {name:"Header match",description:"Header similarity drives a one-to-one assignment on CPU. This method assigns roles without reading column values."},
  };
  const names = Object.fromEntries(Object.entries(methods).map(([id,m])=>[id,m.name]));
  const schemas = {clean:"Original headers",alias:"Aliases",opaque:"Opaque headers"};
  const metrics = {
    inferred_f1:"Inferred fact F1", f1:"All fact F1", mapping_accuracy:"Column accuracy",
    exact_mapping:"Exact mapping rate", exact_graph:"Exact graph rate", precision:"All fact precision",
    recall:"All fact recall", inferred_precision:"Inferred precision", inferred_recall:"Inferred recall",
  };
  const clocks = {online_seconds:"Warm test pass",activation_seconds:"First test pass",offline_seconds:"Fit"};
  const stages = ["Source tables","Map columns","Build facts","Apply rules"];
  const key = fact => JSON.stringify(fact);
  const same = (a,b) => key(a)===key(b);
  const short = v => String(v).replace(/[0-9a-f]{32}/gi,s=>s.slice(0,7)+"…");
  const derived = ([subject,relation,value]) => subject.startsWith("site:") &&
    (["inCountry","inContinent"].includes(relation) || (relation==="type" && ["Airport","ScheduledAirport"].includes(value)));
  const explanations = {
    inCountry:"Follow the site’s region to its country.",
    inContinent:"Follow the site’s country to the continent listed for that country.",
    Airport:"A small, medium or large airport is an Airport.",
    ScheduledAirport:"An Airport with scheduled service is a ScheduledAirport.",
  };
  function render(root,study,{esc,options,compare,count}) {
    const examples=study.examples;
    const test=study.source?.partition_entities?.test;
    const size=study.smoke ? " · Smoke test" : test ? " · "+count(test.countries)+" held-out countries · "+count(test.sites)+" sites" : "";
    const device = study.rows.find(r=>r.method==="mlp")?.device || study.environment?.device;
    const hardware = device ? "The MLP uses "+(device.startsWith("cuda")?"GPU":"CPU")+". Other methods use CPU." : "";
    const available=Object.keys(methods).filter(m=>examples.every(x=>x.models[m]));
    const activeNames=Object.fromEntries(available.map(m=>[m,names[m]]));
    const mismatches=(example,m)=>Object.keys(example.mapping).filter(role=>!same(example.mapping[role],example.models[m].mapping[role]));
    const errors=[];
    examples.forEach((ex,i)=>available.forEach(m=>{
      const observed=new Set(ex.models[m].facts.map(key));
      const missed=ex.gold.filter(f=>!observed.has(key(f)));
      if (missed.length || mismatches(ex,m).length || observed.size!==ex.gold.length) errors.push({i,m});
    }));
    errors.sort((a,b)=>Number(b.m==="lexical")-Number(a.m==="lexical") ||
      mismatches(examples[b.i],b.m).length-mismatches(examples[a.i],a.m).length);
    root.innerHTML=`
      <div class="summary">
        <p><strong>OurAirports</strong> · ${count(study.rows[0].metrics.n_scored)} test cases${size}</p>
        <a href="#performance" class="jump">Compare algorithms ↓</a>
      </div>
      <section class="panel reconstruction" aria-label="Ontology reconstruction">
        <div class="tools">
          <label>Recorded example<select class="case">${options(Object.fromEntries(examples.map((ex,i) =>
            [i,schemas[ex.schema]+" · case "+ex.row_id])))}</select></label>
          <label>Mapping method<select class="method">${options(activeNames)}</select></label>
          <div class="transport">
            ${errors.length ? '<button class="secondary failures">Inspect a failure</button>' : ""}
            <button class="secondary previous" aria-label="Previous step">←</button>
            <button class="secondary next" aria-label="Next step">→</button>
            <button class="play">▶ Play</button>
          </div>
        </div>
        <div class="steps">${stages.map((s,i)=>`<button data-index="${i}"><span>${i+1}</span>${s}</button>`).join("")}</div>
        <div class="scene" aria-live="polite"></div>
        <div class="context"><span>One linked row per table · Seed 7</span>
          <span>Each header style uses a different case. Keys are anonymized and shortened for display.</span>
        </div>
      </section>
      <section id="performance"></section>
      <details class="panel protocol">
        <summary>How to read this experiment</summary>
        <p>Each question shuffles three tables and ten columns. A mapper assigns one column to each target role.
        Header styles cycle across country groups. Test countries are held out from training and validation.</p>
        <p>Direct facts come from the assigned columns. Rules can add a site’s country, continent and airport classes.
        A continent follows the country table. A scheduled site must also have an airport type to qualify as a ScheduledAirport.</p>
        <p>Column accuracy counts correct role assignments. Exact mapping requires all ten. Exact graph requires the complete fact set.
        Fact scores pool counts across cases within each seed. The mean-per-case options give each test case equal weight. Inferred fact F1 isolates the rule-derived facts.
        Precision is zero if no facts are predicted. The example above shows only facts for the selected reference subjects.
        The aggregate scores use the complete cases.</p>
        <p>Fit is measured separately. First and warm passes each run the entire test panel.
        ${hardware} Playback speed is for inspection and does not encode timing.</p>
      </details>
      <p class="credits">Public-domain data from <a href="https://ourairports.com/data/">OurAirports ↗</a>.
        KFM designed this experiment independently. It uses no Databricks services or code and reports no official OntoBricks results.</p>`;
    const get = selector => root.querySelector(selector);
    const picker=get(".case"), mapper=get(".method"), scene=get(".scene"), play=get(".play");
    let step=0, timer, errorIndex=0;
    function value(v) {
      return `<span title="${esc(v)}">${esc(short(v))}</span>`;
    }
    function source(ex,model) {
      const expected = Object.entries(ex.mapping);
      const keys=ex.tables.flatMap(t=>t.rows[0]).filter(v=>/^[a-f0-9]{32}$/i.test(v));
      const pairs=[...new Set(keys.filter(v=>keys.indexOf(v)!==keys.lastIndexOf(v)))];
      const assigned = Object.entries(model.mapping);
      const tables = ex.tables.map((t,i) => {
        const rows=t.columns.map((column,j)=>{
          const role=expected.find(([,addr])=>same(addr,[i,j]))[0];
          const guess=assigned.find(([,addr])=>same(addr,[i,j]))?.[0] || "Unassigned";
          const wrong=role!==guess;
          const cell=t.rows[0][j], pair=pairs.indexOf(cell);
          const content=pair<0 ? value(cell) :
            `<button class="join" data-pair="${pair}" aria-pressed="false" title="${esc(cell)}">${esc(short(cell))}</button>`;
          return `<tr><th>${esc(column)}</th><td>${content}</td>${step===0?"":`
            <td class="mapped ${wrong?"wrong":""}">${esc(guess).replaceAll("_","_<wbr>")}${wrong ? `<small>Expected ${esc(role)}</small>` : ""}</td>`}
          </tr>`;
        }).join("");
        return `<div class="source-table"><h3>Table ${i+1}<small>${t.columns.length} columns</small></h3>
          <table><thead><tr><th>Header</th><th>Cell</th>${step===0?"":"<th>Assigned role</th>"}</tr></thead><tbody>${rows}</tbody></table></div>`;
      }).join("");
      const n = expected.length-mismatches(ex,mapper.value).length;
      return `<div class="scene-title"><div><h2>${step ? "Which columns match?" : "Three tables, one site"}</h2>
        <p class="quiet">${step ? esc(methods[mapper.value].description) :
        "Select a colored key to highlight its match across tables."}</p></div>
        <span class="status ${step && n<expected.length?"warn":""}">${step ? n+" / "+expected.length+" roles correct" :
        expected.length+" input columns"}</span></div><div class="sources">${tables}</div><p class="pair-note" aria-live="polite"></p>`;
    }
    function facts(ex,model) {
      const read=role=>{
        const [i,j]=ex.mapping[role];
        return ex.tables[i].rows[0][j];
      };
      const sites="site:"+read("site_id"), region="region:"+read("region_id"), country="country:"+read("country_id");
      const predicted=new Set(model.facts.map(key)), truth=new Set(ex.gold.map(key));
      const matches=f=>predicted.has(key(f));
      const direct=ex.gold.filter(f=>!derived(f)), entailed=ex.gold.filter(derived);
      const stage=step===3 ? entailed : direct;
      const countHits=stage.filter(matches).length;
      const extra=model.facts.filter(f=>!truth.has(key(f)) && derived(f)===(step===3));
      const chain=[
        ["Site",short(read("site_id")),read("site_type")],
        ["Region",read("region_name"),short(read("region_id"))],
        ["Country",read("country_name"),short(read("country_id"))],
        ["Continent",read("country_continent"),"Country table"],
      ];
      const links=[[sites,"inRegion",region],[region,"inCountry",country],[country,"inContinent","continent:"+read("country_continent")]];
      const graph=chain.map(([label,main,detail],i)=>{
        const f=links[i], ok=f && matches(f);
        const edge=!f?"":`<div class="edge ${ok?"":"lost"}"><span>${f[1]}</span>
          <i></i><small>${ok?"Matched":"Missing"}</small></div>`;
        return `<div class="entity"><span>${label}</span><strong>${esc(main)}</strong><small>${esc(detail)}</small></div>${edge}`;
      }).join("");
      function item(f,unexpected=false) {
        const [s,r,o]=f, hit=matches(f);
        return `<div class="fact ${hit&&!unexpected?"":"lost"}">
          <div><code>${value(s)}</code> <b>${esc(r)}</b> <code>${value(o)}</code></div>
          <span>${unexpected?"Extra":hit?"Matched":"Missing"}</span></div>`;
      }
      const rules=entailed.map(f=>`<div class="rule ${matches(f)?"":"lost"}">
        <div><strong>${esc(f[1])} → ${value(f[2])}</strong>
        <span>${matches(f)?"Matched":"Missing"}</span></div>
        <p>${esc(explanations[f[1]==="type" ? f[2] : f[1]])}</p></div>`).join("");
      const extraBlock = extra.length?`<details class="extras"><summary>${extra.length} extra ${step===2?"direct":"inferred"} predictions for these subjects</summary>
        <div class="fact-grid">${extra.map(f=>item(f,true)).join("")}</div></details>`:"";
      const caption = step===2 ? "Follow the reference chain. Each link shows whether this method recovered the fact." :
        (mapper.value==="joint-direct" ? "Direct-only mode emits the mapped facts and skips every inference rule." :
        "The reference rules use the site type, service flag and linked geography. Each result is checked against the recorded output.");
      return `<div class="scene-title"><div><h2>${step===2?"Connect the entities":"What follows from these links?"}</h2>
        <p class="quiet">${caption}</p></div><span class="status ${countHits===stage.length?"":"warn"}">
        ${countHits} / ${stage.length} ${step===2?"direct":"inferred"} facts</span></div>
        <div class="chain">${graph}</div>
        ${step===2 ? `<div class="fact-grid">${direct.map(f=>item(f)).join("")}</div>` :
          `<div class="rule-input">Site type <code>${esc(read("site_type"))}</code>
           Scheduled service <code>${esc(read("scheduled"))}</code></div>
           <div class="rules">${rules}</div>`}
        ${extraBlock}`;
    }
    function draw() {
      const ex=examples[picker.value], model=ex.models[mapper.value];
      get(".previous").disabled=step===0;
      get(".next").disabled=step===3;
      root.querySelectorAll("[data-index]").forEach((el,i)=>{
        if (i===step) el.setAttribute("aria-current","step");
        else el.removeAttribute("aria-current");
        el.classList.toggle("done",i<step);
      });
      scene.innerHTML=step<2 ? source(ex,model) : facts(ex,model);
      if (step===3) stop();
    }
    function stop() {
      clearInterval(timer); timer=null;
      play.textContent=step===3?"↻ Replay":"▶ Play";
    }
    function go(next) {
      step=next;
      stop();
      draw();
    }
    scene.onclick=e=>{
      const button=e.target.closest("[data-pair]");
      if (!button) return;
      stop();
      const pair=button.dataset.pair, on=button.getAttribute("aria-pressed")!=="true";
      const names=[];
      scene.querySelectorAll("[data-pair]").forEach(b=>{
        const hit=b.dataset.pair===pair && on;
        b.setAttribute("aria-pressed",String(hit));
        const tr=b.closest("tr");
        tr.classList.toggle("linked",hit);
        if (hit) names.push(tr.closest(".source-table").querySelector("h3").firstChild.textContent+" · "+tr.querySelector("th").textContent);
      });
      get(".pair-note").textContent=on ? names.join(" ↔ ") : "";
    };
    picker.onchange=mapper.onchange=()=>go(step);
    get(".previous").onclick=()=>go(step-1);
    get(".next").onclick=()=>go(step+1);
    root.querySelectorAll("[data-index]").forEach(el=>{el.onclick=()=>go(+el.dataset.index);});
    if (errors.length) get(".failures").onclick=()=>{
      const {i,m}=errors[errorIndex++%errors.length];
      picker.value=i; mapper.value=m;
      go(mismatches(examples[i],m).length?1:3);
      get(".failures").textContent="Next failure";
    };
    play.onclick=()=>{
      if (timer) { stop(); return; }
      if (step===3) go(0);
      play.textContent="Ⅱ Pause";
      timer=setInterval(()=>{step++; draw();},3000);
    };
    get(".jump").onclick=e=>{e.preventDefault();stop();get("#performance").scrollIntoView();};
    draw();
    const disconnect=compare(get("#performance"),{rows:study.rows,methods,metrics,clocks,groups:schemas});
    return ()=>{stop();disconnect?.();};
  }
  window.KFMViews.ontology={
    label:"Ontology", eyebrow:"OurAirports",title:"Ontology Explorer",
    subtitle:"Trace a site from shuffled tables to a graph of directly observed and inferred facts.",render,
  };
})();
