/* SpreadsheetBench Verified V1. Only local aliases from the publication report enter the grid. */
(() => {
  "use strict";
  const methods = {
    copy:{name:"Copy", description:"Keep every target cell as it was."},
    clear:{name:"Clear", description:"Empty every assigned cell, including targets that should stay unchanged."},
    fill:{name:"Fill", description:"Keep existing values and fill blanks using nearby formulas, number patterns or copied values."},
    rules:{name:"Rules", description:"Match an instruction to a rule such as sorting, removing duplicates or replacing text."},
    qwen3:{name:"Qwen3", description:"Qwen3-1.7B uses greedy decoding to propose one formula or action. The editor shifts relative references across the target."}
  };
  const names = Object.fromEntries(Object.entries(methods).map(([k,v])=>[k,v.name]));
  const kinds = {cell:"Cell-level", sheet:"Sheet-level"};
  const operations = {delete:"Deletion", formula:"Formula", replace:"Replacement", insert:"Insertion"};
  const operation = ({before,gold}) => !gold ? "delete" : gold.startsWith("formula ") ? "formula" :
    before ? "replace" : "insert";
  const steps = ["Original","Prediction","Reference","Check edits"];
  const outcomes = {
    correct:["✓","Correct edit","The method made the required change."],
    kept:["·","Preserved","The original cell already matched the reference and the method kept it."],
    missed:["−","Missed edit","The reference requires a change. The method left the cell as it was."],
    damaged:["!","Unwanted edit","The original matched the reference. The method changed it."],
    wrong:["×","Wrong edit","The method changed the cell to a different value from the reference."]
  };
  const column = n => n>0 ? column(Math.floor((n-1)/26))+String.fromCharCode(65+(n-1)%26) : "";
  const address = cell => column(cell.col)+cell.row;
  const classify = ({before,gold,models}, method) => {
    const actual = models[method];
    if (actual===gold) return before===gold ? "kept" : "correct";
    if (actual===before) return "missed";
    return before===gold ? "damaged" : "wrong";
  };

  function replay(panel, examples, {count,esc,options}) {
    const labels = examples.map(ex=>(operations[ex.operation] || kinds[ex.kind])+" · "+ex.task_id);
    const start = Math.max(0, examples.findIndex(ex=>ex.operation==="delete"));
    panel.innerHTML = `<div class="tools">
      <label>Recorded task<select class="case">${options(labels,String(start))}</select></label>
      <label>Editing method<select class="method">${options(names,"clear")}</select></label>
      <div class="transport">
        <button class="secondary previous" aria-label="Previous step">←</button>
        <button class="play">▶ Play</button>
        <button class="secondary next" aria-label="Next step">→</button>
      </div>
    </div>
    <div class="steps">${steps.map((s,i)=>`<button data-index="${i}"><span>${i+1}</span>${s}</button>`).join("")}</div>
    <div class="scene"></div>
    <div class="context"><span>Masked target crop · seed 7 · Playback speed is illustrative.</span>
      <span>Matching aliases identify identical values within this example.</span></div>`;
    const get = selector=>panel.querySelector(selector);
    const task = get(".case"), method = get(".method"), play = get(".play"), scene = get(".scene");
    const example = ()=>examples[task.value];
    let step = 0, selected, timer;
    function alias(value) {
      return value==="" ? '<em>blank</em>' : esc(value);
    }
    function grid(ex, key) {
      const byAddress = new Map(ex.cells.map(cell=>[address(cell),cell]));
      const cols = Array.from({length:ex.c2-ex.c1+1},(_,i)=>column(ex.c1+i));
      const rows = Array.from({length:ex.r2-ex.r1+1},(_,i)=>ex.r1+i);
      const html = rows.map(r=>`<tr><th scope="row">${r}</th>`+cols.map(c=>{
        const cell = byAddress.get(c+r);
        const value = step===0 ? cell.before : step===2 ? cell.gold : cell.models[key];
        const diff = step>0 && cell.before!==value;
        const state = step===3 ? classify(cell,key) : diff ? "edited" : "";
        const [icon,label] = outcomes[state] || (diff ? ["↗","Edited"] : ["",""]);
        return `<td><button data-cell="${c+r}" class="${state}" aria-pressed="${selected===cell}"
          tabindex="${selected===cell ? 0 : -1}" aria-label="${esc([c+r,value||"blank",label].join(" "))}">
          <span>${alias(value)}</span><b>${icon}</b></button></td>`;
      }).join("")+"</tr>").join("");
      const statuses = new Set(ex.cells.map(c=>classify(c,key)));
      const legend = step===3 ? Object.entries(outcomes).filter(([k])=>statuses.has(k)).map(([k,[icon,label]])=>
        `<span class="${k}">${icon} ${label}</span>`).join("") :
        step ? "<span class='edited'>↗ Changed from original</span>" : "Select a cell to follow its edit.";
      return `<div class="sh-preview"><div class="sh-file">
        <strong>${column(ex.c1)+ex.r1}:${column(ex.c2)+ex.r2}</strong>
        <span>${[steps[0],names[key]+" prediction",steps[2],names[key]+" vs. reference"][step]}</span>
        </div><table aria-label="Masked crop of the target range"><thead>
        <tr><th scope="col" aria-label="Row"></th>${cols.map(c=>`<th scope="col">${c}</th>`).join("")}</tr></thead>
        <tbody>${html}</tbody></table>
        <div class="sh-legend">${legend}</div></div>`;
    }
    function detail(ex, key) {
      const [icon,label,reason] = outcomes[classify(selected,key)];
      const line = (name,value,revealed)=>`<div><dt>${name}</dt><dd>${revealed ? alias(value) : "—"}</dd></div>`;
      const issues = ex.cells.filter(c=>c.models[key]!==c.gold);
      return `<aside class="sh-detail" aria-live="polite">
        <div><h3>Cell ${address(selected)}</h3><span>${step===3 ? icon+" "+label : steps[step]}</span></div>
        <dl>${line("Original",selected.before,true)}${line(names[key],selected.models[key],step>=1)}${line("Reference",selected.gold,step>=2)}</dl>
        <p>${step===3 ? reason : methods[key].description}</p>${step===3 ?
          `<button class="secondary sh-find" ${issues.some(c=>c!==selected) ? "" : "disabled"}>
            ${issues.length ? (issues.length===1 && issues[0]===selected ? "Only error in crop" : "Next error in crop →") : "No error in crop"}</button>` :
          `<button class="secondary sh-advance">${["Show prediction","Reveal reference","Check edits"][step]} →</button>`}
      </aside>`;
    }
    function results(ex, key) {
      return `<div class="sh-results"><h3>Whole task · ${count(ex.models[key].changed)} required ${ex.models[key].changed===1 ? "change" : "changes"}</h3>
        <p class="quiet">Select a method to inspect its prediction. Totals cover all target ranges, including cells outside this crop.</p>
        <div>${Object.entries(names).map(([k,name])=>{
          const {hits,changed,damaged,exact} = ex.models[k];
          return `<button data-method="${k}" aria-pressed="${key===k}">
            <strong>${name}</strong><span class="${exact?"sh-pass":"sh-fail"}">${exact?"✓ Exact task":"× Incomplete"}</span>
            <span>${count(hits)} / ${count(changed)} correct ${changed===1 ? "edit" : "edits"}</span>
            <span>${count(damaged)} unwanted ${damaged===1 ? "edit" : "edits"}</span>
          </button>`;
        }).join("")}</div></div>`;
    }
    function draw() {
      const ex = example(), key = method.value;
      get(".previous").disabled = step===0;
      get(".next").disabled = step===3;
      play.textContent = timer ? "Ⅱ Pause" : step===3 ? "↻ Replay" : "▶ Play";
      panel.querySelectorAll("[data-index]").forEach((el,i)=>{
        if (i===step) el.setAttribute("aria-current","step");
        else el.removeAttribute("aria-current");
        el.classList.toggle("done",i<step);
      });
      const differences = ex.cells.filter(c=>c.models[key]!==c.gold).length;
      const summary = step===3 ? count(differences)+(differences===1 ? " error" : " errors")+" in crop" : kinds[ex.kind]+" task";
      scene.innerHTML = `<div class="scene-title"><div>
        <h2>${["Inspect the target cells","Trace the proposed edits","Reveal the reference","Check each prediction"][step]}</h2>
        <p class="quiet">Task ${esc(ex.task_id)} · Masked aliases · Formulas compared as text</p>
        </div><span class="status ${step===3 && differences ? "warn" : ""}">${summary}</span></div>
        <div class="sh-layout">${grid(ex,key)}${detail(ex,key)}</div>${step===3?results(ex,key):""}`;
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
    task.onchange = ()=>{
      const ex = example(), edits = ex.cells.filter(c=>c.before!==c.gold);
      selected = edits.find(c=>operation(c)===ex.operation) || edits[0] || ex.cells[0];
      go(0);
    };
    method.onchange = ()=>go(step);
    get(".previous").onclick = ()=>go(step-1);
    get(".next").onclick = ()=>go(step+1);
    get(".steps").onclick = e=>{
      const button = e.target.closest("button");
      if (button) go(+button.dataset.index);
    };
    function inspect(cell) {
      selected = cell;
      go(step);
      get(`[data-cell="${address(cell)}"]`).focus({preventScroll:true});
    }
    scene.onkeydown = e=>{
      if (!e.target.dataset.cell) return;
      const offset = {ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];
      if (!offset) return;
      e.preventDefault();
      const cell = example().cells.find(c=>address(c)===e.target.dataset.cell);
      const target = example().cells.find(c=>c.row===cell.row+offset[0] && c.col===cell.col+offset[1]);
      if (target) inspect(target);
    };
    scene.onclick = e=>{
      const b = e.target.closest("button");
      if (!b) return;
      const {cells} = example();
      if (b.dataset.cell) return inspect(cells.find(c=>address(c)===b.dataset.cell));
      if (b.dataset.method) {
        method.value = b.dataset.method;
        go(step);
        get(`[data-method="${method.value}"]`).focus({preventScroll:true});
      } else if (b.classList.contains("sh-find")) {
        const offset = cells.indexOf(selected)+1;
        const ordered = [...cells.slice(offset),...cells.slice(0,offset)];
        inspect(ordered.find(c=>c.models[method.value]!==c.gold));
      } else {
        go(step+1);
        get(step===3 ? `[data-cell="${address(selected)}"]` : ".sh-advance").focus({preventScroll:true});
      }
    };
    play.onclick = ()=>{
      if (timer) return go(step);
      if (step===3) step=0;
      timer = setInterval(()=>{
        step++;
        if (step===3) stop();
        draw();
      }, 2600);
      draw();
    };
    task.onchange();
    return ()=>{
      stop();
      play.textContent = step===3 ? "↻ Replay" : "▶ Play";
    };
  }

  function comparison(panel, rows, {count,compare}) {
    const metrics = {
      edit_exact:"Exact on edits", macro_changed:"Mean per edit task", edit_f1:"Edit F1",
      exact:"Exact task rate", changed_accuracy:"Changed cells", preserved_accuracy:"Preserved cells"
    };
    const clocks = {online_seconds:"Warm test pass",activation_seconds:"First test pass",offline_seconds:"Model setup"};
    const disconnect = compare(panel,{
      rows:rows.map(r=>({...r,by_schema:r.by_kind})), methods, metrics, clocks, groups:kinds, autoScaleSmall:true
    });
    const field = key=>panel.querySelector(`[data-field="${key}"]`).value;
    const clear = rows.find(r=>r.method==="clear");
    const insight = document.createElement("div");
    insight.className = "sh-insight";
    insight.innerHTML = '<div><h3>Why can clearing everything score well?</h3><p></p></div><button class="secondary">Inspect Clear</button>';
    panel.querySelector(".bar").after(insight);
    const note = document.createElement("p");
    note.className = "sh-metric";
    note.setAttribute("aria-live","polite");
    panel.querySelector(".filters").after(note);
    function explain() {
      const group = field("group");
      const m = group==="all" ? rows[0].metrics : rows[0].by_kind[group];
      const required = count(m.changed), edits = count(m.edit_tasks);
      // Clear can only correctly edit a cell if the reference requires a deletion.
      const cm = group==="all" ? clear.metrics : clear.by_kind[group];
      const removed = Math.round(cm.changed_accuracy * cm.changed);
      insight.querySelector("h3").textContent = removed ?
        "Why can clearing everything score well?" : "Does this subset require any deletions?";
      insight.querySelector("p").textContent = !removed ?
        "None of the "+required+" required changes are deletions. Clear cannot make any correct edits here." :
        count(removed)+" of "+required+" required changes are deletions in this subset. Clear gets those right. Compare pooled cell accuracy with the mean per edit task to see how large ranges affect the score.";
      note.textContent = {
        edit_exact:`All target cells must match in each of the ${edits} tasks that require a change. Tasks without changes are excluded.`,
        macro_changed:`Compute accuracy on the required changes in each task, then average the ${edits} task scores equally.`,
        edit_f1:`Twice the number of correct edits divided by the sum of ${required} required edits and all predicted edits.`,
        exact:`All target cells must match in each of the ${count(m.n_scored)} tasks, including ${count(m.n_scored-m.edit_tasks)} with no required changes.`,
        changed_accuracy:`Pooled accuracy on ${required} cells requiring changes, including cells that should be cleared.`,
        preserved_accuracy:`Pooled accuracy on ${count(m.preserved)} cells that should remain unchanged, including blank cells.`
      }[field("metric")];
      const timing = field("clock")==="offline_seconds" ?
        "Setup covers verifying and loading Qwen3 and its tokenizer. The other methods have no model setup cost." :
        `Each pass covers all ${count(rows[0].metrics.n_scored)} tasks. Qwen3 time adds separately measured prompting and GPU generation to CPU patch creation.`;
      panel.querySelector(".timing-note").textContent =
        timing+" Times exclude file I/O for task inputs and predictions, and scoring. Faster methods rank first on ties.";
    }
    insight.querySelector("button").onclick = ()=>{
      const metric = panel.querySelector('[data-field="metric"]');
      metric.value = "changed_accuracy";
      metric.dispatchEvent(new Event("change",{bubbles:true}));
      const button = panel.querySelector('.ranking [data-method="clear"]');
      button.click();
      button.focus();
    };
    panel.addEventListener("change",explain);
    explain();
    return disconnect;
  }

  window.KFMViews.sheet = {
    label:"Spreadsheet", eyebrow:"SpreadsheetBench V1", title:"Spreadsheet Explorer",
    subtitle:"Inspect a masked workbook edit. Find the cells a method repaired, the changes it missed and the values it should have kept.",
    render(root, study, ui) {
      const m = study.rows[0].metrics;
      root.innerHTML = `<div class="summary"><p><strong>KFM static evaluation</strong> · ${ui.count(m.n_scored)} tasks · ${ui.count(m.edit_tasks)} require edits · ${ui.count(m.changed)} required cell changes</p>
        <a class="jump" href="#sh-scores">Compare algorithms ↓</a></div>
        <section class="panel sh-replay" aria-label="Masked spreadsheet replay"></section>
        <section class="sh-compare" id="sh-scores" tabindex="-1"></section>
        <details class="panel protocol">
          <summary>How to read this experiment</summary>
          <p>KFM adapted SpreadsheetBench Verified V1 for static comparison using supplied answer ranges. These results are independent of official SpreadsheetBench scores. Each task uses one input and reference pair. Two tasks marked for exclusion by the source are omitted.</p>
          <p>The evaluation compares normalized typed literals and exact formula source text. Numbers use 12 significant digits. It never recalculates formulas or checks formatting. Different formulas that compute the same result can receive different scores.</p>
          <p>The seed 7 previews show the first example of each edit type in source order. The selection uses the original and reference cells, independently of method results. All four previews come from three sheet-level tasks. Two show different parts of task 13-1. The aliases replace workbook contents and apply only within one preview. The score for the whole task compares every target in every assigned range. A correct crop alone cannot establish task success.</p>
          <p>The mean averages the selected score and time across seeds 7, 17 and 29. The quality filter changes the task subset. Timing covers the full run across both task types. Qwen3-1.7B uses GPU generation. The other methods run on CPU.</p>
        </details>
        <p class="credits">KFM adaptation of SpreadsheetBench by Ma et al. · <a href="https://huggingface.co/datasets/KAKA22/SpreadsheetBench">KAKA22/SpreadsheetBench</a> Verified V1. Masked examples shared under
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> ·
          <a href="../../licenses/SpreadsheetBench-NOTICE.md">Attribution and changes</a> · Independent KFM results</p>`;
      const scores = root.querySelector("#sh-scores");
      const stop = replay(root.querySelector(".sh-replay"), study.examples, ui);
      const disconnect = comparison(scores, study.rows, ui);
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
