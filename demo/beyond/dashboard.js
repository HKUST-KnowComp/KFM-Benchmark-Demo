/* Offline reports only. Group by method and experimental configuration before averaging. */
(() => {
  "use strict";
  const source = window.KFM_BEYOND || {};
  const records = (source.records || []).filter(r=>r.metrics && r.verified!==false && !r.smoke && !String(r.split).includes("smoke") && r.model!=="smoke");
  const states = {};
  const language = new URLSearchParams(location.search).get("lang") || navigator.language;
  let lang = language.startsWith("zh") ? "zh" : "en", page, timer;
  const L = (en,zh)=>lang==="zh" ? zh : en;
  const esc = text=>String(text).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const $ = selector=>document.querySelector(selector);
  const number = n=>Number.isFinite(n) ? n.toLocaleString("en-US",{maximumFractionDigits:2}) : "—";
  const fixed = (n,k=4)=>Number.isFinite(n) ? n.toFixed(k) : "—";
  const time = n=>!Number.isFinite(n) ? "—" : n===0 ? "0 s" : n<.001 ? +(n*1e6).toPrecision(5)+" µs" :
    n<1 ? +(n*1e3).toPrecision(5)+" ms" : +n.toPrecision(5)+" s";
  const unique = arr=>[...new Set(arr)];
  const values = (rows,key)=>unique(rows.map(r=>String(r[key]))).sort((a,b)=>a.localeCompare(b,"en",{numeric:true}));
  const mean = nums=>nums.length && nums.every(Number.isFinite) ? nums.reduce((a,b)=>a+b,0)/nums.length : null;
  const tabs = {
    compare:["Five comparisons","五项对照"],matrix:["Task matrix","任务矩阵"],search:["Search replay","搜索回放"],corrections:["Symbolic corrections","符号纠错"],
    posterior:["Posterior","后验推断"],workbook:["Spreadsheets","电子表格"],context:["Context & cost","上下文与成本"]
  };
  const tracks = {
    tagging:["Sequence tagging","序列标注"],generation:["Constrained generation","约束生成"],
    inference:["Posterior inference","后验推断"],workbook:["Workbook editing","工作簿编辑"]
  };
  const labels = {
    "tabpfn-v2":"TabPFN v2","tabpfn-v35":"TabPFN v3.5","tabpfn-v4":"TabPFN v4","tabicl-v2":"TabICL v2",catboost:"CatBoost",
    unconstrained:["Unconstrained","无约束"],viterbi:"Viterbi",beam:["Beam","束搜索"],lookahead:["Lookahead","前瞻搜索"],
    ilp:["Integer program","整数规划"],learned:["Learned search","学习式搜索"],constrained:["Constrained","约束解码"],
    lazy_lookahead:["Learned lookahead","学习式前瞻"],feasible_rank:["Feasible ranking","可行性排序"],lazy_rerank:["Lazy reranking","惰性重排"],
    marginal:["Marginal","边缘分布"],joint:["Joint","联合分布"],"joint-mh-4":["Joint + MH 4","联合 + MH 4"],"joint-mh-16":["Joint + MH 16","联合 + MH 16"],
    pfn:"PFN","qwen3-pfn":"Qwen3 + PFN","qwen3-pfn-tools":["Qwen3 + PFN + tools","Qwen3 + PFN + 工具"],
    id:["In distribution","分布内"],hard:["Hard","高难度"],ood:["Out of distribution","分布外"],mismatch:["Mismatch","模型失配"],
    test:["Test","测试集"],static:["Static","静态"],execution:["Execution","执行"],random:["Random","随机"],retrieval:["Retrieval","检索"]
  };
  const name = key=>{
    const v=labels[key] || tracks[key];
    return Array.isArray(v) ? L(...v) : v || String(key).replaceAll("_"," ");
  };
  const qwenOnly = id=>["constrained","lookahead","feasible_rank"].includes(id);
  const methodLabel = (track,id)=>track==="generation" ?
    name(id)+" · "+(qwenOnly(id)?"Qwen3":"Qwen3 + PFN") : name(id);
  const primary = {tagging:"feasible_token_accuracy",generation:"feasible_rouge_l",inference:"swd",workbook:"edit_exact"};
  const measures = {
    feasible_token_accuracy:["Feasible token accuracy","可行标注准确率"],token_accuracy:["Token accuracy","标注准确率"],
    feasible_rate:["Feasibility","可行率"],exact_match:["Exact sentence","整句正确率"],
    feasible_rouge_l:["Feasible ROUGE-L","可行 ROUGE-L"],rouge_l:["ROUGE-L","ROUGE-L"],
    clause_rate:["Clause satisfaction","子句满足率"],completion_rate:["Completion","完成率"],lexical_rate:["Lexical satisfaction","词汇满足率"],
    swd:["Sliced Wasserstein","切片 Wasserstein 距离","low"],mean_rmse:["Mean RMSE","均值 RMSE","low"],
    theta_rmse:["Parameter RMSE","参数 RMSE","low"],energy_regret:["Energy regret","能量遗憾值","low"],
    energy_score:["Energy score","能量分数","low"],marginal_crps:["Marginal CRPS","边缘 CRPS","low"],
    central90_coverage:["90% coverage","90% 覆盖率","target"],pit_mean:["PIT mean","PIT 均值","target"],
    pit_second_moment:["PIT second moment","PIT 二阶矩","target"],
    formula_exact:["Exact formula tasks","公式题全对率"],edit_exact:["Exact on edits","编辑题全对率"],exact:["Exact tasks","整题正确率"],macro_changed:["Mean per edit task","逐题平均修改准确率"],
    changed_accuracy:["Changed cells","需修改格准确率"],preserved_accuracy:["Preserved cells","需保留格准确率"],edit_f1:["Edit F1","编辑 F1"]
  };
  const targets = {central90_coverage:.9,pit_mean:.5,pit_second_moment:1/3};
  const metric = key=>measures[key] ? L(...measures[key]) : name(key);
  const sense = key=>measures[key]?.[2] || (measures[key]?"high":"none");
  const direction = key=>({low:" ↓",high:" ↑",target:" ≈ "+format(key,targets[key]),none:""})[sense(key)];
  function format(key,n) {
    if (!Number.isFinite(n)) return "—";
    if (key.endsWith("_s")) return time(n);
    return sense(key)==="high" || key==="central90_coverage" ? fixed(100*n,3)+"%" : fixed(n,5);
  }
  const goodness = (key,n)=>sense(key)==="low" ? -n : sense(key)==="target" ? -Math.abs(n-targets[key]) : n;
  const method = r=>r.variant || (r.track==="inference" && r.method.startsWith(r.model+"-") ?
    r.method.slice(r.model.length+1) : r.method);
  const available = rows=>Object.keys(measures).filter(k=>rows.some(r=>Number.isFinite(r.metrics[k])));
  const avg = (rows,key)=>mean(rows.map(r=>r.metrics[key] ?? r[key]));
  const seeds = rows=>values(rows,"seed").join(", ");
  function groups(rows,get) {
    const map = new Map();
    for (const r of rows) {
      const k=get(r);
      if (!map.has(k)) map.set(k,[]);
      map.get(k).push(r);
    }
    return [...map.entries()];
  }
  function select(state,key,title,options,initial) {
    const entries = options.map(v=>Array.isArray(v) ? [String(v[0]),v[1]] : [String(v),name(v)]);
    if (!entries.some(([v])=>v===state[key])) {
      state[key] = entries.find(([v])=>v===String(initial))?.[0] ?? entries[0]?.[0] ?? "";
    }
    return `<label>${title}<select data-field="${key}">${entries.map(([v,t])=>`<option value="${esc(v)}" ${v===state[key]?"selected":""}>${esc(t)}</option>`).join("")}</select></label>`;
  }
  // Facets are resolved in order so an unavailable combination never borrows a different run.
  function facets(state,rows,keys,defaults={}) {
    let controls="";
    const locked=[];
    const titles = {track:L("Task","任务"),model:L("PFN configuration","PFN 对比配置"),size:L("PFN budget","PFN 预算"),mode:L("Selection","抽样方式"),
      method:L("Method","方法"),split:L("Split","分组"),seed:L("Seed","种子"),metric:L("Metric","指标")};
    for (const k of keys) {
      if (k==="metric") {
        const choices=available(rows);
        controls+=select(state,k,titles[k],choices.map(v=>[v,metric(v)+direction(v)]),defaults[k] || primary[rows[0]?.track]);
        continue;
      }
      const opts = k==="method" ? unique(rows.map(method)) : values(rows,k);
      const choices = k==="seed" ? [["all",L("Mean over seeds","种子均值")],...opts] : opts;
      const display=v=>k==="method"?methodLabel(rows[0]?.track,v):
        k==="mode" && v==="random" && rows[0]?.track==="workbook" ? L("Stratified random","分层随机") : name(v);
      if (choices.length===1) {
        state[k]=choices[0];
        locked.push(`<span>${titles[k]} <b>${esc(display(state[k]))}</b></span>`);
        continue;
      }
      const best = opts.slice().sort((a,b)=>rows.filter(r=>String(r[k])===b).length-rows.filter(r=>String(r[k])===a).length)[0];
      controls+=select(state,k,titles[k],choices.map(v=>Array.isArray(v)?v:[v,display(v)]),defaults[k] ?? (k==="seed"?"all":best));
      if (state[k]!=="all") rows=rows.filter(r=>String(k==="method"?method(r):r[k])===state[k]);
    }
    if (locked.length) controls=`<div class="scope">${locked.join("")}</div>`+controls;
    return {controls,rows};
  }
  function groupLabel(rows) {
    const ids=seeds(rows);
    return L("Recorded seeds · ","已记录种子 · ")+esc(ids);
  }
  const empty = ()=>`<div class="empty">${L("No published runs for this view.","此视图暂无已发布的实验记录。")}</div>`;
  const panel = (title,description,content,cls="")=>`<section class="panel ${cls}"><div class="head"><h2>${title}</h2><p>${description}</p></div>${content}</section>`;
  const controls = html=>`<div class="controls">${html}</div>`;
  const note = html=>`<p class="note">${html}</p>`;
  const stats = items=>`<div class="stats">${items.map(([t,v])=>`<div><span>${t}</span><strong>${v}</strong></div>`).join("")}</div>`;
  const durationKey = state=>select(state,"clock",L("Time","计时"),[
    ["online_s",L("Warm batch","预热后批量")],["cold_s",L("Cold batch","首次批量")],["offline_s",L("Preparation","离线准备")]
  ]);
  const timing = id=>({
    tagging:L("Cold includes selection and fitting. Warm reuses the fitted context. Both include prediction and decoding.","首次运行含选择与拟合，预热后复用已拟合的上下文。两者均含预测与解码。"),
    inference:L("The clock covers all four splits together. Cold time includes fitting. Warm time includes refinement.","计时覆盖四个分组。首次计时含拟合，预热后计时含细化。"),
    generation:L("Generation times include Qwen decoding. Both final rankers are charged for the two shared beams.","生成计时包含 Qwen 解码。两种最终排序方法均计入两次共享的束搜索。"),
    workbook:L("Hybrid totals include archived Qwen3 proposal timings. All methods exclude scoring time.","混合方法计入归档的 Qwen3 提案生成时间。各方法均不计评分耗时。")
  })[id];
  const clockNote = id=>L("Times are in seconds per run, with smaller units for short durations. ","按每次运行的总时长计时，较短耗时使用毫秒或微秒。")+timing(id);
  const renderers = {};
  function playback(length,draw,initial=0) {
    const root=$("#playback");
    if (!root || !length) return;
    let pos=0;
    root.innerHTML=`<div class="transport">
      <button data-back aria-label="${L("Previous","上一步")}">←</button>
      <button data-play></button><button data-next aria-label="${L("Next","下一步")}">→</button>
      <input type="range" min="0" max="${length-1}" value="0" aria-label="${L("Step","步骤")}">
      <output></output></div><div class="frame"></div>`;
    const get=s=>root.querySelector(s);
    function show(i) {
      pos=i;
      get("[data-play]").textContent=timer ? L("Ⅱ Pause","Ⅱ 暂停") : i===length-1 ? L("↻ Replay","↻ 重播") : L("▶ Play","▶ 播放");
      get("[data-play]").disabled=length<2;
      get("[data-back]").disabled=!i;
      get("[data-next]").disabled=i===length-1;
      get("input").value=i;
      get("output").textContent=(i+1)+" / "+length;
      draw(get(".frame"),i,next=>{stop();show(next);});
    }
    get("[data-back]").onclick=()=>{stop();show(pos-1);};
    get("[data-next]").onclick=()=>{stop();show(pos+1);};
    get("input").oninput=e=>{stop();show(+e.target.value);};
    get("[data-play]").onclick=()=>{
      if (timer) {stop();show(pos);return;}
      if (pos===length-1) pos=0;
      timer=setInterval(()=>{
        if (pos+1===length-1) stop();
        show(pos+1);
      },length>10 ? 850 : 1700);
      show(pos);
    };
    show(initial);
  }
  function stop() { clearInterval(timer); timer=null; }

  function matrix(state) {
    const present=Object.keys(tracks).filter(k=>records.some(r=>r.track===k));
    if (!present.includes(state.track)) state.track=present[0];
    const tiles=present.map((id,i)=>{
      const part=records.filter(r=>r.track===id);
      return `<button data-choose="track" data-value="${id}" aria-pressed="${state.track===id}">
        <span>0${i+1}</span><strong>${name(id)}</strong>
        <small>${unique(part.map(method)).length} ${L("methods","种方法")} · ${number(part.length)} ${L("records","条记录")}</small></button>`;
    }).join("");
    const current=records.filter(r=>r.track===state.track);
    if (!current.length) return empty();
    const {controls:opts,rows}=facets(state,current,["model","split","mode","size","seed","metric"],{split:state.track==="inference"?"id":undefined});
    const clock=durationKey(state);
    const highlight = {
      tagging:["feasible_token_accuracy","token_accuracy","feasible_rate","exact_match"],
      generation:["feasible_rouge_l","rouge_l","clause_rate","feasible_rate"],
      inference:["swd","energy_regret","mean_rmse","central90_coverage"],
      workbook:["edit_exact","macro_changed","changed_accuracy","preserved_accuracy"]
    }[state.track];
    const keys=unique([state.metric,...highlight]).filter(k=>available(rows).includes(k)).slice(0,4);
    const lines=groups(rows,method);
    const columns=keys.map(key=>{
      const merits=lines.map(([,runs])=>avg(runs,key)).filter(Number.isFinite).map(n=>goodness(key,n));
      return {key,high:Math.max(...merits),low:Math.min(...merits)};
    });
    const slowest=Math.max(...lines.map(([,runs])=>avg(runs,state.clock) || 0));
    const selected=lines.find(([m])=>m===state.cell) || lines[0];
    const heat=lines.map(([m,runs])=>{
      const cells=columns.map(({key,low,high})=>{
        const score=avg(runs,key);
        const weight=score==null ? 0 : low===high ? .45 : (goodness(key,score)-low)/(high-low);
        return `<span style="--weight:${weight}"><small>${metric(key)+direction(key)}</small>${format(key,score)}</span>`;
      }).join("");
      const t=avg(runs,state.clock);
      return `<button class="heat-row" data-choose="cell" data-value="${esc(m)}" aria-pressed="${selected[0]===m}">
        <strong>${esc(methodLabel(state.track,m))}</strong>${cells}<b>${time(t)}<i style="width:${slowest ? 100*t/slowest:0}%"></i></b></button>`;
    }).join("");
    const [active,runs]=selected;
    const runInfo=runs.map(r=>`<span>${L("Seed","种子")} ${esc(r.seed)} · ${format(state.metric,r.metrics[state.metric])} · ${time(r[state.clock])}</span>`).join("");
    return `<div class="tiles">${tiles}</div>`+panel(
      name(state.track)+" · "+(state.track==="generation"?"Qwen3-1.7B":esc(name(state.model))),
      (state.track==="generation" ? L("Qwen3 baselines use no PFN support. Only the hybrid methods use the displayed PFN configuration. ","纯 Qwen3 基线不使用 PFN 支持集，所列 PFN 配置仅用于混合方法。"):"")+
      L("Darker cells are better within each column. Choose a method to inspect individual runs.","每列颜色越深表示该指标表现越好。选择方法查看每次运行。"),
      controls(opts+clock)+`<div class="heat" style="--cols:${keys.length}">
        <div class="heat-row heat-head"><span>${L("Method","方法")}</span>${keys.map(k=>`<span>${metric(k)+direction(k)}</span>`).join("")}
          <span>${L("Time","耗时")} ↓</span></div>${heat}</div>
        <div class="detail"><h3>${esc(methodLabel(state.track,active))} · ${metric(state.metric)}</h3><div class="chips">${runInfo}</div></div>`+
        note(clockNote(state.track)+" "+L("Means use the recorded seeds for each method.","各方法按所记录的种子求平均。")));
  }

  window.Beyond = {L,esc,$,number,time,fixed,unique,values,mean,avg,name,metric,sense,targets,direction,format,goodness,
    method,methodLabel,qwenOnly,available,groups,select,facets,groupLabel,empty,panel,controls,note,stats,durationKey,clockNote,playback,records,
    renderers};
  renderers.matrix=matrix;

  function motif() {
    const edges=[],nodes=[];
    const coords=[[42,99],[128,44],[128,99],[128,154],[235,45],[235,99],[235,153],[362,78],[362,137]];
    [[0,1],[0,2],[0,3],[1,4],[1,5],[2,5],[2,6],[3,4],[3,6],[4,7],[5,7],[5,8],[6,8]].forEach(([a,b])=>{
      const [x,y]=coords[a], [u,v]=coords[b], c=(x+u)/2;
      const active=[[0,2],[2,5],[5,7]].some(p=>p[0]===a&&p[1]===b);
      edges.push(`<path d="M${x} ${y} C${c} ${y} ${c} ${v} ${u} ${v}" fill="none" stroke="${active?"#94efd4":"#4f8586"}" stroke-width="${active?2.5:1.3}"/>`);
    });
    coords.forEach(([x,y],i)=>{
      const active=[0,2,5,7].includes(i);
      nodes.push(`<circle cx="${x}" cy="${y}" r="16" stroke="${active?"#aeefd4":"#568489"}" fill="#102f39"/>
        <circle cx="${x}" cy="${y}" r="${active?7:4}" fill="${active?"#a5e9cf":"#619693"}"/>`);
    });
    $("#motif").innerHTML=edges.join("")+nodes.join("");
  }
  function navigate() {
    stop();
    const key=location.hash.slice(1);
    page=Object.hasOwn(tabs,key) ? key : "compare";
    const state=states[page] ||= {};
    document.documentElement.lang=lang==="zh" ? "zh-CN" : "en";
    const titles={
      compare:["TabPFN in five research areas","TabPFN 的五项研究对照"],
      matrix:["Task matrix","任务矩阵"],search:["Inside the decoder","解码器内部"],corrections:["When rules change an answer","规则如何改变答案"],
      posterior:["Posterior inference","后验推断"],workbook:["Workbook editing","工作簿编辑"],context:["The size of the support set","支持集规模"]
    };
    const subtitles={
      compare:["Compare earlier systems with TabPFN v3.5 on the same test cases. Expand a row for the method and scoring details.","在同一批测试题上，对照历史方案和 TabPFN v3.5。展开每行查看方法分工和评分规则。"],
      matrix:["Compare quality and cost within each experiment. Select a method to inspect its runs.","在同一实验内比较质量与成本，逐个核对均值背后的种子结果。"],
      search:["Step through recorded decoder comparisons on the same test split, from unrestricted search to constrained tagging.","逐步查看同一测试集上的解码策略，从无约束搜索到约束标注。"],
      corrections:["Count the predictions repaired or damaged by constraints and reranking.","比较约束与重排修正了多少预测，又引入了多少新错误。"],
      posterior:["Compare approximations across distribution shifts and refinement budgets.","观察分布变化与细化预算如何影响后验近似。"],
      workbook:["Compare methods on workbook tasks and separate correct changes from preserved cells.","比较工作簿任务的多种方法，区分正确修改与正确保留。"],
      context:["Inspect the requested support budget and the time spent preparing and querying each method.","检查支持集预算，以及每种方法的准备和查询成本。"]
    };
    document.title=L(...titles[page])+" · KFM Benchmark";
    $("#leaderboard").textContent=L("Leaderboard ↗","排行榜 ↗");
    $("#knowledge").textContent=L("Knowledge ↗","知识任务 ↗");
    document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===lang)));
    $(".eyebrow").textContent=L("KFM Benchmark  /  Recorded studies","KFM Benchmark  /  实验记录");
    $("h1").textContent=L(...titles[page]);
    $("#subtitle").textContent=L(...subtitles[page]);
    $("nav").innerHTML=Object.entries(tabs).map(([k,t])=>`<a href="#${k}" ${k===page?'aria-current="page"':""}>${L(...t)}</a>`).join("");
    $("#page").innerHTML=records.length ? renderers[page](state) : empty();
    $("footer").innerHTML=`<div><strong>Built with PriorLabs-TabPFN</strong>
      <p>${L("TabPFN v3.5 results are for noncommercial research only. This offline explorer does not run models.","TabPFN v3.5 结果仅限非商业研究使用。离线页面不运行模型。")}</p></div>
      <div><a href="../../licenses/UD-English-EWT-NOTICE.md">UD English EWT</a> ·
      <a href="../../licenses/SpreadsheetBench-NOTICE.md">KAKA22/SpreadsheetBench</a> ·
      <a href="https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/docs/beyond-audit.md">E2E NLG</a>
      <p>${L("Adapted datasets","改编数据")} · <a href="../../licenses/CC-BY-SA-4.0.txt">CC BY-SA 4.0</a></p></div>`;
  }
  document.addEventListener("DOMContentLoaded",()=>{
    motif();
    navigate();
    window.addEventListener("hashchange",()=>{navigate();window.scrollTo(0,0);});
    document.querySelectorAll("[data-lang]").forEach(b=>{b.onclick=()=>{lang=b.dataset.lang;navigate();};});
    $("#page").addEventListener("change",e=>{
      const f=e.target.dataset.field;
      if (!f) return;
      states[page][f]=e.target.value;
      navigate();
      document.querySelectorAll("[data-field]").forEach(el=>{if(el.dataset.field===f)el.focus({preventScroll:true});});
    });
    $("#page").addEventListener("click",e=>{
      const focus=e.target.closest("[data-focus]");
      if(focus && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        const key=focus.hash.slice(1);
        const value=focus.dataset.focus;
        const presets={
          search:{policy:value},posterior:{variant:value,metric:"swd"},
          workbook:{arm:value,scoreSplit:"execution"},corrections:{task:value}
        };
        if (Object.hasOwn(presets,key)) states[key]=presets[key];
      }
      const b=e.target.closest("[data-choose]");
      if (!b) return;
      const {choose,value}=b.dataset;
      states[page][choose]=value;
      navigate();
      document.querySelectorAll("[data-choose]").forEach(el=>{
        if(el.dataset.choose===choose && el.dataset.value===value)el.focus({preventScroll:true});
      });
    });
  });
})();
