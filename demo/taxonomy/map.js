/* Both the public landing page and the offline viewer use this component. */
(() => {
  "use strict";
  const root = document.getElementById("taxonomy");
  const rows = window.KFM_MAP;
  const repo = "https://github.com/HKUST-KnowComp/KFM-Benchmark/blob/main/";
  const base = root.dataset.base;
  const url = new URL(location.href);
  let lang = url.searchParams.get("lang")==="en" ? 1 : 0;
  const T = (zh,en) => lang ? en : zh;
  const safe = s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const axes = [["预测","Predict"],["推断","Infer"],["优化","Optimize"],["决策","Decide"]];
  const cols = [["表格","Tables"],["文本","Text"],["知识图谱","Knowledge graphs"],["规则与约束","Rules & constraints"]];
  const icons = [
    'M3 4h18v16H3zM3 10h18M3 15h18M10 4v16',
    'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6',
    'M7 7l9 3M7 8l3 9M17 13l-5 5M7 6a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M21 11a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M13 19a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
    'M3 6h5m5 0h8M3 18h10m5 0h3M13 6a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M18 18a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0'
  ];
  const icon = i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>';
  const states = {
    all:["全部方向","All tasks"], newer:["本轮补齐","New coverage"],
    exact:["精确参照","Exact reference"], policy:["行动与收益","Decisions"]
  };
  const exact = new Set(["infer-table","infer-kg","infer-rules","optimize-kg","optimize-rules","optimize-table"]);
  const matches=(r,f)=>f==="all" || (f==="newer" ? r.added : f==="exact" ? exact.has(r.id) : r.id.startsWith("decide-"));
  const names={
    accuracy:["准确率","Accuracy"],ap:["平均精度 AP","Average precision"],
    optimal:["可行最优率","Optimal & feasible"],ips:["IPS 点击率","IPS click rate"],
    cost:["平均成本","Mean cost"],utility:["平均效用","Utility"],
    auc:["ROC 曲线面积","AUROC"],brier:["布里尔分数","Brier score"],
    mrr:["平均倒数排名","MRR"],feasible:["可行率","Feasibility"],
    gap:["最优差距","Objective gap"],program:["程序匹配率","Program match"],
    snips:["自归一化点击率","SNIPS CTR"],review:["人工复核率","Review rate"],
    false_accept:["误受理率","False accept rate"],false_reject:["误拒率","False reject rate"],
    no_review:["不转人工的成本","Cost without review"],double_budget:["20% 名额的成本","Cost at 20% cap"],
    high_fee:["人工费 0.5 的成本","Cost at fee 0.5"],symmetric:["错误同价的成本","Equal penalty cost"],
    nonzero_exact:["非零题准确率","Nonzero accuracy"],zero_exact:["零值题准确率","Zero accuracy"],
    macro_recall:["宏平均召回率","Macro recall"],
    violation:["违规率","Violation rate"],regret:["后悔值","Regret"]
  };
  let filter = "all", active = "decide-text", seed=0;
  const costKeys=["cost","high_fee","symmetric","no_review","double_budget","regret"];
  const raw=k=>costKeys.includes(k)||k==="utility"||k==="brier";
  const metricLabel=k=>names[k][lang]+(k==="review"?"":costKeys.includes(k)||["gap","violation","false_accept","false_reject","brier"].includes(k)?" ↓":" ↑");
  const number=(k,v)=>raw(k)?v.toFixed(3):(100*v).toFixed(["ips","snips"].includes(k)?3:2)+"%";
  const values=(r,k=r.study.metric)=>r.study.scores[k].map((a,i)=>a[i===0?0:seed]);
  let detailMetric="";
  function leaders(r){
    const v=values(r), score=r.study.metric==="cost"?Math.min(...v):Math.max(...v);
    const top=v.map((x,i)=>x===score?i:-1).filter(i=>i!==-1);
    return top.length>1?3:top[0];
  }
  function tile(r){
    const labels=[T("参照","Ref"),"1.7B","4B",T("并列","Tie")];
    const winner=leaders(r), k=r.study.metric;
    const best=winner===3?(k==="cost"?Math.min(...values(r)):Math.max(...values(r))):values(r)[winner];
    return '<small><em>'+labels[winner]+'</em> '+number(k,best)+'</small><span class="km-unit">'+metricLabel(k)+'</span>';
  }
  function readState(){
    const u=new URL(location.href);
    filter=Object.hasOwn(states,u.searchParams.get("show")) ? u.searchParams.get("show") : "all";
    seed=Math.max(0,["avg","7","17","29"].indexOf(u.searchParams.get("seed")));
    const list=rows.filter(r=>matches(r,filter));
    active=(list.find(r=>r.id===u.searchParams.get("cell")) || list.find(r=>r.id==="decide-text") || list[0]).id;
    const k=u.searchParams.get("metric");
    if(k && Object.hasOwn(rows.find(r=>r.id===active).study.scores,k)) detailMetric=k;
  }
  function save(){
    const u=new URL(location.href);
    u.searchParams.set("cell",active);
    u.searchParams.set("lang",lang?"en":"zh");
    if(filter==="all") u.searchParams.delete("show"); else u.searchParams.set("show",filter);
    if(detailMetric) u.searchParams.set("metric",detailMetric); else u.searchParams.delete("metric");
    if(seed) u.searchParams.set("seed",["avg","7","17","29"][seed]); else u.searchParams.delete("seed");
    if(root.dataset.home) u.hash="taxonomy";
    try { history.replaceState(null,"",u); } catch { /* file: browsers may restrict history */ }
  }
  function link(path,label){
    return '<a href="'+path+'">'+safe(label)+' <span aria-hidden="true">↗</span></a>';
  }
  function panel(){
    const i=rows.findIndex(r=>r.id===active), r=rows[i], k=detailMetric || r.study.metric;
    const v=values(r,k), labels=[T("参照","Ref."),...r.llm];
    const lo=Math.min(0,...v), hi=raw(k)||["ips","snips"].includes(k)?Math.max(0,...v):1;
    const pos=x=>100*(x-lo)/(hi-lo||1);
    const bars=v.map((x,j)=>`<div class="km-line km-win${j}">
      <span>${safe(labels[j])}</span><div class="km-track"><i style="left:${pos(Math.min(0,x))}%;width:${Math.abs(pos(x)-pos(0))}%"></i></div>
      <strong>${number(k,x)}</strong></div>`).join("");
    const view=r.view.replace("index.html#", "index.html?lang="+(lang?"en":"zh")+"#");
    return `<div class="km-overline">${axes[Math.floor(i/4)][lang]}　/　${cols[i%4][lang]} · n = ${r.study.n.toLocaleString("en")}</div>
      <h2>${safe(r.title[lang])}</h2>
      <div class="km-sub km-pick">${Object.keys(r.study.scores).length===1?metricLabel(k):
        `<select data-metric aria-label="${T("切换详情指标","Detail metric")}">${[r.study.metric,...Object.keys(r.study.scores).filter(x=>x!==r.study.metric)].map(x=>
        `<option value="${x}" ${x===k?"selected":""}>${metricLabel(x)}</option>`).join("")}</select>`}
        <span>${seed?"Seed "+[0,7,17,29][seed]:T("三种子均值","3-seed mean")}</span></div>
      ${bars}
      <div class="km-method">${exact.has(active)?T("精确参照","Exact reference"):T("参照","Reference")} · ${safe(r.study.baseline)}</div>
      <div class="km-stability">${T("三次顺序中答案有变化","Changed across orders")}<br>
        ${r.study.changed.map((x,j)=>`<span>${j?"4B":"1.7B"}　${(x*100).toFixed(1)}%</span>`).join("　")}</div>
      <p>${safe(r.evidence[lang])}</p><div class="km-sub">${T("适用边界","Scope")}</div><p>${safe(r.gap[lang])}</p>
      <div class="km-links">${link(repo+"docs/matrix-results.md",T("本轮结果","Results"))}
      ${link(repo+"docs/matrix-protocol.md",T("评分协议","Protocol"))}
      ${view?link(base+view,T("相关实验","Related lab")):link(repo+"docs/"+r.docs[0]+".md",T("前期工作","Prior study"))}</div>`;
  }
  function refresh(){
    root.querySelectorAll("[data-filter]").forEach(el=>el.setAttribute("aria-pressed",el.dataset.filter===filter));
    root.querySelectorAll("[data-cell]").forEach((el,i)=>{
      el.setAttribute("aria-pressed",el.dataset.cell===active);
      const r=rows[i];
      el.disabled=!matches(r,filter);
      el.className="km-cell km-win"+leaders(r);
      el.querySelector(".km-score").innerHTML=tile(r);
      el.setAttribute("aria-label",[axes[Math.floor(i/4)][lang],cols[i%4][lang],r.title[lang],
        metricLabel(r.study.metric),el.querySelector(".km-score").textContent].join(" · "));
    });
    root.querySelector(".km-detail").innerHTML=panel();
    root.querySelector(".km-hint").textContent=T("格内显示主指标最好的方法和分数，成本取最低。点击查看三方对照与顺序敏感性。仅在同格内比较。","Each cell shows the best result on its own metric (lower cost wins). Switch metrics in the detail view. Compare within each cell only.");
  }
  function render(){
    root.lang=lang?"en":"zh-CN";
    const filters=Object.entries(states).map(([key,text])=>'<button data-filter="'+key+'" class="'+key+'">'+
      text[lang]+' <span>'+rows.filter(r=>matches(r,key)).length+'</span></button>').join("");
    const grid=axes.map(([zh,en],i)=>{
      const name=T(zh,en);
      return '<div class="km-row"><div class="km-rowhead"><strong>'+name+'</strong><small>'+T(en,zh)+'</small></div>'+
      rows.slice(4*i,4*i+4).map((r,j)=>{
        return `<button class="km-cell" data-cell="${r.id}" aria-controls="km-focus">
          <span class="km-mobile">${cols[j][lang]}</span><strong>${safe(r.title[lang])}</strong><span class="km-score"></span></button>`;
      }).join("")+'</div>';
    }).join("");
    root.innerHTML=`
      <div class="km-heading"><div>
        <div class="km-overline">KFM BENCHMARK　 /　 KNOWLEDGE FOUNDATION MODEL BENCHMARK</div>
        <h1>${T("知识表示 × 模型能力","Knowledge representations × capabilities")}</h1>
        <p>${T("同一份知识换一种表达，模型还能用它预测、推断、优化和决策吗？","Can a model use the same knowledge to predict, infer, optimize and decide when its representation changes?")}</p>
        <a class="km-pair" href="${base}complementary/index.html${lang?"?lang=en":""}">${T("互补考题 · 少一项信息，为什么最多只能答对 12.5%？","Complementary evidence · Why does one missing source cap accuracy at 12.5%?")} ↗</a>
        <a class="km-pair" href="${base}prototype/index.html${lang?"?lang=en":""}">${T("G1–G3 · 训练实验，比较九种模型变体","G1–G3 · Compare nine trained model variants")} ↗</a>
        <a class="km-pair" href="${base}design/index.html${lang?"?lang=en":""}">${T("G1–G6 · 六项设计实验与 17 组对照","G1–G6 · Six design studies and 17 comparisons")} ↗</a>
        <a class="km-pair" href="${base}guide/index.html${lang?"?lang=en":""}">${T("三分钟导览 · 六个案例与八示例迁移实验","Research guide · Six cases and eight-shot transfer")} ↗</a>
        <a class="km-pair" href="${base}paired/index.html${lang?"?lang=en":""}">${T("同一事实，四种表达 · 查看五个模型的配对实验","Same facts, four formats · Explore the five-model study")} ↗</a>
      </div><button class="km-language" data-lang-switch>${T("English","中文")}</button></div>
      <div class="km-filters" role="group" aria-label="${T("按任务筛选","Filter tasks")}">${filters}</div>
      <div class="km-key"><div>${[T("任务参照","Reference"),"Qwen3-1.7B","Qwen3-4B",T("并列","Tie")].map((name,i)=>'<span class="km-win'+i+'"><i></i>'+name+'</span>').join("")}</div>
        <label>${T("选项顺序","Option order")} <select data-seed>${[T("三种子均值","Mean of 3"),"Seed 7","Seed 17","Seed 29"].map((name,i)=>'<option value="'+i+'" '+(i===seed?'selected':'')+'>'+name+'</option>').join("")}</select></label></div>
      <div class="km-layout">
        <div><div class="km-colhead"><span>${T("能力 ↓","Ability ↓")}</span>${cols.map((c,i)=>'<span>'+icon(i)+c[lang]+'</span>').join("")}</div>
        ${grid}<div class="km-hint"></div></div>
        <div class="km-detail" id="km-focus" aria-live="polite" aria-atomic="true"></div>
      </div>
      <div class="km-notes">
        <details><summary>${T("如何判断完成度？","What counts as measured?")}</summary>
          <p>${T("已有实测要求代表任务有明确测试集、指标和结果。部分覆盖指仅有原型、协议或相邻任务。待评测指目标任务没有正式结果。一个方向有实测，仍可能缺少模型或场景。","Measured requires a named test set, metrics and results for a representative task. Partial means an adapter, prototype or adjacent task. Open means no result for the target task. Coverage does not imply all models were evaluated.")}</p>
          ${link(repo+"docs/knowledge-map.md",T("分类和证据标准","Definitions and evidence"))}
        </details>
        <details><summary>${T("跨表示迁移成立吗？","Does transfer work?")}</summary>
          <p>${T("冻结共享编码器迁移到 BIRD 的 1,534 道问题后，所需表和列的完整召回率@16 为 11.89%，低于词法检索的 17.01%。这是检索结果，不能当成 SQL 执行准确率。跨任务迁移仍待验证。","On 1,534 BIRD questions, frozen transfer recovered all required tables and columns at 16 in 11.89% of cases, versus 17.01% for lexical retrieval. This measures retrieval, not SQL execution. Cross-task transfer is still open.")}</p>
          ${link(repo+"docs/unified-delivery.md",T("迁移实验","Transfer study"))}
        </details>
        <details><summary>${T("LLM 怎样作答？","How did the LLMs respond?")}</summary>
          <p>${T("两个冻结模型按候选字母的分数作答，三个种子只改变选项顺序。文本决策共用域外分数，文本建模共用整数求解器。","Both frozen models rank answer letters. Seeds shuffle the options. Routing reuses OOS scores and text optimization uses the same integer solver.")}</p>
          ${link(repo+"docs/matrix-protocol.md",T("方法和边界","Methods and limits"))}
        </details>
      </div>
      <div class="km-credit">Built with PriorLabs-TabPFN. ${T("TabPFN v3.5 结果仅供非商业研究。每项沿用原协议，指标不跨格汇总。","TabPFN v3.5 results are for noncommercial research only. No cross-task total.")}</div>`;
    refresh();
  }
  root.addEventListener("change",e=>{
    if(e.target.matches("[data-metric]")){
      detailMetric=e.target.value; refresh(); save();
      root.querySelector("[data-metric]").focus({preventScroll:true});
    }
    if(e.target.matches("[data-seed]")){ seed=Number(e.target.value); refresh(); save(); }
  });
  root.addEventListener("click",e=>{
    const btn=e.target.closest("button");
    if(!btn || btn.disabled) return;
    if(btn.hasAttribute("data-lang-switch")){
      lang=1-lang; render(); root.querySelector("[data-lang-switch]").focus({preventScroll:true});
    }else if(btn.dataset.filter){
      detailMetric=""; filter=btn.dataset.filter;
      const list=rows.filter(r=>matches(r,filter));
      if(!list.some(r=>r.id===active)) active=list[0].id;
      refresh();
    }else if(btn.dataset.cell){
      detailMetric=""; active=btn.dataset.cell; refresh();
      if(matchMedia("(max-width:1000px)").matches){
        const detail=root.querySelector(".km-detail");
        btn.insertAdjacentElement("afterend",detail);
        if(detail.getBoundingClientRect().bottom>innerHeight) btn.scrollIntoView({block:"start"});
      }
    }
    save();
  });
  function position(){
    const detail=root.querySelector(".km-detail");
    if(matchMedia("(max-width:1000px)").matches){
      root.querySelector('[data-cell="'+active+'"]').insertAdjacentElement("afterend",detail);
    }else root.querySelector(".km-layout").append(detail);
  }
  const mq=matchMedia("(max-width:1000px)");
  mq.addEventListener("change",position);
  root.addEventListener("click",e=>{if(e.target.closest("[data-filter],[data-lang-switch]"))position();});
  readState();render();position();
  // A deep link should reveal its evidence, even when the matrix spans several screens.
  if(mq.matches && (url.searchParams.has("cell") || url.searchParams.has("show")) &&
     (!url.hash || url.hash==="#taxonomy")){
    window.addEventListener("load",()=>requestAnimationFrame(()=>{
      root.querySelector('[data-cell="'+active+'"]').scrollIntoView({block:"start",behavior:"instant"});
    }),{once:true});
  }
})();
