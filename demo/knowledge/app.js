/* Shared shell for independent, locally packaged studies. */
(() => {
  "use strict";
  const views = window.KFMViews = window.KFMViews || {};
  const esc = text => String(text).replace(/[&<>"']/g, c =>
    ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
  const count = n => Number(n).toLocaleString("en-US");
  const percent = n => (n * 100).toFixed(4) + "%";
  const duration = s => s === 0 ? "0 s" : s < .001 ? +(s*1e6).toPrecision(5)+" µs" :
    s < 1 ? +(s*1000).toPrecision(5)+" ms" : +s.toPrecision(5)+" s";
  const options = (values, selected) => Object.entries(values).map(([v,label]) =>
    '<option value="'+esc(v)+'"'+(selected===v ? " selected" : "")+'>'+esc(label)+'</option>').join("");
  const distinct = items => [...new Set(items)];
  const mean = values => values.reduce((a,b) => a+b,0)/values.length;
  const colors = ["#007768","#385cb6","#ad521e","#7957a0","#954457","#327247","#677132"];
  const $ = id => document.getElementById(id);

  function motif() {
    // Decorative network on a globe. Paths carry no benchmark values.
    const grid = [];
    for (let i=1;i<10;i++) grid.push('<ellipse cx="288" cy="138" rx="'+i*13+'" ry="130"/>');
    for (let i=-3;i<4;i++) {
      const y = 138+i*31, d = Math.sqrt(130**2-(i*31)**2);
      grid.push('<path d="M'+(288-d)+' '+y+'q'+d+' '+(45-3*i*i)+' '+2*d+' 0"/>');
    }
    const arcs = [[46,142,188,77],[188,77,312,51],[188,77,345,152],[145,162,312,51],
      [312,51,417,113],[312,51,345,152],[46,142,345,152],[345,152,417,113]];
    $("motif").innerHTML = '<g stroke="#77c7bc" fill="none" stroke-width=".8" opacity=".34" transform="rotate(-16 288 138)">'+
      '<circle cx="288" cy="138" r="130"/>'+grid.join("")+'</g>'+
      arcs.map(([a,b,c,d]) => '<path d="M'+a+' '+b+' Q'+(a+c)/2+' '+(Math.min(b,d)-54)+' '+c+' '+d+
        '" stroke="#90eed5" stroke-width="1.2" fill="none" opacity=".75"/>'+
        '<circle cx="'+a+'" cy="'+b+'" r="4" fill="#b9f4dc" stroke="#122f37"/>').join("")+
      '<circle cx="417" cy="113" r="4" fill="#b9f4dc"/>';
  }

  // Group-specific quality uses the full-panel clock, never an inferred subgroup time.
  function compare(container,{rows,methods,metrics,clocks,groups={},autoScaleSmall=false}) {
    if (!rows.length) return;
    const seedIds = distinct(rows.map(r => r.seed)).sort((a,b)=>a-b);
    const seeds = Object.fromEntries(seedIds.map(n => [String(n),"Seed "+n]));
    const allMetrics = {...metrics};
    if (rows.every(r=>r.macro)) {
      for (const k of Object.keys(rows[0].macro)) {
        if (k in metrics) allMetrics["macro."+k]=metrics[k]+" · mean per case";
      }
    }
    const control = (key,title,values) => '<label>'+esc(title)+'<select data-field="'+key+'">'+options(values)+'</select></label>';
    container.classList.add("panel","compare");
    container.innerHTML = '<div class="bar"><div><h2>Accuracy and runtime</h2>'+
      '<p class="quiet">Select a point or method to inspect its measured runs.</p></div></div>'+
      '<div class="filters">'+(Object.keys(groups).length ? control("group","Test subset",{all:"All cases",...groups}) : "")+
      control("metric","Quality metric",allMetrics)+control("clock","Timing",clocks)+
      '<label>Aggregation<select data-field="seed"><option value="">Mean over seeds</option>'+options(seeds)+'</select></label></div>'+
      '<div class="compare-grid"><div class="plot-wrap"><label class="zoom"><input type="checkbox">Zoom to the top three by quality</label>'+
      '<div class="plot"></div></div><div class="ranking"></div></div>'+
      '<div class="run-info" aria-live="polite"></div><div class="timing-note quiet"></div>';
    const get = selector => container.querySelector(selector);
    const plot = get(".plot"), rank = get(".ranking"), zoom=get(".zoom input");
    const field = key => get('[data-field="'+key+'"]')?.value;
    let points, picked, metric, clock, group;
    function inspect(method) {
      picked = method;
      const p = points.find(x=>x.method===method);
      rank.querySelectorAll("button").forEach(el => el.setAttribute("aria-pressed",String(el.dataset.method===picked)));
      plot.querySelectorAll("[data-method]").forEach(el =>
        el.querySelector(".ring").setAttribute("opacity",el.dataset.method===method ? 1 : 0));
      const gap=(points[0].score-p.score)*100;
      const bestTime=Math.min(...points.map(r=>r.time));
      const deltaTime=p.time-bestTime;
      const message = (gap ? +gap.toPrecision(5)+" percentage points below the best score" : "Best score")+
        " · "+(deltaTime ? duration(deltaTime)+" slower than the fastest method" : "Fastest time");
      get(".run-info").innerHTML = '<strong>'+esc(p.name)+'</strong><span>'+esc(p.description)+'</span><p class="advantage">'+esc(message)+'</p><div class="runs">'+
        p.records.map(r => '<span>Seed '+esc(r.seed)+' · '+percent(r.q)+' · '+duration(r.t)+'</span>').join("")+'</div>';
    }
    function draw() {
      const w = Math.max(220,plot.clientWidth), h = 264;
      const visible=zoom.checked ? points.slice(0,3) : points;
      const vals = visible.map(p=>p.time);
      const scores = visible.map(p=>p.score);
      const peak = Math.max(...scores);
      const auto = autoScaleSmall && !zoom.checked && peak>0 && peak<.05;
      const left = zoom.checked || auto ? 85 : 64, right = w-40, top = 40, bottom = h-53;
      const hi=zoom.checked ? peak : auto ? 1.1*peak : 1;
      const lo=zoom.checked ? Math.min(...scores) : 0;
      const log = Math.min(...vals)>0;
      const xform = v => log ? Math.log10(v) : v;
      const a = Math.min(...vals.map(xform)), b = Math.max(...vals.map(xform));
      const x = f => left + f*(right-left);
      const y = v => bottom - (hi===lo ? .5 : (v-lo)/(hi-lo))*(bottom-top);
      const text = (x,y,t,anchor="middle") => '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+esc(t)+'</text>';
      const line = (x1,y1,x2,y2) => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#d8e2e1" stroke-dasharray="3 4"/>';
      const ticks = w<340 ? 2 : w<480 ? 3 : 5;
      const times = a===b ? [.5] : Array.from({length:ticks},(_,i)=>i/(ticks-1));
      const grid = times.map(f => {
        const v=a+f*(b-a);
        return line(x(f),top,x(f),bottom)+text(x(f),bottom+22,duration(log ? 10**v : v));
      }).join("")+(hi===lo ? [hi] : [0,.25,.5,.75,1].map(f=>lo+f*(hi-lo))).map(f =>
        line(left,y(f),right,y(f))+text(left-14,y(f)+4,zoom.checked || auto ? percent(f) : (100*f)+"%","end")).join("");
      const dots = visible.map(p => {
        const xx = x(a===b ? .5 : (xform(p.time)-a)/(b-a));
        const label = p.name+" · "+percent(p.score)+" · "+duration(p.time);
        return '<g data-method="'+esc(p.method)+'" transform="translate('+xx+' '+y(p.score)+')" aria-label="'+
          esc(label)+'" tabindex="0" role="button"><title>'+esc(label)+'</title>'+
          '<circle class="ring" r="11" fill="none" stroke="#192f39" stroke-width="1.8" opacity="'+(p.method===picked?1:0)+'"/>'+
          '<circle r="7" stroke="white" fill="'+p.color+'" stroke-width="1.6"/></g>';
      }).join("");
      plot.innerHTML = '<svg width="'+w+'" height="'+h+'" role="group" aria-label="Quality versus time">'+
        text(3,14,allMetrics[metric].replace(" · mean per case"," · macro")+" ↑"+(auto ? " · autoscale" : ""),"start")+grid+dots+text(w/2,h-4,clocks[clock]+(log ? " · log scale" : " · linear scale"))+'</svg>';
      plot.querySelectorAll("[data-method]").forEach(el => {
        el.onfocus = el.onclick = () => inspect(el.dataset.method);
        el.onkeydown = e => { if (["Enter"," "].includes(e.key)) { e.preventDefault(); inspect(el.dataset.method); } };
      });
    }
    function update() {
      const seed = field("seed");
      const picker=get('[data-field="metric"]'), old=picker.value;
      picker.innerHTML=options(!field("group") || field("group")==="all" ? allMetrics : metrics,old);
      metric = field("metric"); clock = field("clock"); group = field("group") || "all";
      const chosen = rows.filter(r=>!seed || String(r.seed)===seed);
      points = Object.entries(methods).flatMap(([method,meta],i) => {
        const records = chosen.filter(r=>r.method===method).map(r=>({
          seed:r.seed, device:r.device, q:metric.startsWith("macro.") ? r.macro[metric.slice(6)] : (group==="all"?r.metrics:r.by_schema[group])[metric], t:r[clock]
        })).sort((a,b)=>a.seed-b.seed);
        if (!records.length) return [];
        return [{method,...meta, records, score:mean(records.map(r=>r.q)), time:mean(records.map(r=>r.t)),color:colors[i%colors.length]}];
      }).sort((a,b)=>b.score-a.score || a.time-b.time);
      rank.innerHTML = '<div class="line labels"><span>Method</span><span>Quality ↑</span><span>Time ↓</span></div>'+
        points.map(p => '<button class="line" data-method="'+esc(p.method)+'"><span><i style="--dot:'+p.color+'"></i>'+
          esc(p.name)+(p.records[0].device?'<small>'+esc(p.records[0].device.startsWith("cuda")?"GPU":"CPU")+'</small>':"")+
          '</span><span>'+percent(p.score)+'</span><span>'+duration(p.time)+'</span></button>').join("");
      zoom.parentElement.hidden=points.length<=3;
      zoom.checked=false;
      const first = chosen[0];
      const n = (group==="all" ? first.metrics : first.by_schema[group]).n_scored;
      const scope=clock==="offline_seconds" ? "Fit time measures model preparation on the training set." :
        "Times cover all "+count(first.metrics.n_scored)+" cases, including when a subset is selected.";
      get(".timing-note").textContent = "Quality covers "+count(n)+(n===1?" test case. ":" test cases. ")+
        scope+" "+(seed ? "" : "Means use the recorded seeds. ")+
        "Rows are ordered by quality, with faster results first on ties.";
      if (!points.some(p=>p.method===picked)) picked=points[0].method;
      draw();
      inspect(picked);
    }
    zoom.onchange=()=>{
      draw();
      if (zoom.checked && !points.slice(0,3).some(p=>p.method===picked)) inspect(points[0].method);
    };
    rank.onclick = e => {
      const button=e.target.closest("button");
      if (!button) return;
      if (zoom.checked && !points.slice(0,3).some(p=>p.method===button.dataset.method)) {
        zoom.checked=false;
        draw();
      }
      inspect(button.dataset.method);
    };
    container.querySelectorAll("select").forEach(el=>{el.onchange=update;});
    update();
    const observer = new ResizeObserver(draw);
    observer.observe(plot);
    return () => observer.disconnect();
  }

  const ui = {esc,count,percent,duration,compare,options};
  let cleanup;
  function navigate() {
    cleanup?.();
    const id = Object.hasOwn(views,location.hash.slice(1)) ? location.hash.slice(1) : Object.keys(views)[0];
    const spec = views[id], data = window.KFMStudies?.[id];
    if (!spec) return;
    document.querySelectorAll("nav a").forEach(a => {
      if (a.hash.slice(1)===id) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
    document.title = spec.title+" · KFM Benchmark Demo";
    $("eyebrow").textContent=spec.eyebrow;
    $("title").textContent=spec.title;
    $("subtitle").textContent=spec.subtitle;
    $("view").replaceChildren();
    cleanup = null;
    if (data) cleanup=spec.render($("view"),data,ui);
    else $("view").innerHTML='<p class="panel empty">No local study data loaded. See the <a href="./README.md">build instructions</a>.</p>';
  }
  window.addEventListener("DOMContentLoaded",() => {
    motif();
    document.querySelector("nav").innerHTML=Object.entries(views).map(([id,spec]) =>
      '<a href="#'+esc(id)+'">'+esc(spec.label)+'</a>').join("");
    window.addEventListener("hashchange",navigate);
    navigate();
  });
})();
